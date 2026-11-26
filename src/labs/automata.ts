export interface AutomatonEdge {
  from: number;
  to: number;
  symbol: string; // 'ε' or character / label
}

export interface AutomatonGraph {
  states: number[];
  startState: number;
  acceptStates: number[];
  alphabet: string[];
  edges: AutomatonEdge[];
  stateLabels?: Record<number, string>;
}

export interface RegexBuildResult {
  regex: string;
  expandedRegex: string;
  postfix: string;
  nfa: AutomatonGraph;
  dfa: AutomatonGraph;
  error?: string;
}

export interface SimStep {
  step: number;
  char: string;
  fromStates: number[];
  toStates: number[];
}

export interface SimResult {
  accepted: boolean;
  steps: SimStep[];
}

const EPSILON = 'ε';

/** Expand character classes like [a-z], [0-9], [ab] into (a|b|...) */
function expandCharClasses(regex: string): string {
  let out = '';
  let i = 0;
  while (i < regex.length) {
    if (regex[i] === '\\' && i + 1 < regex.length) {
      out += regex[i] + regex[i + 1];
      i += 2;
      continue;
    }
    if (regex[i] === '[') {
      const close = regex.indexOf(']', i + 1);
      if (close === -1) throw new Error('Unclosed character class [ ... ]');
      const inner = regex.slice(i + 1, close);
      const chars: string[] = [];
      let j = 0;
      while (j < inner.length) {
        if (j + 2 < inner.length && inner[j + 1] === '-') {
          const startCode = inner.charCodeAt(j);
          const endCode = inner.charCodeAt(j + 2);
          for (let c = startCode; c <= endCode; c++) {
            chars.push(String.fromCharCode(c));
          }
          j += 3;
        } else {
          chars.push(inner[j]);
          j++;
        }
      }
      if (chars.length === 0) throw new Error('Empty character class []');
      const escaped = chars.map((c) => ('()|*+?.\\'.includes(c) ? `\\${c}` : c));
      out += `(${escaped.join('|')})`;
      i = close + 1;
      continue;
    }
    out += regex[i];
    i++;
  }
  return out;
}

type TokenUnit = { kind: 'lit' | 'op'; val: string };

function tokenizeRegex(expr: string): TokenUnit[] {
  const raw: TokenUnit[] = [];
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (ch === '\\' && i + 1 < expr.length) {
      raw.push({ kind: 'lit', val: expr[++i] });
    } else if ('()|*+?'.includes(ch)) {
      raw.push({ kind: 'op', val: ch });
    } else {
      raw.push({ kind: 'lit', val: ch });
    }
  }

  // Insert explicit concatenation operator '·'
  const withConcat: TokenUnit[] = [];
  const isEndUnit = (t: TokenUnit) =>
    t.kind === 'lit' || (t.kind === 'op' && (t.val === ')' || t.val === '*' || t.val === '+' || t.val === '?'));
  const isStartUnit = (t: TokenUnit) =>
    t.kind === 'lit' || (t.kind === 'op' && t.val === '(');

  for (let i = 0; i < raw.length; i++) {
    withConcat.push(raw[i]);
    if (i + 1 < raw.length && isEndUnit(raw[i]) && isStartUnit(raw[i + 1])) {
      withConcat.push({ kind: 'op', val: '·' });
    }
  }
  return withConcat;
}

function toPostfix(units: TokenUnit[]): TokenUnit[] {
  const prec: Record<string, number> = { '|': 1, '·': 2, '?': 3, '*': 3, '+': 3 };
  const output: TokenUnit[] = [];
  const stack: TokenUnit[] = [];

  for (const u of units) {
    if (u.kind === 'lit') {
      output.push(u);
    } else if (u.val === '(') {
      stack.push(u);
    } else if (u.val === ')') {
      while (stack.length > 0 && stack[stack.length - 1].val !== '(') {
        output.push(stack.pop()!);
      }
      if (stack.length === 0) throw new Error('Mismatched parentheses in regex');
      stack.pop();
    } else {
      while (
        stack.length > 0 &&
        stack[stack.length - 1].val !== '(' &&
        (prec[stack[stack.length - 1].val] ?? 0) >= (prec[u.val] ?? 0)
      ) {
        output.push(stack.pop()!);
      }
      stack.push(u);
    }
  }

  while (stack.length > 0) {
    const top = stack.pop()!;
    if (top.val === '(') throw new Error('Mismatched parentheses in regex');
    output.push(top);
  }
  return output;
}

