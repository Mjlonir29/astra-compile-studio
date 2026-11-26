import { runOptimizerAndCfg } from './cfgAndOptimizer';
import { runCodegen } from './codegen';
import { runIcg } from './icg';
import { runLexer } from './lexer';
import { runParser } from './parser';
import { runPreprocessor } from './preprocessor';
import { runSemanticAnalysis } from './semantic';
import { CompilationResult, CompilerDiagnostic, PhaseTiming } from './types';

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

/**
 * Master Compiler Orchestrator
 * Executes all analysis and synthesis phases in order and records diagnostics & timings.
 */
export function compileProgram(source: string): CompilationResult {
  const timings: PhaseTiming[] = [];
  const allDiagnostics: CompilerDiagnostic[] = [];

  // Phase 0: Preprocessor
  const t0 = nowMs();
  const preprocessor = runPreprocessor(source);
  allDiagnostics.push(...preprocessor.diagnostics);
  const preErr = preprocessor.diagnostics.some((d) => d.severity === 'error');
  timings.push({
    phase: 'preprocessor',
    label: 'Preprocessor',
    durationMs: +(nowMs() - t0).toFixed(2),
    status: preErr ? 'error' : 'ok',
  });

  // Phase 1: Lexical Analysis
  const t1 = nowMs();
  const lexer = runLexer(preprocessor.code);
  allDiagnostics.push(...lexer.diagnostics);
  const lexErr = lexer.diagnostics.some((d) => d.severity === 'error');
  timings.push({
    phase: 'lexer',
    label: 'Lexical Analysis',
    durationMs: +(nowMs() - t1).toFixed(2),
    status: lexErr ? 'error' : 'ok',
  });

  // Phase 2: Syntax Analysis
  const t2 = nowMs();
  const parser = runParser(lexer.tokens);
  allDiagnostics.push(...parser.diagnostics);
  const parseErr = parser.diagnostics.some((d) => d.severity === 'error');
  timings.push({
    phase: 'parser',
    label: 'Syntax Analysis',
    durationMs: +(nowMs() - t2).toFixed(2),
    status: parseErr ? 'error' : 'ok',
  });

  // Phase 3: Semantic Analysis
  const t3 = nowMs();
  const semantic = parseErr
    ? { symbols: [], sddLog: [], diagnostics: [] }
    : runSemanticAnalysis(parser.ast);
  allDiagnostics.push(...semantic.diagnostics);
  const semErr = semantic.diagnostics.some((d) => d.severity === 'error');
  timings.push({
    phase: 'semantic',
    label: 'Semantic & Symbol Table',
    durationMs: +(nowMs() - t3).toFixed(2),
    status: parseErr ? 'skipped' : semErr ? 'error' : 'ok',
  });

  const canSynthesize = !preErr && !lexErr && !parseErr && !semErr;

  // Phase 4: Intermediate Code Generation
  const t4 = nowMs();
  const icg = canSynthesize ? runIcg(parser.ast) : { instructions: [], quadruples: [], triples: [] };
  timings.push({
    phase: 'icg',
    label: 'IR (TAC & Quads)',
    durationMs: +(nowMs() - t4).toFixed(2),
    status: canSynthesize ? 'ok' : 'skipped',
  });

  // Phase 5: CFG & Optimization
  const t5 = nowMs();
  const optimizer = canSynthesize
    ? runOptimizerAndCfg(icg.instructions)
    : {
        optimizedInstructions: [],
        optimizedQuadruples: [],
        basicBlocks: [],
        cfgEdges: [],
        logs: [],
        reductionPercent: 0,
      };
  timings.push({
    phase: 'optimizer',
    label: 'CFG & Optimizer',
    durationMs: +(nowMs() - t5).toFixed(2),
    status: canSynthesize ? 'ok' : 'skipped',
  });

  // Phase 6: Register Allocation & Target Code Generation
  const t6 = nowMs();
  const codegen = canSynthesize
    ? runCodegen(optimizer.optimizedInstructions)
    : {
        liveness: [],
        interferenceNodes: [],
        interferenceEdges: [],
        registerMap: {},
        assembly: [],
        assemblyText: '',
      };
  timings.push({
    phase: 'codegen',
    label: 'RegAlloc & Target ASM',
    durationMs: +(nowMs() - t6).toFixed(2),
    status: canSynthesize ? 'ok' : 'skipped',
  });

  return {
    source,
    preprocessor,
    lexer,
    parser,
    semantic,
    icg,
    optimizer,
    codegen,
    diagnostics: allDiagnostics,
    timings,
    success: canSynthesize,
  };
}
