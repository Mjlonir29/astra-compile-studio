import {
  AstExpr,
  AstStmt,
  IcgResult,
  ProgramNode,
  Quadruple,
  TacInstr,
  TacOp,
  Triple,
} from './types';

const OP_MAP: Record<string, TacOp> = {
  '+': 'ADD',
  '-': 'SUB',
  '*': 'MUL',
  '/': 'DIV',
  '%': 'MOD',
  '==': 'EQ',
  '!=': 'NEQ',
  '<': 'LT',
  '>': 'GT',
  '<=': 'LTE',
  '>=': 'GTE',
  '&&': 'AND',
  '||': 'OR',
};

/**
 * Stage 4: Intermediate Code Generator (ICG)
 * Translates the annotated AST into Three-Address Code (TAC),
 * Quadruples (op, arg1, arg2, result), and Triples (op, arg1, arg2).
 */
export function runIcg(ast: ProgramNode | null): IcgResult {
  const instructions: TacInstr[] = [];
  if (!ast) {
    return { instructions: [], quadruples: [], triples: [] };
  }

  let tempSeq = 0;
  let labelSeq = 0;

  const newTemp = () => `t${tempSeq++}`;
  const newLabel = (prefix = 'L') => `${prefix}${labelSeq++}`;

  const emit = (op: TacOp, text: string, arg1?: string, arg2?: string, result?: string, line?: number) => {
    instructions.push({
      index: instructions.length,
      op,
      arg1,
      arg2,
      result,
      text,
      line,
    });
  };

  const genVarDecl = (decl: Extract<AstStmt, { kind: 'VarDecl' }>) => {
    if (decl.arrayLength !== undefined) {
      emit('ALLOC_ARR', `alloc_arr ${decl.name}, ${decl.arrayLength}`, String(decl.arrayLength), undefined, decl.name, decl.line);
    } else if (!['int', 'float', 'bool', 'string', 'void'].includes(decl.varType)) {
      emit('ALLOC_STRUCT', `alloc_struct ${decl.name}, ${decl.varType}`, decl.varType, undefined, decl.name, decl.line);
    }
    if (decl.initializer) {
      const val = genExpr(decl.initializer);
      emit('ASSIGN', `${decl.name} = ${val}`, val, undefined, decl.name, decl.line);
    }
  };

  const genStmt = (stmt: AstStmt) => {
    switch (stmt.kind) {
      case 'Block':
        for (const s of stmt.statements) genStmt(s);
        break;
      case 'VarDecl':
        genVarDecl(stmt);
        break;
      case 'ExprStmt':
        genExpr(stmt.expr);
        break;
      case 'PrintStmt': {
        for (const arg of stmt.args) {
          const val = genExpr(arg);
          emit('PRINT', `print ${val}`, val, undefined, undefined, stmt.line);
        }
        break;
      }
      case 'ReturnStmt': {
        if (stmt.value) {
          const val = genExpr(stmt.value);
          emit('RETURN', `return ${val}`, val, undefined, undefined, stmt.line);
        } else {
          emit('RETURN', `return`, undefined, undefined, undefined, stmt.line);
        }
        break;
      }
      case 'IfStmt': {
        const cond = genExpr(stmt.condition);
        const elseLbl = newLabel('L_else_');
        const endLbl = newLabel('L_endif_');
        emit('IF_FALSE', `ifFalse ${cond} goto ${stmt.elseBranch ? elseLbl : endLbl}`, cond, stmt.elseBranch ? elseLbl : endLbl, undefined, stmt.line);
        genStmt(stmt.thenBranch);
        if (stmt.elseBranch) {
          emit('GOTO', `goto ${endLbl}`, endLbl, undefined, undefined, stmt.line);
          emit('LABEL', `${elseLbl}:`, undefined, undefined, elseLbl, stmt.line);
          genStmt(stmt.elseBranch);
        }
        emit('LABEL', `${endLbl}:`, undefined, undefined, endLbl, stmt.line);
        break;
      }
      case 'WhileStmt': {
        const startLbl = newLabel('L_while_');
        const endLbl = newLabel('L_endwhile_');
        emit('LABEL', `${startLbl}:`, undefined, undefined, startLbl, stmt.line);
        const cond = genExpr(stmt.condition);
        emit('IF_FALSE', `ifFalse ${cond} goto ${endLbl}`, cond, endLbl, undefined, stmt.line);
        genStmt(stmt.body);
        emit('GOTO', `goto ${startLbl}`, startLbl, undefined, undefined, stmt.line);
        emit('LABEL', `${endLbl}:`, undefined, undefined, endLbl, stmt.line);
        break;
      }
      case 'ForStmt': {
        if (stmt.init) {
          if (stmt.init.kind === 'VarDecl') genVarDecl(stmt.init);
          else genExpr(stmt.init);
        }
        const startLbl = newLabel('L_for_');
        const endLbl = newLabel('L_endfor_');
        emit('LABEL', `${startLbl}:`, undefined, undefined, startLbl, stmt.line);
        if (stmt.condition) {
          const cond = genExpr(stmt.condition);
          emit('IF_FALSE', `ifFalse ${cond} goto ${endLbl}`, cond, endLbl, undefined, stmt.line);
        }
        genStmt(stmt.body);
        if (stmt.update) genExpr(stmt.update);
        emit('GOTO', `goto ${startLbl}`, startLbl, undefined, undefined, stmt.line);
        emit('LABEL', `${endLbl}:`, undefined, undefined, endLbl, stmt.line);
        break;
      }
    }
  };

  const genExpr = (expr: AstExpr): string => {
    switch (expr.kind) {
      case 'IntLit':
      case 'FloatLit':
        return String(expr.value);
      case 'BoolLit':
        return expr.value ? 'true' : 'false';
      case 'StringLit':
        return JSON.stringify(expr.value);
      case 'IdentExpr':
        return expr.name;
      case 'InputExpr': {
        const promptArg = expr.prompt ? genExpr(expr.prompt) : undefined;
        const t = newTemp();
        emit('INPUT', `${t} = input(${promptArg ?? ''})`, promptArg, undefined, t, expr.line);
        return t;
      }
      case 'UnaryExpr': {
        const operand = genExpr(expr.operand);
        const t = newTemp();
        const op: TacOp = expr.op === '!' ? 'NOT' : 'NEG';
        emit(op, `${t} = ${expr.op}${operand}`, operand, undefined, t, expr.line);
        return t;
      }
      case 'BinaryExpr': {
        const left = genExpr(expr.left);
        const right = genExpr(expr.right);
        const t = newTemp();
        const op = OP_MAP[expr.op] ?? 'ADD';
        emit(op, `${t} = ${left} ${expr.op} ${right}`, left, right, t, expr.line);
        return t;
      }
      case 'IndexExpr': {
        const arr = genExpr(expr.array);
        const idx = genExpr(expr.index);
        const t = newTemp();
        emit('LOAD_IDX', `${t} = ${arr}[${idx}]`, arr, idx, t, expr.line);
        return t;
      }
      case 'MemberExpr': {
        const obj = genExpr(expr.object);
        const t = newTemp();
        emit('LOAD_FIELD', `${t} = ${obj}.${expr.property}`, obj, expr.property, t, expr.line);
        return t;
      }
      case 'AssignExpr': {
        const val = genExpr(expr.value);
        if (expr.target.kind === 'IdentExpr') {
          emit('ASSIGN', `${expr.target.name} = ${val}`, val, undefined, expr.target.name, expr.line);
          return expr.target.name;
        }
        if (expr.target.kind === 'IndexExpr') {
          const arr = genExpr(expr.target.array);
          const idx = genExpr(expr.target.index);
          emit('STORE_IDX', `${arr}[${idx}] = ${val}`, idx, val, arr, expr.line);
          return val;
        }
        if (expr.target.kind === 'MemberExpr') {
          const obj = genExpr(expr.target.object);
          emit('STORE_FIELD', `${obj}.${expr.target.property} = ${val}`, expr.target.property, val, obj, expr.line);
          return val;
        }
        return val;
      }
      case 'CallExpr': {
        const argVals = expr.args.map((a) => genExpr(a));
        for (const v of argVals) {
          emit('PARAM', `param ${v}`, v, undefined, undefined, expr.line);
        }
        const t = newTemp();
        emit('CALL', `${t} = call ${expr.callee}, ${argVals.length}`, expr.callee, String(argVals.length), t, expr.line);
        return t;
      }
    }
  };

  // Emit globals first, then functions
  for (const decl of ast.declarations) {
    if (decl.kind === 'VarDecl') {
      genVarDecl(decl);
    }
  }
  for (const decl of ast.declarations) {
    if (decl.kind === 'FuncDecl') {
      emit(
        'FUNC_BEGIN',
        `func ${decl.name}(${decl.params.map((p) => p.name).join(', ')})`,
        decl.name,
        decl.params.map((p) => p.name).join(','),
        decl.name,
        decl.line
      );
      genStmt(decl.body);
      emit('FUNC_END', `endfunc ${decl.name}`, decl.name, undefined, undefined, decl.line);
    }
  }

  return {
    instructions,
    quadruples: buildQuadruples(instructions),
    triples: buildTriples(instructions),
  };
}

export function buildQuadruples(instructions: TacInstr[]): Quadruple[] {
  return instructions.map((ins, index) => ({
    index,
    op: ins.op,
    arg1: ins.arg1 ?? '—',
    arg2: ins.arg2 ?? '—',
    result: ins.result ?? '—',
  }));
}

export function buildTriples(instructions: TacInstr[]): Triple[] {
  const resultToIdx = new Map<string, number>();
  instructions.forEach((ins, idx) => {
    if (ins.result && /^t\d+$/.test(ins.result)) {
      resultToIdx.set(ins.result, idx);
    }
  });

  const formatArg = (arg?: string): string => {
    if (!arg) return '—';
    if (resultToIdx.has(arg)) return `(${resultToIdx.get(arg)})`;
    return arg;
  };

  return instructions.map((ins, index) => ({
    index,
    op: ins.op,
    arg1: formatArg(ins.arg1),
    arg2: ins.op === 'ASSIGN' ? formatArg(ins.result) : formatArg(ins.arg2),
  }));
}
