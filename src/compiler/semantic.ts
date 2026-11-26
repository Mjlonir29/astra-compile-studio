import {
  AstExpr,
  AstStmt,
  BlockNode,
  CompilerDiagnostic,
  FuncDeclNode,
  MiniType,
  ProgramNode,
  SddLogEntry,
  SemanticResult,
  StructDeclNode,
  SymbolEntry,
  VarDeclNode,
} from './types';

function typeSize(t: MiniType): number {
  if (t === 'int' || t === 'bool') return 4;
  if (t === 'float') return 8;
  if (t === 'string') return 8;
  if (t === 'void') return 0;
  return 4;
}

function isNumeric(t: MiniType): boolean {
  return t === 'int' || t === 'float';
}

function isAssignable(target: MiniType, source: MiniType): boolean {
  if (target === source) return true;
  if (target === 'float' && source === 'int') return true; // widening
  if (target === 'error' || source === 'error') return true;
  return false;
}

/**
 * Stage 3: Semantic Analyzer & Symbol Table Manager
 * Evaluates Syntax-Directed Definitions (SDD) bottom-up/top-down over the AST,
 * manages nested lexical scopes, and validates types, declarations, and calls.
 */
export function runSemanticAnalysis(ast: ProgramNode | null): SemanticResult {
  const symbols: SymbolEntry[] = [];
  const sddLog: SddLogEntry[] = [];
  const diagnostics: CompilerDiagnostic[] = [];

  if (!ast) {
    return { symbols, sddLog, diagnostics };
  }

  let symSeq = 1;
  const scopeStack: { name: string; level: number; nextOffset: number; map: Map<string, SymbolEntry> }[] = [
    { name: 'global', level: 0, nextOffset: 0, map: new Map() },
  ];
  const structMap = new Map<string, StructDeclNode>();
  const funcMap = new Map<string, FuncDeclNode>();
  let currentFuncReturnType: MiniType | null = null;
  let hasMain = false;

  const currentScope = () => scopeStack[scopeStack.length - 1];

  const enterScope = (name: string) => {
    scopeStack.push({
      name,
      level: scopeStack.length,
      nextOffset: 0,
      map: new Map(),
    });
  };

  const exitScope = () => {
    scopeStack.pop();
  };

  const lookup = (name: string): SymbolEntry | undefined => {
    for (let i = scopeStack.length - 1; i >= 0; i--) {
      const found = scopeStack[i].map.get(name);
      if (found) return found;
    }
    return undefined;
  };

  const insertSymbol = (
    name: string,
    kind: SymbolEntry['kind'],
    dataType: MiniType,
    line: number,
    col: number,
    size: number,
    extra?: Partial<SymbolEntry>
  ): SymbolEntry | null => {
    const scope = currentScope();
    if (scope.map.has(name)) {
      diagnostics.push({
        phase: 'semantic',
        severity: 'error',
        message: `Redeclaration of '${name}' in scope '${scope.name}' (previously declared at line ${scope.map.get(name)!.line})`,
        line,
        col,
      });
      return null;
    }
    const entry: SymbolEntry = {
      id: `sym_${symSeq++}`,
      name,
      kind,
      dataType,
      scopeName: scope.name,
      scopeLevel: scope.level,
      line,
      offset: scope.nextOffset,
      size,
      ...extra,
    };
    scope.nextOffset += size;
    scope.map.set(name, entry);
    symbols.push(entry);
    return entry;
  };

  const addSdd = (nodeId: string, rule: string, synthesizedType: string, line: number) => {
    sddLog.push({ nodeId, rule, synthesizedType, line });
  };

  const isKnownType = (t: MiniType): boolean => {
    const base = t.endsWith('[]') ? t.slice(0, -2) : t;
    return ['int', 'float', 'bool', 'string', 'void'].includes(base) || structMap.has(base);
  };

  // Pass 1: Register all structs and functions in global scope (supports forward calls)
  for (const decl of ast.declarations) {
    if (decl.kind === 'StructDecl') {
      structMap.set(decl.name, decl);
      let fieldOffset = 0;
      const fields = decl.fields.map((f) => {
        const fSize = typeSize(f.fieldType);
        const info = { name: f.name, type: f.fieldType, offset: fieldOffset };
        fieldOffset += fSize;
        return info;
      });
      insertSymbol(decl.name, 'struct', decl.name, decl.line, decl.col, Math.max(4, fieldOffset), { fields });
      addSdd(decl.id, `StructDecl.type = struct ${decl.name}`, decl.name, decl.line);
    } else if (decl.kind === 'FuncDecl') {
      if (decl.name === 'main') hasMain = true;
      funcMap.set(decl.name, decl);
      insertSymbol(decl.name, 'function', decl.returnType, decl.line, decl.col, 0, {
        params: decl.params.map((p) => ({ name: p.name, type: p.paramType })),
      });
      addSdd(
        decl.id,
        `FuncDecl.sig = (${decl.params.map((p) => p.paramType).join(', ')}) -> ${decl.returnType}`,
        decl.returnType,
        decl.line
      );
    }
  }

  // Pass 2: Analyze global variables, struct field types, and function bodies
  for (const decl of ast.declarations) {
    if (decl.kind === 'StructDecl') {
      for (const f of decl.fields) {
        if (!isKnownType(f.fieldType)) {
          diagnostics.push({
            phase: 'semantic',
            severity: 'error',
            message: `Unknown field type '${f.fieldType}' in struct '${decl.name}'`,
            line: f.line,
            col: f.col,
          });
        }
      }
    } else if (decl.kind === 'VarDecl') {
      analyzeVarDecl(decl);
    } else if (decl.kind === 'FuncDecl') {
      analyzeFuncDecl(decl);
    }
  }

  if (!hasMain) {
    diagnostics.push({
      phase: 'semantic',
      severity: 'warning',
      message: `No 'main()' entry function found; top-level statements/functions will compile, add 'int main()' to execute.`,
      line: 1,
      col: 1,
    });
  }

  function analyzeVarDecl(node: VarDeclNode) {
    if (!isKnownType(node.varType)) {
      diagnostics.push({
        phase: 'semantic',
        severity: 'error',
        message: `Unknown type '${node.varType}' for variable '${node.name}'`,
        line: node.line,
        col: node.col,
      });
    }
    let size = typeSize(node.varType);
    if (node.arrayLength !== undefined) {
      const base = node.varType.slice(0, -2);
      size = typeSize(base) * Math.max(1, node.arrayLength);
      insertSymbol(node.name, 'array', node.varType, node.line, node.col, size);
    } else if (structMap.has(node.varType)) {
      const st = structMap.get(node.varType)!;
      size = st.fields.reduce((acc, f) => acc + typeSize(f.fieldType), 0) || 4;
      insertSymbol(node.name, 'variable', node.varType, node.line, node.col, size);
    } else {
      insertSymbol(node.name, 'variable', node.varType, node.line, node.col, size);
    }

    if (node.initializer) {
      const initType = analyzeExpr(node.initializer);
      if (!isAssignable(node.varType, initType)) {
        diagnostics.push({
          phase: 'semantic',
          severity: 'error',
          message: `Type mismatch: cannot initialize '${node.varType}' variable '${node.name}' with '${initType}'`,
          line: node.line,
          col: node.col,
        });
      }
    }
    node.inferredType = node.varType;
    node.sddNote = `sym(${node.name}) : ${node.varType}`;
    addSdd(node.id, `VarDecl.type = ${node.varType}`, node.varType, node.line);
  }

  function analyzeFuncDecl(fn: FuncDeclNode) {
    currentFuncReturnType = fn.returnType;
    enterScope(`fn:${fn.name}`);
    for (const p of fn.params) {
      insertSymbol(p.name, 'parameter', p.paramType, p.line, p.col, typeSize(p.paramType));
      p.inferredType = p.paramType;
      addSdd(p.id, `Param.type = ${p.paramType}`, p.paramType, p.line);
    }
    analyzeBlock(fn.body, false);
    exitScope();
    currentFuncReturnType = null;
    fn.inferredType = fn.returnType;
  }

  function analyzeBlock(block: BlockNode, createNewScope = true) {
    if (createNewScope) enterScope(`block@L${block.line}`);
    for (const stmt of block.statements) {
      analyzeStmt(stmt);
    }
    if (createNewScope) exitScope();
  }

  function analyzeStmt(stmt: AstStmt) {
    switch (stmt.kind) {
      case 'Block':
        analyzeBlock(stmt, true);
        break;
      case 'VarDecl':
        analyzeVarDecl(stmt);
        break;
      case 'IfStmt': {
        const condType = analyzeExpr(stmt.condition);
        if (condType !== 'bool' && condType !== 'int' && condType !== 'error') {
          diagnostics.push({
            phase: 'semantic',
            severity: 'warning',
            message: `If condition has type '${condType}', expected 'bool'`,
            line: stmt.condition.line,
            col: stmt.condition.col,
          });
        }
        analyzeStmt(stmt.thenBranch);
        if (stmt.elseBranch) analyzeStmt(stmt.elseBranch);
        break;
      }
      case 'WhileStmt': {
        analyzeExpr(stmt.condition);
        analyzeStmt(stmt.body);
        break;
      }
      case 'ForStmt': {
        enterScope(`for@L${stmt.line}`);
        if (stmt.init) {
          if (stmt.init.kind === 'VarDecl') analyzeVarDecl(stmt.init);
          else analyzeExpr(stmt.init);
        }
        if (stmt.condition) analyzeExpr(stmt.condition);
        if (stmt.update) analyzeExpr(stmt.update);
        if (stmt.body.kind === 'Block') analyzeBlock(stmt.body, false);
        else analyzeStmt(stmt.body);
        exitScope();
        break;
      }
      case 'ReturnStmt': {
        const retType = stmt.value ? analyzeExpr(stmt.value) : 'void';
        if (currentFuncReturnType && !isAssignable(currentFuncReturnType, retType)) {
          diagnostics.push({
            phase: 'semantic',
            severity: 'error',
            message: `Return type mismatch: function expects '${currentFuncReturnType}' but got '${retType}'`,
            line: stmt.line,
            col: stmt.col,
          });
        }
        stmt.inferredType = retType;
        addSdd(stmt.id, `Return.type = ${retType}`, retType, stmt.line);
        break;
      }
      case 'PrintStmt': {
        for (const a of stmt.args) analyzeExpr(a);
        break;
      }
      case 'ExprStmt': {
        analyzeExpr(stmt.expr);
        break;
      }
    }
  }

  function analyzeExpr(expr: AstExpr): MiniType {
    let type: MiniType = 'error';

    switch (expr.kind) {
      case 'IntLit':
        type = 'int';
        break;
      case 'FloatLit':
        type = 'float';
        break;
      case 'BoolLit':
        type = 'bool';
        break;
      case 'StringLit':
        type = 'string';
        break;
      case 'InputExpr':
        if (expr.prompt) analyzeExpr(expr.prompt);
        type = 'int'; // or dynamic numeric/string input converted at runtime
        break;
      case 'IdentExpr': {
        const sym = lookup(expr.name);
        if (!sym) {
          diagnostics.push({
            phase: 'semantic',
            severity: 'error',
            message: `Undeclared identifier '${expr.name}'`,
            line: expr.line,
            col: expr.col,
          });
          type = 'error';
        } else {
          type = sym.dataType;
        }
        break;
      }
      case 'IndexExpr': {
        const arrType = analyzeExpr(expr.array);
        const idxType = analyzeExpr(expr.index);
        if (idxType !== 'int' && idxType !== 'error') {
          diagnostics.push({
            phase: 'semantic',
            severity: 'error',
            message: `Array index must be 'int', got '${idxType}'`,
            line: expr.index.line,
            col: expr.index.col,
          });
        }
        if (arrType.endsWith('[]')) {
          type = arrType.slice(0, -2);
        } else if (arrType !== 'error') {
          diagnostics.push({
            phase: 'semantic',
            severity: 'error',
            message: `Cannot index non-array type '${arrType}'`,
            line: expr.line,
            col: expr.col,
          });
        }
        break;
      }
      case 'MemberExpr': {
        const objType = analyzeExpr(expr.object);
        const st = structMap.get(objType);
        if (!st) {
          if (objType !== 'error') {
            diagnostics.push({
              phase: 'semantic',
              severity: 'error',
              message: `Cannot access property '.${expr.property}' on non-struct type '${objType}'`,
              line: expr.line,
              col: expr.col,
            });
          }
        } else {
          const field = st.fields.find((f) => f.name === expr.property);
          if (!field) {
            diagnostics.push({
              phase: 'semantic',
              severity: 'error',
              message: `Struct '${objType}' has no field named '${expr.property}'`,
              line: expr.line,
              col: expr.col,
            });
          } else {
            type = field.fieldType;
          }
        }
        break;
      }
      case 'AssignExpr': {
        const targetType = analyzeExpr(expr.target);
        const valType = analyzeExpr(expr.value);
        if (!isAssignable(targetType, valType)) {
          diagnostics.push({
            phase: 'semantic',
            severity: 'error',
            message: `Cannot assign '${valType}' to '${targetType}'`,
            line: expr.line,
            col: expr.col,
          });
        }
        type = targetType;
        break;
      }
      case 'UnaryExpr': {
        const opType = analyzeExpr(expr.operand);
        if (expr.op === '!') {
          type = 'bool';
        } else if (expr.op === '-') {
          if (!isNumeric(opType) && opType !== 'error') {
            diagnostics.push({
              phase: 'semantic',
              severity: 'error',
              message: `Unary '-' requires numeric operand, got '${opType}'`,
              line: expr.line,
              col: expr.col,
            });
          }
          type = opType;
        }
        break;
      }
      case 'BinaryExpr': {
        const lt = analyzeExpr(expr.left);
        const rt = analyzeExpr(expr.right);
        if (lt === 'error' || rt === 'error') {
          type = 'error';
          break;
        }
        if (['+', '-', '*', '/', '%'].includes(expr.op)) {
          if (expr.op === '+' && (lt === 'string' || rt === 'string')) {
            type = 'string';
          } else if (isNumeric(lt) && isNumeric(rt)) {
            type = lt === 'float' || rt === 'float' ? 'float' : 'int';
          } else {
            diagnostics.push({
              phase: 'semantic',
              severity: 'error',
              message: `Operator '${expr.op}' cannot be applied to '${lt}' and '${rt}'`,
              line: expr.line,
              col: expr.col,
            });
          }
        } else if (['<', '>', '<=', '>='].includes(expr.op)) {
          if (!isNumeric(lt) || !isNumeric(rt)) {
            diagnostics.push({
              phase: 'semantic',
              severity: 'error',
              message: `Comparison '${expr.op}' requires numeric operands, got '${lt}' and '${rt}'`,
              line: expr.line,
              col: expr.col,
            });
          }
          type = 'bool';
        } else if (['==', '!='].includes(expr.op)) {
          type = 'bool';
        } else if (['&&', '||'].includes(expr.op)) {
          type = 'bool';
        }
        break;
      }
      case 'CallExpr': {
        const fn = funcMap.get(expr.callee);
        if (!fn) {
          diagnostics.push({
            phase: 'semantic',
            severity: 'error',
            message: `Call to undeclared function '${expr.callee}'`,
            line: expr.line,
            col: expr.col,
          });
          expr.args.forEach((a) => analyzeExpr(a));
          type = 'error';
        } else {
          if (expr.args.length !== fn.params.length) {
            diagnostics.push({
              phase: 'semantic',
              severity: 'error',
              message: `Function '${expr.callee}' expects ${fn.params.length} argument(s), got ${expr.args.length}`,
              line: expr.line,
              col: expr.col,
            });
          }
          expr.args.forEach((arg, idx) => {
            const argType = analyzeExpr(arg);
            const expected = fn.params[idx]?.paramType;
            if (expected && !isAssignable(expected, argType)) {
              diagnostics.push({
                phase: 'semantic',
                severity: 'error',
                message: `Argument ${idx + 1} of '${expr.callee}': expected '${expected}', got '${argType}'`,
                line: arg.line,
                col: arg.col,
              });
            }
          });
          type = fn.returnType;
        }
        break;
      }
    }

    expr.inferredType = type;
    expr.sddNote = `type = ${type}`;
    addSdd(expr.id, `${expr.kind}.type = ${type}`, type, expr.line);
    return type;
  }

  return { symbols, sddLog, diagnostics };
}
