import { AsmInstr, CodegenResult, InterferenceEdge, LivenessInterval, TacInstr } from './types';

const REGISTERS = ['R0', 'R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7'];

function isVarName(s?: string): s is string {
  return (
    !!s &&
    /^[A-Za-z_][A-Za-z0-9_]*$/.test(s) &&
    s !== 'true' &&
    s !== 'false' &&
    !s.startsWith('L_')
  );
}

/**
 * Stage 6: Register Allocation (Liveness + Graph Coloring / Linear Scan) & Target Code Generation
 * Maps TAC instructions into structured target assembly with register allocation metadata.
 */
export function runCodegen(instrs: TacInstr[]): CodegenResult {
  const ranges = new Map<string, { start: number; end: number }>();

  const touch = (name: string | undefined, idx: number) => {
    if (!isVarName(name)) return;
    const prev = ranges.get(name);
    if (!prev) ranges.set(name, { start: idx, end: idx });
    else prev.end = Math.max(prev.end, idx);
  };

  instrs.forEach((ins, idx) => {
    if (ins.op === 'FUNC_BEGIN') {
      if (ins.arg2) {
        ins.arg2.split(',').filter(Boolean).forEach((p) => touch(p.trim(), idx));
      }
      return;
    }
    if (ins.op === 'LABEL' || ins.op === 'GOTO' || ins.op === 'FUNC_END') return;
    if (ins.op === 'CALL') {
      touch(ins.result, idx);
      return;
    }
    if (ins.op === 'IF_FALSE') {
      touch(ins.arg1, idx);
      return;
    }
    if (ins.op !== 'ALLOC_STRUCT') touch(ins.arg1, idx);
    if (ins.op !== 'LOAD_FIELD' && ins.op !== 'STORE_FIELD') touch(ins.arg2, idx);
    touch(ins.result, idx);
  });

  const nodes = Array.from(ranges.keys());
  const edges: InterferenceEdge[] = [];
  const adj = new Map<string, Set<string>>();
  nodes.forEach((n) => adj.set(n, new Set()));

  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i];
      const b = nodes[j];
      const ra = ranges.get(a)!;
      const rb = ranges.get(b)!;
      if (ra.start <= rb.end && rb.start <= ra.end) {
        edges.push({ a, b });
        adj.get(a)!.add(b);
        adj.get(b)!.add(a);
      }
    }
  }

  // Greedy Graph Coloring (ordered by degree descending)
  const sortedNodes = [...nodes].sort((a, b) => adj.get(b)!.size - adj.get(a)!.size);
  const registerMap: Record<string, string> = {};
  const liveness: LivenessInterval[] = [];

  for (const node of sortedNodes) {
    const usedRegs = new Set<string>();
    for (const neighbor of adj.get(node)!) {
      if (registerMap[neighbor]) usedRegs.add(registerMap[neighbor]);
    }
    const freeReg = REGISTERS.find((r) => !usedRegs.has(r));
    const reg = freeReg ?? `[BP-${(liveness.filter((l) => l.spilled).length + 1) * 4}]`;
    registerMap[node] = reg;
  }

  for (const node of nodes) {
    const r = ranges.get(node)!;
    const reg = registerMap[node];
    liveness.push({
      variable: node,
      start: r.start,
      end: r.end,
      register: reg,
      spilled: reg.startsWith('['),
    });
  }
  liveness.sort((a, b) => a.start - b.start);

  const fmt = (operand?: string): string => {
    if (!operand) return '';
    return registerMap[operand] ? `${registerMap[operand]} (${operand})` : operand;
  };

  const assembly: AsmInstr[] = [];
  const pushAsm = (opcode: string, operands: string[], comment?: string, label?: string) => {
    const idx = assembly.length;
    const body = operands.length > 0 ? `${opcode.padEnd(10, ' ')} ${operands.join(', ')}` : opcode;
    const text = label ? `${label}:` : `    ${body}${comment ? `    ; ${comment}` : ''}`;
    assembly.push({ index: idx, label, opcode, operands, comment, text });
  };

  for (const ins of instrs) {
    switch (ins.op) {
      case 'FUNC_BEGIN':
        pushAsm('PROC', [ins.arg1 ?? 'fn'], `prologue`, `${ins.arg1}`);
        pushAsm('PUSH', ['BP'], 'save frame pointer');
        pushAsm('MOV', ['BP', 'SP'], 'establish activation record');
        break;
      case 'FUNC_END':
        pushAsm('MOV', ['SP', 'BP'], 'restore stack pointer');
        pushAsm('POP', ['BP'], 'restore frame pointer');
        pushAsm('RET', [], `end ${ins.arg1}`);
        break;
      case 'LABEL':
        pushAsm('NOP', [], undefined, ins.result);
        break;
      case 'ASSIGN':
        pushAsm('MOV', [fmt(ins.result), fmt(ins.arg1)], ins.text);
        break;
      case 'ADD':
      case 'SUB':
      case 'MUL':
      case 'DIV':
      case 'MOD':
      case 'AND':
      case 'OR':
        pushAsm(ins.op, [fmt(ins.result), fmt(ins.arg1), fmt(ins.arg2)], ins.text);
        break;
      case 'EQ':
      case 'NEQ':
      case 'LT':
      case 'GT':
      case 'LTE':
      case 'GTE':
        pushAsm('CMP', [fmt(ins.arg1), fmt(ins.arg2)], ins.text);
        pushAsm(`SET_${ins.op}`, [fmt(ins.result)]);
        break;
      case 'NEG':
        pushAsm('NEG', [fmt(ins.result), fmt(ins.arg1)], ins.text);
        break;
      case 'NOT':
        pushAsm('NOT', [fmt(ins.result), fmt(ins.arg1)], ins.text);
        break;
      case 'GOTO':
        pushAsm('JMP', [ins.arg1 ?? ''], ins.text);
        break;
      case 'IF_FALSE':
        pushAsm('CMP', [fmt(ins.arg1), '0'], ins.text);
        pushAsm('JZ', [ins.arg2 ?? '']);
        break;
      case 'PARAM':
        pushAsm('PUSH', [fmt(ins.arg1)], ins.text);
        break;
      case 'CALL':
        pushAsm('CALL', [ins.arg1 ?? '', ins.arg2 ?? '0'], ins.text);
        if (ins.result) pushAsm('MOV', [fmt(ins.result), 'RETVAL'], 'capture return value');
        break;
      case 'RETURN':
        if (ins.arg1) pushAsm('MOV', ['RETVAL', fmt(ins.arg1)], ins.text);
        pushAsm('RET', []);
        break;
      case 'PRINT':
        pushAsm('SYS_OUT', [fmt(ins.arg1)], ins.text);
        break;
      case 'INPUT':
        pushAsm('SYS_IN', [fmt(ins.result)], ins.text);
        break;
      case 'ALLOC_ARR':
        pushAsm('ALLOC', [fmt(ins.result), ins.arg1 ?? '1'], ins.text);
        break;
      case 'LOAD_IDX':
        pushAsm('LD_IDX', [fmt(ins.result), `${fmt(ins.arg1)}[${fmt(ins.arg2)}]`], ins.text);
        break;
      case 'STORE_IDX':
        pushAsm('ST_IDX', [`${fmt(ins.result)}[${fmt(ins.arg1)}]`, fmt(ins.arg2)], ins.text);
        break;
      case 'ALLOC_STRUCT':
        pushAsm('ALLOC_OBJ', [fmt(ins.result), ins.arg1 ?? 'struct'], ins.text);
        break;
      case 'LOAD_FIELD':
        pushAsm('LD_FLD', [fmt(ins.result), `${fmt(ins.arg1)}.${ins.arg2}`], ins.text);
        break;
      case 'STORE_FIELD':
        pushAsm('ST_FLD', [`${fmt(ins.result)}.${ins.arg1}`, fmt(ins.arg2)], ins.text);
        break;
    }
  }

  return {
    liveness,
    interferenceNodes: nodes,
    interferenceEdges: edges,
    registerMap,
    assembly,
    assemblyText: assembly.map((a) => a.text).join('\n'),
  };
}
