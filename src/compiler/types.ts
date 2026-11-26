export type CompilerPhaseId =
  | 'preprocessor'
  | 'lexer'
  | 'parser'
  | 'semantic'
  | 'icg'
  | 'optimizer'
  | 'codegen'
  | 'vm';

export interface CompilerDiagnostic {
  phase: CompilerPhaseId;
  severity: 'error' | 'warning' | 'info';
  message: string;
  line: number;
  col: number;
  endCol?: number;
}

export interface MacroDef {
  name: string;
  value: string;
  line: number;
}

export interface MacroExpansion {
  line: number;
  macro: string;
  original: string;
  expanded: string;
}

export interface PreprocessResult {
  code: string;
  macros: MacroDef[];
  expansions: MacroExpansion[];
  diagnostics: CompilerDiagnostic[];
}

export type TokenType =
  | 'KEYWORD'
  | 'TYPE'
  | 'IDENTIFIER'
  | 'INT_LITERAL'
  | 'FLOAT_LITERAL'
  | 'STRING_LITERAL'
  | 'BOOL_LITERAL'
  | 'OPERATOR'
  | 'DELIMITER'
  | 'EOF';

export interface Token {
  id: number;
  type: TokenType;
  lexeme: string;
  line: number;
  col: number;
  dfaPath: string;
}

export interface LexerResult {
  tokens: Token[];
  commentsRemoved: number;
  whitespaceSkipped: number;
  diagnostics: CompilerDiagnostic[];
}

export type MiniType = string; // 'int' | 'float' | 'bool' | 'string' | 'void' | struct name | `${base}[]`

export interface BaseAstNode {
  id: string;
  kind: string;
  line: number;
  col: number;
  inferredType?: MiniType;
  sddNote?: string;
}

export interface ProgramNode extends BaseAstNode {
  kind: 'Program';
  declarations: AstDecl[];
}

export type AstDecl = StructDeclNode | FuncDeclNode | VarDeclNode;

export interface StructField {
  name: string;
  fieldType: MiniType;
  line: number;
  col: number;
}

export interface StructDeclNode extends BaseAstNode {
  kind: 'StructDecl';
  name: string;
  fields: StructField[];
}

export interface ParamNode extends BaseAstNode {
  kind: 'Param';
  name: string;
  paramType: MiniType;
}

export interface FuncDeclNode extends BaseAstNode {
  kind: 'FuncDecl';
  name: string;
  returnType: MiniType;
  params: ParamNode[];
  body: BlockNode;
}

export interface VarDeclNode extends BaseAstNode {
  kind: 'VarDecl';
  name: string;
  varType: MiniType;
  arrayLength?: number;
  initializer?: AstExpr;
}

export interface BlockNode extends BaseAstNode {
  kind: 'Block';
  statements: AstStmt[];
}

export type AstStmt =
  | BlockNode
  | VarDeclNode
  | IfStmtNode
  | WhileStmtNode
  | ForStmtNode
  | ReturnStmtNode
  | PrintStmtNode
  | ExprStmtNode;

export interface IfStmtNode extends BaseAstNode {
  kind: 'IfStmt';
  condition: AstExpr;
  thenBranch: AstStmt;
  elseBranch?: AstStmt;
}

export interface WhileStmtNode extends BaseAstNode {
  kind: 'WhileStmt';
  condition: AstExpr;
  body: AstStmt;
}

export interface ForStmtNode extends BaseAstNode {
  kind: 'ForStmt';
  init?: VarDeclNode | AstExpr;
  condition?: AstExpr;
  update?: AstExpr;
  body: AstStmt;
}

export interface ReturnStmtNode extends BaseAstNode {
  kind: 'ReturnStmt';
  value?: AstExpr;
}

export interface PrintStmtNode extends BaseAstNode {
  kind: 'PrintStmt';
  args: AstExpr[];
}

export interface ExprStmtNode extends BaseAstNode {
  kind: 'ExprStmt';
  expr: AstExpr;
}

export type AstExpr =
  | AssignExprNode
  | BinaryExprNode
  | UnaryExprNode
  | CallExprNode
  | IndexExprNode
  | MemberExprNode
  | InputExprNode
  | IntLitNode
  | FloatLitNode
  | BoolLitNode
  | StringLitNode
  | IdentExprNode;

export interface AssignExprNode extends BaseAstNode {
  kind: 'AssignExpr';
  target: IdentExprNode | IndexExprNode | MemberExprNode;
  value: AstExpr;
}

export interface BinaryExprNode extends BaseAstNode {
  kind: 'BinaryExpr';
  op: string;
  left: AstExpr;
  right: AstExpr;
}

export interface UnaryExprNode extends BaseAstNode {
  kind: 'UnaryExpr';
  op: string;
  operand: AstExpr;
}

export interface CallExprNode extends BaseAstNode {
  kind: 'CallExpr';
  callee: string;
  args: AstExpr[];
}

export interface IndexExprNode extends BaseAstNode {
  kind: 'IndexExpr';
  array: AstExpr;
  index: AstExpr;
}

export interface MemberExprNode extends BaseAstNode {
  kind: 'MemberExpr';
  object: AstExpr;
  property: string;
}