export function buildAutomataFromRegex(regex: string): RegexBuildResult {
  try {
    if (!regex.trim()) {
      return {
        regex,
        expandedRegex: '',
        postfix: '',
        nfa: { states: [0], startState: 0, acceptStates: [0], alphabet: [], edges: [] },
        dfa: { states: [0], startState: 0, acceptStates: [0], alphabet: [], edges: [] },
      };
    }
    const expandedRegex = expandCharClasses(regex.trim());
    const units = tokenizeRegex(expandedRegex);
    const postfixUnits = toPostfix(units);
    const postfix = postfixUnits.map((u) => u.val).join('');

    // Thompson's Construction
    let stateCounter = 0;
    const newState = () => stateCounter++;
    type Frag = { start: number; end: number; edges: AutomatonEdge[] };
    const fragStack: Frag[] = [];
    const alphabetSet = new Set<string>();

    for (const u of postfixUnits) {
      if (u.kind === 'lit') {
        alphabetSet.add(u.val);
        const s = newState();
        const e = newState();
        fragStack.push({ start: s, end: e, edges: [{ from: s, to: e, symbol: u.val }] });
      } else if (u.val === '·') {
        const b = fragStack.pop();
        const a = fragStack.pop();
        if (!a || !b) throw new Error('Invalid concatenation in regex');
        fragStack.push({
          start: a.start,
          end: b.end,
          edges: [...a.edges, { from: a.end, to: b.start, symbol: EPSILON }, ...b.edges],
        });
      } else if (u.val === '|') {
        const b = fragStack.pop();
        const a = fragStack.pop();
        if (!a || !b) throw new Error('Invalid alternation | in regex');
        const s = newState();
        const e = newState();
        fragStack.push({
          start: s,
          end: e,
          edges: [
            { from: s, to: a.start, symbol: EPSILON },
            { from: s, to: b.start, symbol: EPSILON },
            ...a.edges,
            ...b.edges,
            { from: a.end, to: e, symbol: EPSILON },
            { from: b.end, to: e, symbol: EPSILON },
          ],
        });
      } else if (u.val === '*') {
        const a = fragStack.pop();
        if (!a) throw new Error('Invalid Kleene star * in regex');
        const s = newState();
        const e = newState();
        fragStack.push({
          start: s,
          end: e,
          edges: [
            { from: s, to: a.start, symbol: EPSILON },
            { from: s, to: e, symbol: EPSILON },
            ...a.edges,
            { from: a.end, to: a.start, symbol: EPSILON },
            { from: a.end, to: e, symbol: EPSILON },
          ],
        });
      } else if (u.val === '+') {
        const a = fragStack.pop();
        if (!a) throw new Error('Invalid + quantifier in regex');
        const s = newState();
        const e = newState();
        fragStack.push({
          start: s,
          end: e,
          edges: [
            { from: s, to: a.start, symbol: EPSILON },
            ...a.edges,
            { from: a.end, to: a.start, symbol: EPSILON },
            { from: a.end, to: e, symbol: EPSILON },
          ],
        });
      } else if (u.val === '?') {
        const a = fragStack.pop();
        if (!a) throw new Error('Invalid ? quantifier in regex');
        const s = newState();
        const e = newState();
        fragStack.push({
          start: s,
          end: e,
          edges: [
            { from: s, to: a.start, symbol: EPSILON },
            { from: s, to: e, symbol: EPSILON },
            ...a.edges,
            { from: a.end, to: e, symbol: EPSILON },
          ],
        });
      }
    }

    if (fragStack.length !== 1) throw new Error('Malformed regular expression');
    const nfaFrag = fragStack[0];
    const nfaStates = Array.from({ length: stateCounter }, (_, idx) => idx);
    const alphabet = Array.from(alphabetSet).sort();

    const nfa: AutomatonGraph = {
      states: nfaStates,
      startState: nfaFrag.start,
      acceptStates: [nfaFrag.end],
      alphabet,
      edges: nfaFrag.edges,
    };

    // Subset Construction: NFA -> DFA
    const dfa = nfaToDfa(nfa);
    return { regex, expandedRegex, postfix, nfa, dfa };
  } catch (err) {
    return {
      regex,
      expandedRegex: '',
      postfix: '',
      nfa: { states: [], startState: 0, acceptStates: [], alphabet: [], edges: [] },
      dfa: { states: [], startState: 0, acceptStates: [], alphabet: [], edges: [] },
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

function epsilonClosure(nfa: AutomatonGraph, states: number[]): number[] {
  const stack = [...states];
  const visited = new Set<number>(states);
  while (stack.length > 0) {
    const s = stack.pop()!;
    for (const edge of nfa.edges) {
      if (edge.from === s && edge.symbol === EPSILON && !visited.has(edge.to)) {
        visited.add(edge.to);
        stack.push(edge.to);
      }
    }
  }
  return Array.from(visited).sort((a, b) => a - b);
}

function moveNfa(nfa: AutomatonGraph, states: number[], sym: string): number[] {
  const set = new Set<number>();
  for (const s of states) {
    for (const edge of nfa.edges) {
      if (edge.from === s && edge.symbol === sym) {
        set.add(edge.to);
      }
    }
  }
  return Array.from(set);
}

function nfaToDfa(nfa: AutomatonGraph): AutomatonGraph {
  const startSet = epsilonClosure(nfa, [nfa.startState]);
  const keyOf = (arr: number[]) => arr.join(',');
  const stateMap = new Map<string, number>();
  const stateLabels: Record<number, string> = {};
  const queue: number[][] = [];
  const edges: AutomatonEdge[] = [];
  const acceptStates: number[] = [];

  const addDfaState = (set: number[]): number => {
    const k = keyOf(set);
    if (stateMap.has(k)) return stateMap.get(k)!;
    const id = stateMap.size;
    stateMap.set(k, id);
    stateLabels[id] = `{${set.join(',')}}`;
    if (set.some((s) => nfa.acceptStates.includes(s))) {
      acceptStates.push(id);
    }
    queue.push(set);
    return id;
  };

  addDfaState(startSet);

  while (queue.length > 0) {
    const curSet = queue.shift()!;
    const fromId = stateMap.get(keyOf(curSet))!;
    for (const sym of nfa.alphabet) {
      const moved = moveNfa(nfa, curSet, sym);
      if (moved.length === 0) continue;
      const nextSet = epsilonClosure(nfa, moved);
      const toId = addDfaState(nextSet);
      edges.push({ from: fromId, to: toId, symbol: sym });
    }
  }

  return {
    states: Array.from({ length: stateMap.size }, (_, idx) => idx),
    startState: 0,
    acceptStates,
    alphabet: nfa.alphabet,
    edges,
    stateLabels,
  };
}

export function simulateDfa(dfa: AutomatonGraph, input: string): SimResult {
  if (dfa.states.length === 0) return { accepted: false, steps: [] };
  let cur = dfa.startState;
  const steps: SimStep[] = [];
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const edge = dfa.edges.find((e) => e.from === cur && e.symbol === ch);
    if (!edge) {
      steps.push({ step: i + 1, char: ch, fromStates: [cur], toStates: [] });
      return { accepted: false, steps };
    }
    steps.push({ step: i + 1, char: ch, fromStates: [cur], toStates: [edge.to] });
    cur = edge.to;
  }
  return { accepted: dfa.acceptStates.includes(cur), steps };
}

export function simulateNfa(nfa: AutomatonGraph, input: string): SimResult {
  if (nfa.states.length === 0) return { accepted: false, steps: [] };
  let cur = epsilonClosure(nfa, [nfa.startState]);
  const steps: SimStep[] = [];
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const next = epsilonClosure(nfa, moveNfa(nfa, cur, ch));
    steps.push({ step: i + 1, char: ch, fromStates: cur, toStates: next });
    cur = next;
    if (cur.length === 0) return { accepted: false, steps };
  }
  return { accepted: cur.some((s) => nfa.acceptStates.includes(s)), steps };
}

export const AUTOMATA_PRESETS = [
  { name: 'Identifier (Lab M3)', regex: '[a-c_][a-c0-2_]*', sample: 'ab_12' },
  { name: 'Unsigned Float / Int', regex: '[0-9]+(\\.[0-9]+)?', sample: '42.5' },
  { name: 'Binary ending in 101', regex: '(0|1)*101', sample: '01101' },
  { name: 'Classic (a|b)*abb', regex: '(a|b)*abb', sample: 'aabbabb' },
  { name: 'Relational Operators', regex: '<=?|>=?|==|!=', sample: '<=' },
];
