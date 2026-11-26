import { ActivationRecord, TacInstr, VmResult, VmStepSnapshot } from './types';

function parseLiteralOrLookup(
  token: string | undefined,
  callStack: ActivationRecord[],
  globals: Record<string, unknown>
): unknown {
  if (token === undefined) return undefined;
  if (token === 'true') return true;
  if (token === 'false') return false;
  if (/^-?\d+$/.test(token)) return parseInt(token, 10);
  if (/^-?\d+\.\d+$/.test(token)) return parseFloat(token);
  if (token.startsWith('"') && token.endsWith('"')) {
    try {
      return JSON.parse(token);
    } catch {
      return token.slice(1, -1);
    }
  }
  const top = callStack[callStack.length - 1];
  if (top) {
    if (token in top.locals) return top.locals[token];
    if (token in top.params) return top.params[token];
  }
  if (token in globals) return globals[token];
  return 0;
}

function storeVar(
  name: string,
  value: unknown,
  callStack: ActivationRecord[],
  globals: Record<string, unknown>
) {
  const top = callStack[callStack.length - 1];
  if (!top) {
    globals[name] = value;
    return;
  }
  if (name in globals && !(name in top.locals) && !(name in top.params)) {
    globals[name] = value;
    return;
  }
  if (name in top.params) {
    top.params[name] = value;
    return;
  }
  top.locals[name] = value;
}

function deepCloneRecords(stack: ActivationRecord[]): ActivationRecord[] {
  return stack.map((rec) => ({
    funcName: rec.funcName,
    returnIp: rec.returnIp,
    params: { ...rec.params },
    locals: structuredCloneSafe(rec.locals),
  }));
}

function structuredCloneSafe(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (Array.isArray(v)) out[k] = [...v];
    else if (v && typeof v === 'object') out[k] = { ...(v as Record<string, unknown>) };
    else out[k] = v;
  }
  return out;
}

/**
 * Runtime Environment & Virtual Machine
 * Executes TAC instructions with full Activation Records (call stack, parameters,
 * local scope isolation, return addresses) and captures step-by-step snapshots.
 */
