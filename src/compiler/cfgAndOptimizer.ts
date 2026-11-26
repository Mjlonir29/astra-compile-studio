import { buildQuadruples } from './icg';
import { BasicBlock, CfgEdge, OptimizerResult, OptLogEntry, TacInstr, TacOp } from './types';

function isNumLiteral(s?: string): boolean {
  return s !== undefined && /^-?\d+(\.\d+)?$/.test(s);
}

function isBoolLiteral(s?: string): boolean {
  return s === 'true' || s === 'false';
}

function isTemp(s?: string): boolean {
  return s !== undefined && /^t\d+$/.test(s);
}

function isSimpleAtom(s?: string): boolean {
  return s !== undefined && (/^-?\d+(\.\d+)?$/.test(s) || s === 'true' || s === 'false' || /^[A-Za-z_][A-Za-z0-9_]*$/.test(s));
}

function opSymbol(op: TacOp): string {
  const map: Partial<Record<TacOp, string>> = {
    ADD: '+',
    SUB: '-',
    MUL: '*',
    DIV: '/',
    MOD: '%',
    EQ: '==',
    NEQ: '!=',
    LT: '<',
    GT: '>',
    LTE: '<=',
    GTE: '>=',
    AND: '&&',
    OR: '||',
  };
  return map[op] ?? op;
}

/**
 * Stage 5: Code Improvement (Optimization) & Control-Flow Graph (CFG) Builder
 */
