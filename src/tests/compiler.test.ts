import { describe, expect, it } from 'vitest';
import { DEFAULT_EXAMPLES } from '../compiler/examples';
import { compileProgram } from '../compiler/pipeline';
import { runVirtualMachine } from '../compiler/vm';

describe('MiniC Compiler Pipeline & VM', () => {
  it('compiles and executes recursive fibonacci with #define macros', () => {
    const fib = DEFAULT_EXAMPLES.find((e) => e.id === 'fibonacci.mc')!;
    const res = compileProgram(fib.code);
    expect(res.success).toBe(true);
    expect(res.preprocessor.macros.some((m) => m.name === 'LIMIT' && m.value === '7')).toBe(true);
    expect(res.optimizer.logs.length).toBeGreaterThan(0);

    const vm = runVirtualMachine(res.optimizer.optimizedInstructions);
    expect(vm.error).toBeUndefined();
    expect(vm.output[0]).toBe('AstraCompile Fibonacci Sequence:');
    expect(vm.output).toContain('fib(6) = 8');
    expect(vm.output).toContain('Constant-folded bonus = 6');
  });

  it('compiles and executes array sorting with nested loops and CFG', () => {
    const sortEx = DEFAULT_EXAMPLES.find((e) => e.id === 'quicksort_arrays.mc')!;
    const res = compileProgram(sortEx.code);
    expect(res.success).toBe(true);
    expect(res.optimizer.basicBlocks.length).toBeGreaterThan(3);
    expect(res.optimizer.cfgEdges.length).toBeGreaterThan(2);

    const vm = runVirtualMachine(res.optimizer.optimizedInstructions);
    expect(vm.error).toBeUndefined();
    expect(vm.output).toEqual(['Sorted Array:', '4', '8', '15', '23', '42', '99']);
  });

  it('compiles and executes structs and member access', () => {
    const stEx = DEFAULT_EXAMPLES.find((e) => e.id === 'structs_and_types.mc')!;
    const res = compileProgram(stEx.code);
    expect(res.success).toBe(true);
    expect(res.semantic.symbols.some((s) => s.kind === 'struct' && s.name === 'Point')).toBe(true);

    const vm = runVirtualMachine(res.optimizer.optimizedInstructions);
    expect(vm.error).toBeUndefined();
    expect(vm.output).toEqual(['Manhattan distance = 12']);
  });

  it('performs constant folding, algebraic simplification, and #ifdef in optimizer showcase', () => {
    const optEx = DEFAULT_EXAMPLES.find((e) => e.id === 'optimizer_showcase.mc')!;
    const res = compileProgram(optEx.code);
    expect(res.success).toBe(true);
    expect(res.optimizer.logs.some((l) => l.pass.includes('Constant Folding'))).toBe(true);
    expect(res.optimizer.logs.some((l) => l.pass.includes('Algebraic'))).toBe(true);

    const vm = runVirtualMachine(res.optimizer.optimizedInstructions);
    expect(vm.output).toEqual(['Debug active! folded a = 50', 'Result = 65']);
  });

  it('supports interactive input() via VM input queue', () => {
    const ioEx = DEFAULT_EXAMPLES.find((e) => e.id === 'interactive_input.mc')!;
    const res = compileProgram(ioEx.code);
    expect(res.success).toBe(true);

    const paused = runVirtualMachine(res.optimizer.optimizedInstructions, []);
    expect(paused.waitingForInput).toBe(true);

    const done = runVirtualMachine(res.optimizer.optimizedInstructions, ['5']);
    expect(done.waitingForInput).toBe(false);
    expect(done.output).toEqual(['5! = 120']);
  });

  it('catches semantic type mismatch, undeclared identifiers, and arity errors', () => {
    const errEx = DEFAULT_EXAMPLES.find((e) => e.id === 'error_diagnostics.mc')!;
    const res = compileProgram(errEx.code);
    expect(res.success).toBe(false);
    expect(res.semantic.diagnostics.length).toBeGreaterThanOrEqual(3);
  });

  it('builds register interference graph and target assembly', () => {
    const fib = DEFAULT_EXAMPLES.find((e) => e.id === 'fibonacci.mc')!;
    const res = compileProgram(fib.code);
    expect(res.codegen.liveness.length).toBeGreaterThan(0);
    expect(res.codegen.assembly.length).toBeGreaterThan(10);
  });
});