export function runVirtualMachine(
  instrs: TacInstr[],
  inputs: string[] = [],
  maxSteps = 5000
): VmResult {
  const output: string[] = [];
  const steps: VmStepSnapshot[] = [];

  if (instrs.length === 0) {
    return { output, steps, halted: true, waitingForInput: false, cycles: 0 };
  }

  // Index labels and functions
  const labels = new Map<string, number>();
  const funcs = new Map<string, { startIp: number; params: string[] }>();

  instrs.forEach((ins, idx) => {
    if (ins.op === 'LABEL' && ins.result) {
      labels.set(ins.result, idx);
    } else if (ins.op === 'FUNC_BEGIN' && ins.arg1) {
      const params = ins.arg2 ? ins.arg2.split(',').filter(Boolean) : [];
      funcs.set(ins.arg1, { startIp: idx + 1, params });
    }
  });

  const globals: Record<string, unknown> = {};
  const callStack: ActivationRecord[] = [];
  const paramQueue: unknown[] = [];
  const returnTargetStack: (string | undefined)[] = [];
  let inputIdx = 0;

  // Execute global variable initializers before jumping into main()
  let ip = 0;
  let cycles = 0;

  // Find end of global section (first FUNC_BEGIN)
  const firstFuncIdx = instrs.findIndex((ins) => ins.op === 'FUNC_BEGIN');
  const globalEnd = firstFuncIdx === -1 ? instrs.length : firstFuncIdx;

  while (ip < globalEnd && cycles < maxSteps) {
    const ins = instrs[ip];
    cycles++;
    const res = execSingle(ins);
    if (res.waitInput) {
      return {
        output,
        steps,
        halted: false,
        waitingForInput: true,
        inputPrompt: res.prompt,
        cycles,
      };
    }
    if (res.error) {
      return { output, steps, halted: true, waitingForInput: false, error: res.error, cycles };
    }
    ip = res.nextIp ?? ip + 1;
  }

  const mainFn = funcs.get('main');
  if (!mainFn) {
    steps.push({
      step: steps.length,
      ip,
      instruction: '(globals complete — no main() entry)',
      callStack: [],
      globals: structuredCloneSafe(globals),
      output: [...output],
      halted: true,
    });
    return { output, steps, halted: true, waitingForInput: false, cycles };
  }

  callStack.push({
    funcName: 'main',
    returnIp: -1,
    params: {},
    locals: {},
  });
  returnTargetStack.push(undefined);
  ip = mainFn.startIp;

  while (ip >= 0 && ip < instrs.length && cycles < maxSteps) {
    const ins = instrs[ip];
    cycles++;
    const res = execSingle(ins);

    if (steps.length < 350) {
      steps.push({
        step: steps.length,
        ip,
        instruction: ins.text,
        callStack: deepCloneRecords(callStack),
        globals: structuredCloneSafe(globals),
        output: [...output],
        halted: res.halted ?? false,
      });
    }

    if (res.waitInput) {
      return {
        output,
        steps,
        halted: false,
        waitingForInput: true,
        inputPrompt: res.prompt,
        cycles,
      };
    }
    if (res.error) {
      return { output, steps, halted: true, waitingForInput: false, error: res.error, cycles };
    }
    if (res.halted) {
      return { output, steps, halted: true, waitingForInput: false, cycles };
    }
    ip = res.nextIp ?? ip + 1;
  }

  if (cycles >= maxSteps) {
    return {
      output,
      steps,
      halted: true,
      waitingForInput: false,
      error: `Execution stopped after ${maxSteps} steps (possible infinite loop)`,
      cycles,
    };
  }

  return { output, steps, halted: true, waitingForInput: false, cycles };

  function execSingle(ins: TacInstr): {
    nextIp?: number;
    halted?: boolean;
    waitInput?: boolean;
    prompt?: string;
    error?: string;
  } {
    const val = (t?: string) => parseLiteralOrLookup(t, callStack, globals);

    switch (ins.op) {
      case 'LABEL':
        return {};
      case 'GOTO': {
        const target = ins.arg1 ? labels.get(ins.arg1) : undefined;
        if (target === undefined) return { error: `Unknown jump label '${ins.arg1}'` };
        return { nextIp: target };
      }
      case 'IF_FALSE': {
        const cond = val(ins.arg1);
        if (!cond) {
          const target = ins.arg2 ? labels.get(ins.arg2) : undefined;
          if (target === undefined) return { error: `Unknown branch label '${ins.arg2}'` };
          return { nextIp: target };
        }
        return {};
      }
      case 'ASSIGN':
        if (ins.result) storeVar(ins.result, val(ins.arg1), callStack, globals);
        return {};
      case 'NEG':
        if (ins.result) storeVar(ins.result, -Number(val(ins.arg1)), callStack, globals);
        return {};
      case 'NOT':
        if (ins.result) storeVar(ins.result, !val(ins.arg1), callStack, globals);
        return {};
      case 'ADD': {
        const a = val(ins.arg1);
        const b = val(ins.arg2);
        const r = typeof a === 'string' || typeof b === 'string' ? `${a}${b}` : Number(a) + Number(b);
        if (ins.result) storeVar(ins.result, r, callStack, globals);
        return {};
      }
      case 'SUB':
        if (ins.result) storeVar(ins.result, Number(val(ins.arg1)) - Number(val(ins.arg2)), callStack, globals);
        return {};
      case 'MUL':
        if (ins.result) storeVar(ins.result, Number(val(ins.arg1)) * Number(val(ins.arg2)), callStack, globals);
        return {};
      case 'DIV': {
        const b = Number(val(ins.arg2));
        if (b === 0) return { error: `Runtime error: Division by zero (line ${ins.line ?? '?'})` };
        const a = Number(val(ins.arg1));
        const r = Number.isInteger(a) && Number.isInteger(b) ? Math.trunc(a / b) : a / b;
        if (ins.result) storeVar(ins.result, r, callStack, globals);
        return {};
      }
      case 'MOD': {
        const b = Number(val(ins.arg2));
        if (b === 0) return { error: `Runtime error: Modulo by zero (line ${ins.line ?? '?'})` };
        if (ins.result) storeVar(ins.result, Number(val(ins.arg1)) % b, callStack, globals);
        return {};
      }
      case 'EQ':
        if (ins.result) storeVar(ins.result, val(ins.arg1) === val(ins.arg2), callStack, globals);
        return {};
      case 'NEQ':
        if (ins.result) storeVar(ins.result, val(ins.arg1) !== val(ins.arg2), callStack, globals);
        return {};
      case 'LT':
        if (ins.result) storeVar(ins.result, Number(val(ins.arg1)) < Number(val(ins.arg2)), callStack, globals);
        return {};
      case 'GT':
        if (ins.result) storeVar(ins.result, Number(val(ins.arg1)) > Number(val(ins.arg2)), callStack, globals);
        return {};
      case 'LTE':
        if (ins.result) storeVar(ins.result, Number(val(ins.arg1)) <= Number(val(ins.arg2)), callStack, globals);
        return {};
      case 'GTE':
        if (ins.result) storeVar(ins.result, Number(val(ins.arg1)) >= Number(val(ins.arg2)), callStack, globals);
        return {};
      case 'AND':
        if (ins.result) storeVar(ins.result, Boolean(val(ins.arg1)) && Boolean(val(ins.arg2)), callStack, globals);
        return {};
      case 'OR':
        if (ins.result) storeVar(ins.result, Boolean(val(ins.arg1)) || Boolean(val(ins.arg2)), callStack, globals);
        return {};
      case 'PRINT': {
        const v = val(ins.arg1);
        output.push(String(v));
        return {};
      }
      case 'INPUT': {
        const promptText = ins.arg1 ? String(val(ins.arg1)) : 'Enter value:';
        if (inputIdx >= inputs.length) {
          return { waitInput: true, prompt: promptText };
        }
        const raw = inputs[inputIdx++];
        const parsed = /^-?\d+$/.test(raw.trim())
          ? parseInt(raw.trim(), 10)
          : /^-?\d+\.\d+$/.test(raw.trim())
            ? parseFloat(raw.trim())
            : raw;
        if (ins.result) storeVar(ins.result, parsed, callStack, globals);
        return {};
      }
      case 'ALLOC_ARR': {
        const len = Math.max(0, Number(ins.arg1 ?? 0));
        if (ins.result) storeVar(ins.result, new Array(len).fill(0), callStack, globals);
        return {};
      }
      case 'LOAD_IDX': {
        const arr = val(ins.arg1);
        const idx = Number(val(ins.arg2));
        if (!Array.isArray(arr)) return { error: `Runtime error: '${ins.arg1}' is not an array` };
        if (idx < 0 || idx >= arr.length) return { error: `Runtime error: Array index ${idx} out of bounds [0..${arr.length - 1}]` };
        if (ins.result) storeVar(ins.result, arr[idx], callStack, globals);
        return {};
      }
      case 'STORE_IDX': {
        const arr = ins.result ? val(ins.result) : undefined;
        const idx = Number(val(ins.arg1));
        const v = val(ins.arg2);
        if (!Array.isArray(arr)) return { error: `Runtime error: '${ins.result}' is not an array` };
        if (idx < 0 || idx >= arr.length) return { error: `Runtime error: Array index ${idx} out of bounds [0..${arr.length - 1}]` };
        arr[idx] = v;
        return {};
      }
      case 'ALLOC_STRUCT': {
        if (ins.result) storeVar(ins.result, {}, callStack, globals);
        return {};
      }
      case 'LOAD_FIELD': {
        const obj = val(ins.arg1) as Record<string, unknown>;
        const field = ins.arg2 ?? '';
        if (!obj || typeof obj !== 'object') return { error: `Runtime error: Cannot read field '${field}'` };
        if (ins.result) storeVar(ins.result, obj[field] ?? 0, callStack, globals);
        return {};
      }
      case 'STORE_FIELD': {
        const obj = (ins.result ? val(ins.result) : undefined) as Record<string, unknown>;
        const field = ins.arg1 ?? '';
        if (!obj || typeof obj !== 'object') return { error: `Runtime error: Cannot write field '${field}'` };
        obj[field] = val(ins.arg2);
        return {};
      }
      case 'PARAM':
        paramQueue.push(val(ins.arg1));
        return {};
      case 'CALL': {
        const fnName = ins.arg1 ?? '';
        const argCount = Number(ins.arg2 ?? 0);
        const fn = funcs.get(fnName);
        if (!fn) return { error: `Runtime error: Undefined function '${fnName}'` };
        const args = paramQueue.splice(Math.max(0, paramQueue.length - argCount), argCount);
        const paramObj: Record<string, unknown> = {};
        fn.params.forEach((pName, i) => {
          paramObj[pName] = args[i];
        });
        callStack.push({
          funcName: fnName,
          returnIp: ip + 1,
          params: paramObj,
          locals: {},
        });
        returnTargetStack.push(ins.result);
        return { nextIp: fn.startIp };
      }
      case 'RETURN': {
        const retVal = ins.arg1 ? val(ins.arg1) : undefined;
        const popped = callStack.pop();
        const targetVar = returnTargetStack.pop();
        if (!popped || popped.returnIp === -1 || callStack.length === 0) {
          return { halted: true };
        }
        if (targetVar && retVal !== undefined) {
          storeVar(targetVar, retVal, callStack, globals);
        }
        return { nextIp: popped.returnIp };
      }
      case 'FUNC_END': {
        const popped = callStack.pop();
        returnTargetStack.pop();
        if (!popped || popped.returnIp === -1 || callStack.length === 0) {
          return { halted: true };
        }
        return { nextIp: popped.returnIp };
      }
      default:
        return {};
    }
  }
}