export function runOptimizerAndCfg(inputInstructions: TacInstr[]): OptimizerResult {
  const logs: OptLogEntry[] = [];
  let instrs = inputInstructions.map((x) => ({ ...x }));

  // Pass 1: Constant Folding & Algebraic Simplification
  instrs = instrs.map((ins) => {
    if (!ins.result) return ins;

    // Constant Folding (Binary Numeric)
    if (isNumLiteral(ins.arg1) && isNumLiteral(ins.arg2)) {
      const a = Number(ins.arg1);
      const b = Number(ins.arg2);
      let folded: string | null = null;
      switch (ins.op) {
        case 'ADD': folded = String(a + b); break;
        case 'SUB': folded = String(a - b); break;
        case 'MUL': folded = String(a * b); break;
        case 'DIV': if (b !== 0) folded = String(Number.isInteger(a) && Number.isInteger(b) ? Math.trunc(a / b) : a / b); break;
        case 'MOD': if (b !== 0) folded = String(a % b); break;
        case 'EQ': folded = String(a === b); break;
        case 'NEQ': folded = String(a !== b); break;
        case 'LT': folded = String(a < b); break;
        case 'GT': folded = String(a > b); break;
        case 'LTE': folded = String(a <= b); break;
        case 'GTE': folded = String(a >= b); break;
      }
      if (folded !== null) {
        const afterText = `${ins.result} = ${folded}`;
        logs.push({
          pass: 'Constant Folding',
          description: `Evaluated constant expression at compile time`,
          before: ins.text,
          after: afterText,
        });
        return { ...ins, op: 'ASSIGN' as TacOp, arg1: folded, arg2: undefined, text: afterText };
      }
    }

    // Constant Folding (Boolean)
    if (isBoolLiteral(ins.arg1) && isBoolLiteral(ins.arg2)) {
      const a = ins.arg1 === 'true';
      const b = ins.arg2 === 'true';
      let folded: string | null = null;
      if (ins.op === 'AND') folded = String(a && b);
      if (ins.op === 'OR') folded = String(a || b);
      if (ins.op === 'EQ') folded = String(a === b);
      if (ins.op === 'NEQ') folded = String(a !== b);
      if (folded !== null) {
        const afterText = `${ins.result} = ${folded}`;
        logs.push({
          pass: 'Constant Folding',
          description: `Folded boolean constant expression`,
          before: ins.text,
          after: afterText,
        });
        return { ...ins, op: 'ASSIGN' as TacOp, arg1: folded, arg2: undefined, text: afterText };
      }
    }

    // Unary folding
    if (ins.op === 'NEG' && isNumLiteral(ins.arg1)) {
      const val = String(-Number(ins.arg1));
      const afterText = `${ins.result} = ${val}`;
      logs.push({ pass: 'Constant Folding', description: 'Folded unary negation', before: ins.text, after: afterText });
      return { ...ins, op: 'ASSIGN', arg1: val, arg2: undefined, text: afterText };
    }
    if (ins.op === 'NOT' && isBoolLiteral(ins.arg1)) {
      const val = String(ins.arg1 !== 'true');
      const afterText = `${ins.result} = ${val}`;
      logs.push({ pass: 'Constant Folding', description: 'Folded boolean NOT', before: ins.text, after: afterText });
      return { ...ins, op: 'ASSIGN', arg1: val, arg2: undefined, text: afterText };
    }

    // Algebraic Simplification
    if (ins.op === 'ADD' && ins.arg2 === '0' && ins.arg1) {
      const afterText = `${ins.result} = ${ins.arg1}`;
      logs.push({ pass: 'Algebraic Simplification', description: 'Identity x + 0 -> x', before: ins.text, after: afterText });
      return { ...ins, op: 'ASSIGN', arg1: ins.arg1, arg2: undefined, text: afterText };
    }
    if (ins.op === 'ADD' && ins.arg1 === '0' && ins.arg2) {
      const afterText = `${ins.result} = ${ins.arg2}`;
      logs.push({ pass: 'Algebraic Simplification', description: 'Identity 0 + x -> x', before: ins.text, after: afterText });
      return { ...ins, op: 'ASSIGN', arg1: ins.arg2, arg2: undefined, text: afterText };
    }
    if (ins.op === 'SUB' && ins.arg2 === '0' && ins.arg1) {
      const afterText = `${ins.result} = ${ins.arg1}`;
      logs.push({ pass: 'Algebraic Simplification', description: 'Identity x - 0 -> x', before: ins.text, after: afterText });
      return { ...ins, op: 'ASSIGN', arg1: ins.arg1, arg2: undefined, text: afterText };
    }
    if (ins.op === 'MUL' && ins.arg2 === '1' && ins.arg1) {
      const afterText = `${ins.result} = ${ins.arg1}`;
      logs.push({ pass: 'Algebraic Simplification', description: 'Identity x * 1 -> x', before: ins.text, after: afterText });
      return { ...ins, op: 'ASSIGN', arg1: ins.arg1, arg2: undefined, text: afterText };
    }
    if (ins.op === 'MUL' && ins.arg1 === '1' && ins.arg2) {
      const afterText = `${ins.result} = ${ins.arg2}`;
      logs.push({ pass: 'Algebraic Simplification', description: 'Identity 1 * x -> x', before: ins.text, after: afterText });
      return { ...ins, op: 'ASSIGN', arg1: ins.arg2, arg2: undefined, text: afterText };
    }
    if (ins.op === 'MUL' && (ins.arg1 === '0' || ins.arg2 === '0')) {
      const afterText = `${ins.result} = 0`;
      logs.push({ pass: 'Algebraic Simplification', description: 'Zero annihilation x * 0 -> 0', before: ins.text, after: afterText });
      return { ...ins, op: 'ASSIGN', arg1: '0', arg2: undefined, text: afterText };
    }
    if (ins.op === 'DIV' && ins.arg2 === '1' && ins.arg1) {
      const afterText = `${ins.result} = ${ins.arg1}`;
      logs.push({ pass: 'Algebraic Simplification', description: 'Identity x / 1 -> x', before: ins.text, after: afterText });
      return { ...ins, op: 'ASSIGN', arg1: ins.arg1, arg2: undefined, text: afterText };
    }

    return ins;
  });

  // Pass 2: Local Copy & Constant Propagation for temporaries within basic blocks
  const tempCopyMap = new Map<string, string>();
  const invalidateCopiesDependingOn = (targetVar: string) => {
    for (const [k, v] of tempCopyMap.entries()) {
      if (k === targetVar || v === targetVar) {
        tempCopyMap.delete(k);
      }
    }
  };

  instrs = instrs.map((ins) => {
    if (ins.op === 'LABEL' || ins.op === 'FUNC_BEGIN' || ins.op === 'FUNC_END' || ins.op === 'GOTO' || ins.op === 'IF_FALSE' || ins.op === 'CALL') {
      // Substitute condition in IF_FALSE before clearing
      let updated = { ...ins };
      if (ins.op === 'IF_FALSE' && ins.arg1 && tempCopyMap.has(ins.arg1)) {
        const rep = tempCopyMap.get(ins.arg1)!;
        const afterText = `ifFalse ${rep} goto ${ins.arg2}`;
        logs.push({ pass: 'Copy Propagation', description: `Propagated '${ins.arg1}' -> '${rep}'`, before: ins.text, after: afterText });
        updated = { ...ins, arg1: rep, text: afterText };
      }
      tempCopyMap.clear();
      return updated;
    }

    let arg1 = ins.arg1;
    let arg2 = ins.arg2;
    let changed = false;

    if (arg1 && tempCopyMap.has(arg1)) {
      arg1 = tempCopyMap.get(arg1)!;
      changed = true;
    }
    if (arg2 && tempCopyMap.has(arg2)) {
      arg2 = tempCopyMap.get(arg2)!;
      changed = true;
    }

    let nextIns = { ...ins, arg1, arg2 };
    if (changed) {
      nextIns.text = rebuildTacText(nextIns);
      logs.push({
        pass: 'Constant/Copy Propagation',
        description: `Replaced temporary reference with propagated value`,
        before: ins.text,
        after: nextIns.text,
      });
    }

    // Re-fold if propagation turned binary op into constants
    if (isNumLiteral(nextIns.arg1) && isNumLiteral(nextIns.arg2) && nextIns.result) {
      const a = Number(nextIns.arg1);
      const b = Number(nextIns.arg2);
      let folded: string | null = null;
      if (nextIns.op === 'ADD') folded = String(a + b);
      else if (nextIns.op === 'SUB') folded = String(a - b);
      else if (nextIns.op === 'MUL') folded = String(a * b);
      else if (nextIns.op === 'DIV' && b !== 0) folded = String(Number.isInteger(a) && Number.isInteger(b) ? Math.trunc(a / b) : a / b);
      if (folded !== null) {
        const beforeFold = nextIns.text;
        nextIns = { ...nextIns, op: 'ASSIGN', arg1: folded, arg2: undefined, text: `${nextIns.result} = ${folded}` };
        logs.push({ pass: 'Constant Folding (Post-Prop)', description: 'Folded newly exposed constants', before: beforeFold, after: nextIns.text });
      }
    }

    if (nextIns.result) {
      invalidateCopiesDependingOn(nextIns.result);
    }

    if (nextIns.op === 'ASSIGN' && nextIns.result && isTemp(nextIns.result) && isSimpleAtom(nextIns.arg1)) {
      tempCopyMap.set(nextIns.result, nextIns.arg1!);
    }

    return nextIns;
  });

  // Pass 3: Peephole Optimization (redundant jumps & constant branches)
  const peepholed: TacInstr[] = [];
  for (let i = 0; i < instrs.length; i++) {
    const cur = instrs[i];
    const nxt = instrs[i + 1];

    if (cur.op === 'GOTO' && nxt?.op === 'LABEL' && cur.arg1 === nxt.result) {
      logs.push({
        pass: 'Peephole Optimization',
        description: `Removed redundant jump to immediately following label '${cur.arg1}'`,
        before: `${cur.text} -> ${nxt.text}`,
        after: nxt.text,
      });
      continue;
    }

    if (cur.op === 'IF_FALSE' && cur.arg1 === 'true') {
      logs.push({
        pass: 'Peephole Optimization',
        description: `Condition is always true; removed dead branch check`,
        before: cur.text,
        after: '(removed)',
      });
      continue;
    }

    if (cur.op === 'IF_FALSE' && cur.arg1 === 'false' && cur.arg2) {
      const afterText = `goto ${cur.arg2}`;
      logs.push({
        pass: 'Peephole Optimization',
        description: `Condition is always false; simplified to unconditional jump`,
        before: cur.text,
        after: afterText,
      });
      peepholed.push({ ...cur, op: 'GOTO', arg1: cur.arg2, arg2: undefined, text: afterText });
      continue;
    }

    peepholed.push(cur);
  }
  instrs = peepholed;

  // Pass 4: Dead Code Elimination (unused pure temporaries)
  let dceChanged = true;
  while (dceChanged) {
    dceChanged = false;
    const usedNames = new Set<string>();
    for (const ins of instrs) {
      if (ins.arg1) usedNames.add(ins.arg1);
      if (ins.arg2) usedNames.add(ins.arg2);
      if ((ins.op === 'STORE_IDX' || ins.op === 'STORE_FIELD') && ins.result) {
        usedNames.add(ins.result);
      }
    }
    const nextList: TacInstr[] = [];
    for (const ins of instrs) {
      const pureTempDef =
        ins.result &&
        isTemp(ins.result) &&
        !['CALL', 'INPUT'].includes(ins.op) &&
        !usedNames.has(ins.result);
      if (pureTempDef) {
        logs.push({
          pass: 'Dead Code Elimination',
          description: `Eliminated unused temporary '${ins.result}'`,
          before: ins.text,
          after: '(removed)',
        });
        dceChanged = true;
        continue;
      }
      nextList.push(ins);
    }
    instrs = nextList;
  }

  // Re-index instructions
  instrs = instrs.map((ins, index) => ({ ...ins, index }));

  // Build Basic Blocks & Control-Flow Graph (CFG)
  const { basicBlocks, cfgEdges } = buildCfg(instrs);

  const origCount = inputInstructions.length;
  const optCount = instrs.length;
  const reductionPercent = origCount > 0 ? Math.max(0, Math.round(((origCount - optCount) / origCount) * 100)) : 0;

  return {
    optimizedInstructions: instrs,
    optimizedQuadruples: buildQuadruples(instrs),
    basicBlocks,
    cfgEdges,
    logs,
    reductionPercent,
  };
}