export interface InputExprNode extends BaseAstNode {
  kind: 'InputExpr';
  prompt?: AstExpr;
}

export interface IntLitNode extends BaseAstNode {
  kind: 'IntLit';
  value: number;
}

export interface FloatLitNode extends BaseAstNode {
  kind: 'FloatLit';
  value: number;
}

export interface BoolLitNode extends BaseAstNode {
  kind: 'BoolLit';
  value: boolean;
}

export interface StringLitNode extends BaseAstNode {
  kind: 'StringLit';
  value: string;
}

export interface IdentExprNode extends BaseAstNode {
  kind: 'IdentExpr';
  name: string;
}

export type AstNode = ProgramNode | AstDecl | ParamNode | AstStmt | AstExpr;

export interface ParserResult {
  ast: ProgramNode | null;
  diagnostics: CompilerDiagnostic[];
  bnfGrammar: string[];
}

export interface SymbolEntry {
  id: string;
  name: string;
  kind: 'variable' | 'array' | 'parameter' | 'function' | 'struct';
  dataType: MiniType;
  scopeName: string;
  scopeLevel: number;
  line: number;
  offset: number;
  size: number;
  params?: { name: string; type: MiniType }[];
  fields?: { name: string; type: MiniType; offset: number }[];
}

export interface SddLogEntry {
  nodeId: string;
  rule: string;
  synthesizedType: string;
  line: number;
}

export interface SemanticResult {
  symbols: SymbolEntry[];
  sddLog: SddLogEntry[];
  diagnostics: CompilerDiagnostic[];
}

export type TacOp =
  | 'ASSIGN'
  | 'ADD'
  | 'SUB'
  | 'MUL'
  | 'DIV'
  | 'MOD'
  | 'EQ'
  | 'NEQ'
  | 'LT'
  | 'GT'
  | 'LTE'
  | 'GTE'
  | 'AND'
  | 'OR'
  | 'NOT'
  | 'NEG'
  | 'LABEL'
  | 'GOTO'
  | 'IF_FALSE'
  | 'PARAM'
  | 'CALL'
  | 'RETURN'
  | 'PRINT'
  | 'INPUT'
  | 'ALLOC_ARR'
  | 'LOAD_IDX'
  | 'STORE_IDX'
  | 'ALLOC_STRUCT'
  | 'LOAD_FIELD'
  | 'STORE_FIELD'
  | 'FUNC_BEGIN'
  | 'FUNC_END';

export interface TacInstr {
  index: number;
  op: TacOp;
  arg1?: string;
  arg2?: string;
  result?: string;
  text: string;
  line?: number;
}

export interface Quadruple {
  index: number;
  op: string;
  arg1: string;
  arg2: string;
  result: string;
}

export interface Triple {
  index: number;
  op: string;
  arg1: string;
  arg2: string;
}

export interface IcgResult {
  instructions: TacInstr[];
  quadruples: Quadruple[];
  triples: Triple[];
}

export interface BasicBlock {
  id: string;
  label: string;
  instructions: TacInstr[];
  liveIn: string[];
  liveOut: string[];
}

export interface CfgEdge {
  from: string;
  to: string;
  kind: 'fallthrough' | 'jump' | 'branch-false';
}

export interface OptLogEntry {
  pass: string;
  description: string;
  before: string;
  after: string;
}

export interface OptimizerResult {
  optimizedInstructions: TacInstr[];
  optimizedQuadruples: Quadruple[];
  basicBlocks: BasicBlock[];
  cfgEdges: CfgEdge[];
  logs: OptLogEntry[];
  reductionPercent: number;
}

export interface LivenessInterval {
  variable: string;
  start: number;
  end: number;
  register: string;
  spilled: boolean;
}

export interface InterferenceEdge {
  a: string;
  b: string;
}

export interface AsmInstr {
  index: number;
  label?: string;
  opcode: string;
  operands: string[];
  comment?: string;
  text: string;
}

export interface CodegenResult {
  liveness: LivenessInterval[];
  interferenceNodes: string[];
  interferenceEdges: InterferenceEdge[];
  registerMap: Record<string, string>;
  assembly: AsmInstr[];
  assemblyText: string;
}

export interface ActivationRecord {
  funcName: string;
  returnIp: number;
  params: Record<string, unknown>;
  locals: Record<string, unknown>;
}

export interface VmStepSnapshot {
  step: number;
  ip: number;
  instruction: string;
  callStack: ActivationRecord[];
  globals: Record<string, unknown>;
  output: string[];
  halted: boolean;
}

export interface VmResult {
  output: string[];
  steps: VmStepSnapshot[];
  halted: boolean;
  waitingForInput: boolean;
  inputPrompt?: string;
  error?: string;
  cycles: number;
}

export interface PhaseTiming {
  phase: CompilerPhaseId;
  label: string;
  durationMs: number;
  status: 'ok' | 'error' | 'skipped';
}

export interface CompilationResult {
  source: string;
  preprocessor: PreprocessResult;
  lexer: LexerResult;
  parser: ParserResult;
  semantic: SemanticResult;
  icg: IcgResult;
  optimizer: OptimizerResult;
  codegen: CodegenResult;
  diagnostics: CompilerDiagnostic[];
  timings: PhaseTiming[];
  success: boolean;
}
