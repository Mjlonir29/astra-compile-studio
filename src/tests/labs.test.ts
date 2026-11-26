import { describe, expect, it } from 'vitest';
import { buildAutomataFromRegex, simulateDfa, simulateNfa } from '../labs/automata';
import {
  ASSEMBLER_PRESET,
  DLL_SECONDARY_PRESET,
  MACRO_PRESET,
  runAssembler,
  runLoader,
  runMacroProcessor,
} from '../labs/cousins';
import { analyzeGrammar, GRAMMAR_PRESETS, traceLL1, traceSLR1 } from '../labs/parsingLab';

describe('Automata, Parsing Lab & Compiler Cousins', () => {
  it('converts regex to Thompson NFA and Subset DFA and simulates strings accurately', () => {
    const res = buildAutomataFromRegex('(a|b)*abb');
    expect(res.error).toBeUndefined();
    expect(res.nfa.states.length).toBeGreaterThan(4);
    expect(res.dfa.states.length).toBeGreaterThanOrEqual(4);

    expect(simulateDfa(res.dfa, 'aabbabb').accepted).toBe(true);
    expect(simulateDfa(res.dfa, 'ababa').accepted).toBe(false);
    expect(simulateNfa(res.nfa, 'abb').accepted).toBe(true);
  });

  it('computes FIRST, FOLLOW, LL(1) table and stack trace', () => {
    const ll1Preset = GRAMMAR_PRESETS[0];
    const analysis = analyzeGrammar(ll1Preset.grammar);
    expect(analysis.error).toBeUndefined();
    expect(analysis.isLL1).toBe(true);
    expect(analysis.first['E']).toEqual(expect.arrayContaining(['(', 'id']));
    expect(analysis.follow['E']).toEqual(expect.arrayContaining(['$', ')']));

    const trace = traceLL1(analysis, ll1Preset.sample);
    expect(trace.accepted).toBe(true);
  });

  it('builds LR(0) states, SLR(1) table and shift-reduce trace', () => {
    const slrPreset = GRAMMAR_PRESETS[1];
    const analysis = analyzeGrammar(slrPreset.grammar);
    expect(analysis.error).toBeUndefined();
    expect(analysis.isSLR1).toBe(true);
    expect(analysis.lrStates.length).toBeGreaterThan(5);

    const trace = traceSLR1(analysis, slrPreset.sample);
    expect(trace.accepted).toBe(true);
  });

  it('runs 2-pass and 1-pass macro processor with MNT, MDT, ALA', () => {
    const m2 = runMacroProcessor(MACRO_PRESET, '2-pass');
    expect(m2.errors).toEqual([]);
    expect(m2.mnt.length).toBe(1);
    expect(m2.mnt[0].name).toBe('INCR');
    expect(m2.ala.length).toBe(4);
    expect(m2.expandedCode).toContain('LDA ALPHA');
    expect(m2.expandedCode).toContain('ADD TWO');

    const m1 = runMacroProcessor(MACRO_PRESET, '1-pass');
    expect(m1.expandedCode).toBe(m2.expandedCode);
  });

  it('runs 2-pass assembler and Absolute / Relocating / Direct-Linking Loaders', () => {
    const asm = runAssembler(ASSEMBLER_PRESET, '2-pass');
    expect(asm.errors).toEqual([]);
    expect(asm.symtab.some((s) => s.symbol === 'ALPHA')).toBe(true);
    expect(asm.objectRecords[0].startsWith('H^COPY')).toBe(true);

    const abs = runLoader('absolute', asm.objectRecords);
    expect(abs.memoryMap.length).toBeGreaterThan(0);

    const rel = runLoader('relocating', asm.objectRecords, '4000');
    expect(rel.logs.some((l) => l.includes('Patched M-record'))).toBe(true);

    const dll = runLoader('direct-linking', asm.objectRecords, '5000', DLL_SECONDARY_PRESET);
    expect(dll.estab.some((e) => e.symbol === 'HELPER')).toBe(true);
  });
});
