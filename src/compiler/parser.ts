import {
  AstDecl,
  AstExpr,
  AstStmt,
  BlockNode,
  CompilerDiagnostic,
  FuncDeclNode,
  ParamNode,
  ParserResult,
  ProgramNode,
  StructDeclNode,
  StructField,
  Token,
  VarDeclNode,
} from './types';

export const MINIC_BNF_GRAMMAR: string[] = [
  'Program      -> Decl*',
  'Decl         -> StructDecl | FuncDecl | VarDecl',
  'StructDecl   -> "struct" IDENT "{" FieldDecl* "}"',
  'FieldDecl    -> Type IDENT ";"',
  'FuncDecl     -> Type IDENT "(" ParamList? ")" Block',
  'ParamList    -> Param ("," Param)*',
  'Param        -> Type IDENT',
  'VarDecl      -> Type IDENT ("[" INT "]")? ("=" Expr)? ";"',
  'Type         -> "int" | "float" | "bool" | "string" | "void" | IDENT',
  'Block        -> "{" Stmt* "}"',
  'Stmt         -> Block | VarDecl | IfStmt | WhileStmt | ForStmt | ReturnStmt | PrintStmt | ExprStmt',
  'IfStmt       -> "if" "(" Expr ")" Stmt ("else" Stmt)?',
  'WhileStmt    -> "while" "(" Expr ")" Stmt',
  'ForStmt      -> "for" "(" (VarDecl | Expr? ";") Expr? ";" Expr? ")" Stmt',
  'ReturnStmt   -> "return" Expr? ";"',
  'PrintStmt    -> "print" "(" ArgList? ")" ";"',
  'ExprStmt     -> Expr ";"',
  'Expr         -> Assign',
  'Assign       -> Or ("=" Assign)?',
  'Or           -> And ("||" And)*',
  'And          -> Equality ("&&" Equality)*',
  'Equality     -> Comparison (("==" | "!=") Comparison)*',
  'Comparison   -> Term (("<" | ">" | "<=" | ">=") Term)*',
  'Term         -> Factor (("+" | "-") Factor)*',
  'Factor       -> Unary (("*" | "/" | "%") Unary)*',
  'Unary        -> ("!" | "-") Unary | Postfix',
  'Postfix      -> Primary ( "(" ArgList? ")" | "[" Expr "]" | "." IDENT )*',
  'Primary      -> INT | FLOAT | BOOL | STRING | IDENT | "input" "(" Expr? ")" | "(" Expr ")"',
];

/**
 * Stage 2: Syntax Analyzer (Predictive Recursive-Descent LL(1) / LL(k) Parser)
 * Builds a complete Abstract Syntax Tree (AST) with panic-mode error recovery.
 */