function rebuildTacText(ins: TacInstr): string {
  switch (ins.op) {
    case 'ASSIGN':
      return `${ins.result} = ${ins.arg1}`;
    case 'NEG':
      return `${ins.result} = -${ins.arg1}`;
    case 'NOT':
      return `${ins.result} = !${ins.arg1}`;
    case 'PRINT':
      return `print ${ins.arg1}`;
    case 'RETURN':
      return ins.arg1 ? `return ${ins.arg1}` : 'return';
    case 'PARAM':
      return `param ${ins.arg1}`;
    case 'LOAD_IDX':
      return `${ins.result} = ${ins.arg1}[${ins.arg2}]`;
    case 'STORE_IDX':
      return `${ins.result}[${ins.arg1}] = ${ins.arg2}`;
    case 'LOAD_FIELD':
      return `${ins.result} = ${ins.arg1}.${ins.arg2}`;
    case 'STORE_FIELD':
      return `${ins.result}.${ins.arg1} = ${ins.arg2}`;
    default:
      if (ins.result && ins.arg1 !== undefined && ins.arg2 !== undefined) {
        return `${ins.result} = ${ins.arg1} ${opSymbol(ins.op)} ${ins.arg2}`;
      }
      return ins.text;
  }
}

function buildCfg(instrs: TacInstr[]): { basicBlocks: BasicBlock[]; cfgEdges: CfgEdge[] } {
  if (instrs.length === 0) return { basicBlocks: [], cfgEdges: [] };

  const leaders = new Set<number>([0]);
  for (let i = 0; i < instrs.length; i++) {
    const ins = instrs[i];
    if (ins.op === 'LABEL' || ins.op === 'FUNC_BEGIN') {
      leaders.add(i);
    }
    if (ins.op === 'GOTO' || ins.op === 'IF_FALSE' || ins.op === 'RETURN' || ins.op === 'FUNC_END') {
      if (i + 1 < instrs.length) leaders.add(i + 1);
    }
  }

  const sortedLeaders = Array.from(leaders).sort((a, b) => a - b);
  const basicBlocks: BasicBlock[] = [];
  const labelToBlock = new Map<string, string>();

  for (let b = 0; b < sortedLeaders.length; b++) {
    const start = sortedLeaders[b];
    const end = b + 1 < sortedLeaders.length ? sortedLeaders[b + 1] : instrs.length;
    const slice = instrs.slice(start, end);
    const id = `B${b}`;
    const first = slice[0];
    const label =
      first?.op === 'FUNC_BEGIN'
        ? `fn ${first.arg1}`
        : first?.op === 'LABEL'
          ? `${first.result}`
          : `Block ${b}`;
    if (first?.op === 'LABEL' && first.result) {
      labelToBlock.set(first.result, id);
    }

    const { liveIn, liveOut } = computeLocalUseDef(slice);
    basicBlocks.push({ id, label, instructions: slice, liveIn, liveOut });
  }

  const cfgEdges: CfgEdge[] = [];
  for (let b = 0; b < basicBlocks.length; b++) {
    const blk = basicBlocks[b];
    const last = blk.instructions[blk.instructions.length - 1];
    if (!last) continue;

    if (last.op === 'GOTO' && last.arg1 && labelToBlock.has(last.arg1)) {
      cfgEdges.push({ from: blk.id, to: labelToBlock.get(last.arg1)!, kind: 'jump' });
    } else if (last.op === 'IF_FALSE') {
      if (b + 1 < basicBlocks.length) {
        cfgEdges.push({ from: blk.id, to: basicBlocks[b + 1].id, kind: 'fallthrough' });
      }
      if (last.arg2 && labelToBlock.has(last.arg2)) {
        cfgEdges.push({ from: blk.id, to: labelToBlock.get(last.arg2)!, kind: 'branch-false' });
      }
    } else if (last.op !== 'RETURN' && last.op !== 'FUNC_END') {
      if (b + 1 < basicBlocks.length && basicBlocks[b + 1].instructions[0]?.op !== 'FUNC_BEGIN') {
        cfgEdges.push({ from: blk.id, to: basicBlocks[b + 1].id, kind: 'fallthrough' });
      }
    }
  }

  return { basicBlocks, cfgEdges };
}

function computeLocalUseDef(slice: TacInstr[]): { liveIn: string[]; liveOut: string[] } {
  const defs = new Set<string>();
  const uses = new Set<string>();
  const isVar = (s?: string) => !!s && /^[A-Za-z_][A-Za-z0-9_]*$/.test(s) && s !== 'true' && s !== 'false';

  for (const ins of slice) {
    if (isVar(ins.arg1) && !defs.has(ins.arg1!) && ins.op !== 'GOTO' && ins.op !== 'CALL' && ins.op !== 'FUNC_BEGIN' && ins.op !== 'FUNC_END') {
      uses.add(ins.arg1!);
    }
    if (isVar(ins.arg2) && !defs.has(ins.arg2!) && ins.op !== 'IF_FALSE' && ins.op !== 'LOAD_FIELD' && ins.op !== 'FUNC_BEGIN') {
      uses.add(ins.arg2!);
    }
    if (isVar(ins.result) && ins.op !== 'LABEL' && ins.op !== 'FUNC_BEGIN') {
      defs.add(ins.result!);
    }
  }
  return {
    liveIn: Array.from(uses),
    liveOut: Array.from(defs),
  };
}