export function runParser(tokens: Token[]): ParserResult {
  let pos = 0;
  let nodeSeq = 1;
  const diagnostics: CompilerDiagnostic[] = [];
  const structNames = new Set<string>();

  // Pre-scan struct declarations so struct types are recognized anywhere in the file
  for (let k = 0; k < tokens.length - 1; k++) {
    if (tokens[k].type === 'KEYWORD' && tokens[k].lexeme === 'struct' && tokens[k + 1].type === 'IDENTIFIER') {
      structNames.add(tokens[k + 1].lexeme);
    }
  }

  const nextId = (prefix: string) => `${prefix}_${nodeSeq++}`;
  const current = () => tokens[Math.min(pos, tokens.length - 1)];
  const peek = (offset = 0) => tokens[Math.min(pos + offset, tokens.length - 1)];
  const isAtEnd = () => current().type === 'EOF';

  const check = (lexeme: string, offset = 0) => peek(offset).lexeme === lexeme && peek(offset).type !== 'EOF';
  const checkType = (type: Token['type'], offset = 0) => peek(offset).type === type;

  const isTypeToken = (offset = 0) => {
    const t = peek(offset);
    return t.type === 'TYPE' || (t.type === 'IDENTIFIER' && structNames.has(t.lexeme));
  };

  const advance = () => {
    const t = current();
    if (!isAtEnd()) pos++;
    return t;
  };

  const reportError = (token: Token, message: string) => {
    diagnostics.push({
      phase: 'parser',
      severity: 'error',
      message,
      line: token.line,
      col: token.col,
      endCol: token.col + Math.max(1, token.lexeme.length),
    });
  };

  const consume = (lexeme: string, message: string): Token | null => {
    if (check(lexeme)) return advance();
    reportError(current(), message);
    return null;
  };

  const consumeType = (type: Token['type'], message: string): Token | null => {
    if (checkType(type)) return advance();
    reportError(current(), message);
    return null;
  };

  const synchronize = () => {
    while (!isAtEnd()) {
      if (peek(-1)?.lexeme === ';') return;
      const lex = current().lexeme;
      if (
        current().type === 'TYPE' ||
        ['struct', 'if', 'while', 'for', 'return', 'print', '}'].includes(lex)
      ) {
        return;
      }
      advance();
    }
  };

  const parseProgram = (): ProgramNode => {
    const declarations: AstDecl[] = [];
    while (!isAtEnd()) {
      const decl = parseTopDecl();
      if (decl) declarations.push(decl);
      else synchronize();
    }
    return {
      id: nextId('prog'),
      kind: 'Program',
      line: 1,
      col: 1,
      declarations,
    };
  };

  const parseTopDecl = (): AstDecl | null => {
    if (check('struct')) return parseStructDecl();
    if (isTypeToken(0)) {
      if (checkType('IDENTIFIER', 1) && check('(', 2)) {
        return parseFuncDecl();
      }
      return parseVarDecl();
    }
    reportError(current(), `Expected declaration ('struct', function, or variable), found '${current().lexeme}'`);
    advance();
    return null;
  };

  const parseStructDecl = (): StructDeclNode | null => {
    const kw = advance(); // 'struct'
    const nameTok = consumeType('IDENTIFIER', `Expected struct name after 'struct'`);
    if (!nameTok) return null;
    structNames.add(nameTok.lexeme);
    if (!consume('{', `Expected '{' after struct '${nameTok.lexeme}'`)) return null;
    const fields: StructField[] = [];
    while (!isAtEnd() && !check('}')) {
      if (!isTypeToken(0)) {
        reportError(current(), `Expected field type in struct '${nameTok.lexeme}'`);
        advance();
        continue;
      }
      const fTypeTok = advance();
      const fNameTok = consumeType('IDENTIFIER', `Expected field name after type '${fTypeTok.lexeme}'`);
      if (!fNameTok) break;
      consume(';', `Expected ';' after struct field '${fNameTok.lexeme}'`);
      fields.push({
        name: fNameTok.lexeme,
        fieldType: fTypeTok.lexeme,
        line: fNameTok.line,
        col: fNameTok.col,
      });
    }
    consume('}', `Expected '}' to close struct '${nameTok.lexeme}'`);
    return {
      id: nextId('struct'),
      kind: 'StructDecl',
      name: nameTok.lexeme,
      fields,
      line: kw.line,
      col: kw.col,
    };
  };

  const parseFuncDecl = (): FuncDeclNode | null => {
    const retTok = advance();
    const nameTok = consumeType('IDENTIFIER', `Expected function name`);
    if (!nameTok) return null;
    consume('(', `Expected '(' after function name '${nameTok.lexeme}'`);

    const params: ParamNode[] = [];
    if (!check(')')) {
      do {
        if (!isTypeToken(0)) {
          reportError(current(), `Expected parameter type`);
          break;
        }
        const pType = advance();
        const pName = consumeType('IDENTIFIER', `Expected parameter name`);
        if (!pName) break;
        params.push({
          id: nextId('param'),
          kind: 'Param',
          name: pName.lexeme,
          paramType: pType.lexeme,
          line: pName.line,
          col: pName.col,
        });
      } while (check(',') && advance());
    }
    consume(')', `Expected ')' after parameter list`);
    const body = parseBlock();
    return {
      id: nextId('func'),
      kind: 'FuncDecl',
      name: nameTok.lexeme,
      returnType: retTok.lexeme,
      params,
      body,
      line: retTok.line,
      col: retTok.col,
    };
  };

  const parseVarDecl = (): VarDeclNode | null => {
    const typeTok = advance();
    const nameTok = consumeType('IDENTIFIER', `Expected variable name after '${typeTok.lexeme}'`);
    if (!nameTok) return null;

    let arrayLength: number | undefined;
    if (check('[')) {
      advance();
      const lenTok = consumeType('INT_LITERAL', `Expected constant integer array size`);
      if (lenTok) arrayLength = parseInt(lenTok.lexeme, 10);
      consume(']', `Expected ']' after array size`);
    }

    let initializer: AstExpr | undefined;
    if (check('=')) {
      advance();
      initializer = parseExpr() ?? undefined;
    }
    consume(';', `Expected ';' after variable declaration '${nameTok.lexeme}'`);

    return {
      id: nextId('var'),
      kind: 'VarDecl',
      name: nameTok.lexeme,
      varType: arrayLength !== undefined ? `${typeTok.lexeme}[]` : typeTok.lexeme,
      arrayLength,
      initializer,
      line: typeTok.line,
      col: typeTok.col,
    };
  };

  const parseBlock = (): BlockNode => {
    const open = current();
    consume('{', `Expected '{' to start block`);
    const statements: AstStmt[] = [];
    while (!isAtEnd() && !check('}')) {
      const stmt = parseStmt();
      if (stmt) statements.push(stmt);
      else synchronize();
    }
    consume('}', `Expected '}' to close block`);
    return {
      id: nextId('block'),
      kind: 'Block',
      statements,
      line: open.line,
      col: open.col,
    };
  };

  const parseStmt = (): AstStmt | null => {
    if (check('{')) return parseBlock();
    if (isTypeToken(0) && checkType('IDENTIFIER', 1)) return parseVarDecl();
    if (check('if')) return parseIfStmt();
    if (check('while')) return parseWhileStmt();
    if (check('for')) return parseForStmt();
    if (check('return')) return parseReturnStmt();
    if (check('print')) return parsePrintStmt();

    const expr = parseExpr();
    if (!expr) {
      advance();
      return null;
    }
    consume(';', `Expected ';' after expression`);
    return {
      id: nextId('estmt'),
      kind: 'ExprStmt',
      expr,
      line: expr.line,
      col: expr.col,
    };
  };

  const parseIfStmt = (): AstStmt => {
    const kw = advance();
    consume('(', `Expected '(' after 'if'`);
    const condition = parseExpr() ?? { id: nextId('err'), kind: 'BoolLit', value: false, line: kw.line, col: kw.col };
    consume(')', `Expected ')' after if condition`);
    const thenBranch = parseStmt() ?? { id: nextId('block'), kind: 'Block', statements: [], line: kw.line, col: kw.col };
    let elseBranch: AstStmt | undefined;
    if (check('else')) {
      advance();
      elseBranch = parseStmt() ?? undefined;
    }
    return {
      id: nextId('if'),
      kind: 'IfStmt',
      condition,
      thenBranch,
      elseBranch,
      line: kw.line,
      col: kw.col,
    };
  };

  const parseWhileStmt = (): AstStmt => {
    const kw = advance();
    consume('(', `Expected '(' after 'while'`);
    const condition = parseExpr() ?? { id: nextId('err'), kind: 'BoolLit', value: false, line: kw.line, col: kw.col };
    consume(')', `Expected ')' after while condition`);
    const body = parseStmt() ?? { id: nextId('block'), kind: 'Block', statements: [], line: kw.line, col: kw.col };
    return {
      id: nextId('while'),
      kind: 'WhileStmt',
      condition,
      body,
      line: kw.line,
      col: kw.col,
    };
  };

  const parseForStmt = (): AstStmt => {
    const kw = advance();
    consume('(', `Expected '(' after 'for'`);

    let init: VarDeclNode | AstExpr | undefined;
    if (check(';')) {
      advance();
    } else if (isTypeToken(0) && checkType('IDENTIFIER', 1)) {
      init = parseVarDecl() ?? undefined;
    } else {
      init = parseExpr() ?? undefined;
      consume(';', `Expected ';' after for-loop initializer`);
    }

    let condition: AstExpr | undefined;
    if (!check(';')) {
      condition = parseExpr() ?? undefined;
    }
    consume(';', `Expected ';' after for-loop condition`);

    let update: AstExpr | undefined;
    if (!check(')')) {
      update = parseExpr() ?? undefined;
    }
    consume(')', `Expected ')' after for-loop clauses`);

    const body = parseStmt() ?? { id: nextId('block'), kind: 'Block', statements: [], line: kw.line, col: kw.col };
    return {
      id: nextId('for'),
      kind: 'ForStmt',
      init,
      condition,
      update,
      body,
      line: kw.line,
      col: kw.col,
    };
  };

  const parseReturnStmt = (): AstStmt => {
    const kw = advance();
    let value: AstExpr | undefined;
    if (!check(';')) {
      value = parseExpr() ?? undefined;
    }
    consume(';', `Expected ';' after return statement`);
    return {
      id: nextId('ret'),
      kind: 'ReturnStmt',
      value,
      line: kw.line,
      col: kw.col,
    };
  };

  const parsePrintStmt = (): AstStmt => {
    const kw = advance();
    consume('(', `Expected '(' after 'print'`);
    const args: AstExpr[] = [];
    if (!check(')')) {
      do {
        const arg = parseExpr();
        if (arg) args.push(arg);
        else break;
      } while (check(',') && advance());
    }
    consume(')', `Expected ')' after print arguments`);
    consume(';', `Expected ';' after print(...)`);
    return {
      id: nextId('print'),
      kind: 'PrintStmt',
      args,
      line: kw.line,
      col: kw.col,
    };
  };

  const parseExpr = (): AstExpr | null => parseAssign();

  const parseAssign = (): AstExpr | null => {
    const left = parseOr();
    if (!left) return null;
    if (check('=')) {
      const eq = advance();
      const value = parseAssign();
      if (!value) return left;
      if (left.kind === 'IdentExpr' || left.kind === 'IndexExpr' || left.kind === 'MemberExpr') {
        return {
          id: nextId('assign'),
          kind: 'AssignExpr',
          target: left,
          value,
          line: eq.line,
          col: eq.col,
        };
      }
      reportError(eq, `Invalid assignment target`);
    }
    return left;
  };

  const parseBinaryLeft = (ops: string[], nextFn: () => AstExpr | null): AstExpr | null => {
    let expr = nextFn();
    if (!expr) return null;
    while (ops.includes(current().lexeme) && current().type === 'OPERATOR') {
      const op = advance();
      const right = nextFn();
      if (!right) break;
      expr = {
        id: nextId('bin'),
        kind: 'BinaryExpr',
        op: op.lexeme,
        left: expr,
        right,
        line: op.line,
        col: op.col,
      };
    }
    return expr;
  };

  const parseOr = () => parseBinaryLeft(['||'], parseAnd);
  const parseAnd = () => parseBinaryLeft(['&&'], parseEquality);
  const parseEquality = () => parseBinaryLeft(['==', '!='], parseComparison);
  const parseComparison = () => parseBinaryLeft(['<', '>', '<=', '>='], parseTerm);
  const parseTerm = () => parseBinaryLeft(['+', '-'], parseFactor);
  const parseFactor = () => parseBinaryLeft(['*', '/', '%'], parseUnary);

  const parseUnary = (): AstExpr | null => {
    if ((check('!') || check('-')) && current().type === 'OPERATOR') {
      const op = advance();
      const operand = parseUnary();
      if (!operand) return null;
      return {
        id: nextId('unary'),
        kind: 'UnaryExpr',
        op: op.lexeme,
        operand,
        line: op.line,
        col: op.col,
      };
    }
    return parsePostfix();
  };

  const parsePostfix = (): AstExpr | null => {
    let expr = parsePrimary();
    if (!expr) return null;

    while (true) {
      if (check('(') && expr.kind === 'IdentExpr') {
        advance();
        const args: AstExpr[] = [];
        if (!check(')')) {
          do {
            const arg = parseExpr();
            if (arg) args.push(arg);
            else break;
          } while (check(',') && advance());
        }
        consume(')', `Expected ')' after arguments in call to '${expr.name}'`);
        expr = {
          id: nextId('call'),
          kind: 'CallExpr',
          callee: expr.name,
          args,
          line: expr.line,
          col: expr.col,
        };
      } else if (check('[')) {
        const br = advance();
        const idx = parseExpr();
        consume(']', `Expected ']' after array index`);
        if (idx) {
          expr = {
            id: nextId('idx'),
            kind: 'IndexExpr',
            array: expr,
            index: idx,
            line: br.line,
            col: br.col,
          };
        }
      } else if (check('.')) {
        const dot = advance();
        const prop = consumeType('IDENTIFIER', `Expected member name after '.'`);
        if (prop) {
          expr = {
            id: nextId('mem'),
            kind: 'MemberExpr',
            object: expr,
            property: prop.lexeme,
            line: dot.line,
            col: dot.col,
          };
        }
      } else {
        break;
      }
    }
    return expr;
  };

  const parsePrimary = (): AstExpr | null => {
    const t = current();
    if (t.type === 'INT_LITERAL') {
      advance();
      return { id: nextId('int'), kind: 'IntLit', value: parseInt(t.lexeme, 10), line: t.line, col: t.col };
    }
    if (t.type === 'FLOAT_LITERAL') {
      advance();
      return { id: nextId('flt'), kind: 'FloatLit', value: parseFloat(t.lexeme), line: t.line, col: t.col };
    }
    if (t.type === 'BOOL_LITERAL') {
      advance();
      return { id: nextId('bool'), kind: 'BoolLit', value: t.lexeme === 'true', line: t.line, col: t.col };
    }
    if (t.type === 'STRING_LITERAL') {
      advance();
      return { id: nextId('str'), kind: 'StringLit', value: t.lexeme, line: t.line, col: t.col };
    }
    if (t.type === 'KEYWORD' && t.lexeme === 'input') {
      advance();
      consume('(', `Expected '(' after 'input'`);
      let prompt: AstExpr | undefined;
      if (!check(')')) {
        prompt = parseExpr() ?? undefined;
      }
      consume(')', `Expected ')' after input(...)`);
      return { id: nextId('inp'), kind: 'InputExpr', prompt, line: t.line, col: t.col };
    }
    if (t.type === 'IDENTIFIER') {
      advance();
      return { id: nextId('id'), kind: 'IdentExpr', name: t.lexeme, line: t.line, col: t.col };
    }
    if (check('(')) {
      advance();
      const inner = parseExpr();
      consume(')', `Expected ')' after grouped expression`);
      return inner;
    }

    reportError(t, `Unexpected token '${t.lexeme}' in expression`);
    return null;
  };

  const ast = parseProgram();
  return {
    ast,
    diagnostics,
    bnfGrammar: MINIC_BNF_GRAMMAR,
  };
}
