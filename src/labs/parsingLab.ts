export interface Production {
  index: number;
  lhs: string;
  rhs: string[]; // ['ε'] or non-empty symbol list
}

export interface LL1TraceRow {
  step: number;
  stack: string;
  input: string;
  action: string;
}

export interface LrItem {
  prodIndex: number;
  lhs: string;
  rhs: string[];
  dot: number;
}

export interface LrState {
  id: number;
  items: LrItem[];
  transitions: Record<string, number>;
}

export interface SlrTraceRow {
  step: number;
  stateStack: string;
  symbolStack: string;
  input: string;
  action: string;
}

export interface GrammarAnalysis {
  startSymbol: string;
  nonTerminals: string[];
  terminals: string[];
  productions: Production[];
  first: Record<string, string[]>;
  follow: Record<string, string[]>;
  ll1Table: Record<string, Record<string, string[]>>;
  ll1Conflicts: string[];
  isLL1: boolean;
  lrStates: LrState[];
  slrAction: Record<number, Record<string, string[]>>;
  slrGoto: Record<number, Record<string, number>>;
  slrConflicts: string[];
  isSLR1: boolean;
  error?: string;
}

const EPS = 'ε';

export function parseCfgText(text: string): {
  productions: Production[];
  startSymbol: string;
  nonTerminals: string[];
  terminals: string[];
} {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#') && !l.startsWith('//'));

  const productions: Production[] = [];
  const ntSet = new Set<string>();
  let startSymbol = '';

  for (const line of lines) {
    const arrowIdx = line.indexOf('->');
    if (arrowIdx === -1) throw new Error(`Invalid production (missing '->'): ${line}`);
    const lhs = line.slice(0, arrowIdx).trim();
    if (!lhs) throw new Error(`Missing LHS in: ${line}`);
    if (!startSymbol) startSymbol = lhs;
    ntSet.add(lhs);
    const rhsRaw = line.slice(arrowIdx + 2).trim();
    const alts = rhsRaw.split('|').map((a) => a.trim());
    for (const alt of alts) {
      const syms = alt.split(/\s+/).filter(Boolean);
      const normalized =
        syms.length === 0 || (syms.length === 1 && (syms[0] === 'eps' || syms[0] === 'ε' || syms[0] === 'epsilon'))
          ? [EPS]
          : syms;
      productions.push({ index: productions.length, lhs, rhs: normalized });
    }
  }

  if (!startSymbol) throw new Error('Grammar has no productions');

  const termSet = new Set<string>();
  for (const p of productions) {
    for (const s of p.rhs) {
      if (s !== EPS && !ntSet.has(s)) termSet.add(s);
    }
  }

  return {
    productions,
    startSymbol,
    nonTerminals: Array.from(ntSet),
    terminals: Array.from(termSet),
  };
}

export function analyzeGrammar(text: string): GrammarAnalysis {
  try {
    const { productions, startSymbol, nonTerminals, terminals } = parseCfgText(text);
    const ntSet = new Set(nonTerminals);

    // FIRST sets
    const firstMap = new Map<string, Set<string>>();
    nonTerminals.forEach((nt) => firstMap.set(nt, new Set()));
    terminals.forEach((t) => firstMap.set(t, new Set([t])));

    const firstOfSeq = (seq: string[]): Set<string> => {
      const res = new Set<string>();
      if (seq.length === 0 || (seq.length === 1 && seq[0] === EPS)) {
        res.add(EPS);
        return res;
      }
      let allEps = true;
      for (const sym of seq) {
        if (sym === EPS) continue;
        const f = firstMap.get(sym) ?? new Set([sym]);
        for (const x of f) {
          if (x !== EPS) res.add(x);
        }
        if (!f.has(EPS)) {
          allEps = false;
          break;
        }
      }
      if (allEps) res.add(EPS);
      return res;
    };

    let changed = true;
    while (changed) {
      changed = false;
      for (const p of productions) {
        const lhsFirst = firstMap.get(p.lhs)!;
        const rhsFirst = firstOfSeq(p.rhs);
        for (const x of rhsFirst) {
          if (!lhsFirst.has(x)) {
            lhsFirst.add(x);
            changed = true;
          }
        }
      }
    }

    // FOLLOW sets
    const followMap = new Map<string, Set<string>>();
    nonTerminals.forEach((nt) => followMap.set(nt, new Set()));
    followMap.get(startSymbol)!.add('$');

    changed = true;
    while (changed) {
      changed = false;
      for (const p of productions) {
        if (p.rhs[0] === EPS) continue;
        for (let i = 0; i < p.rhs.length; i++) {
          const B = p.rhs[i];
          if (!ntSet.has(B)) continue;
          const beta = p.rhs.slice(i + 1);
          const firstBeta = firstOfSeq(beta);
          const bFollow = followMap.get(B)!;
          for (const x of firstBeta) {
            if (x !== EPS && !bFollow.has(x)) {
              bFollow.add(x);
              changed = true;
            }
          }
          if (beta.length === 0 || firstBeta.has(EPS)) {
            for (const x of followMap.get(p.lhs)!) {
              if (!bFollow.has(x)) {
                bFollow.add(x);
                changed = true;
              }
            }
          }
        }
      }
    }

    // LL(1) Parsing Table
    const ll1Table: Record<string, Record<string, string[]>> = {};
    const ll1Conflicts: string[] = [];
    nonTerminals.forEach((nt) => (ll1Table[nt] = {}));

    const addLL1 = (nt: string, term: string, prodStr: string) => {
      if (!ll1Table[nt][term]) ll1Table[nt][term] = [];
      if (!ll1Table[nt][term].includes(prodStr)) {
        ll1Table[nt][term].push(prodStr);
        if (ll1Table[nt][term].length > 1) {
          ll1Conflicts.push(`LL(1) conflict at M[${nt}, ${term}]: ${ll1Table[nt][term].join(' vs ')}`);
        }
      }
    };

    for (const p of productions) {
      const prodStr = `${p.lhs} -> ${p.rhs.join(' ')}`;
      const f = firstOfSeq(p.rhs);
      for (const t of f) {
        if (t !== EPS) addLL1(p.lhs, t, prodStr);
      }
      if (f.has(EPS)) {
        for (const t of followMap.get(p.lhs)!) {
          addLL1(p.lhs, t, prodStr);
        }
      }
    }

    // LR(0) Automaton + SLR(1) Table
    const augStart = `${startSymbol}'`;
    const augProductions: Production[] = [
      { index: 0, lhs: augStart, rhs: [startSymbol] },
      ...productions.map((p, idx) => ({ ...p, index: idx + 1 })),
    ];

    const itemKey = (it: LrItem) => `${it.prodIndex}:${it.dot}`;
    const stateKey = (items: LrItem[]) =>
      items
        .map(itemKey)
        .sort()
        .join('|');

    const closure = (seed: LrItem[]): LrItem[] => {
      const res = [...seed];
      const seen = new Set(seed.map(itemKey));
      let idx = 0;
      while (idx < res.length) {
        const cur = res[idx++];
        const sym = cur.rhs[cur.dot];
        if (sym && ntSet.has(sym)) {
          for (const p of augProductions) {
            if (p.lhs === sym) {
              const effectiveRhs = p.rhs[0] === EPS ? [] : p.rhs;
              const nextIt: LrItem = { prodIndex: p.index, lhs: p.lhs, rhs: effectiveRhs, dot: 0 };
              const k = itemKey(nextIt);
              if (!seen.has(k)) {
                seen.add(k);
                res.push(nextIt);
              }
            }
          }
        }
      }
      return res;
    };

    const gotoItems = (items: LrItem[], sym: string): LrItem[] => {
      const moved = items
        .filter((it) => it.rhs[it.dot] === sym)
        .map((it) => ({ ...it, dot: it.dot + 1 }));
      return moved.length > 0 ? closure(moved) : [];
    };

    const allSymbols = [...nonTerminals, ...terminals];
    const lrStates: LrState[] = [];
    const lrMap = new Map<string, number>();

    const startItem: LrItem = { prodIndex: 0, lhs: augStart, rhs: [startSymbol], dot: 0 };
    const s0 = closure([startItem]);
    lrMap.set(stateKey(s0), 0);
    lrStates.push({ id: 0, items: s0, transitions: {} });

    for (let i = 0; i < lrStates.length; i++) {
      const state = lrStates[i];
      for (const sym of allSymbols) {
        const nextItems = gotoItems(state.items, sym);
        if (nextItems.length === 0) continue;
        const k = stateKey(nextItems);
        let nextId = lrMap.get(k);
        if (nextId === undefined) {
          nextId = lrStates.length;
          lrMap.set(k, nextId);
          lrStates.push({ id: nextId, items: nextItems, transitions: {} });
        }
        state.transitions[sym] = nextId;
      }
    }

    const slrAction: Record<number, Record<string, string[]>> = {};
    const slrGoto: Record<number, Record<string, number>> = {};
    const slrConflicts: string[] = [];

    const addSlrAction = (stateId: number, term: string, act: string) => {
      if (!slrAction[stateId]) slrAction[stateId] = {};
      if (!slrAction[stateId][term]) slrAction[stateId][term] = [];
      if (!slrAction[stateId][term].includes(act)) {
        slrAction[stateId][term].push(act);
        if (slrAction[stateId][term].length > 1) {
          slrConflicts.push(`SLR(1) conflict in State I${stateId} on '${term}': ${slrAction[stateId][term].join(' vs ')}`);
        }
      }
    };

    for (const st of lrStates) {
      slrAction[st.id] = {};
      slrGoto[st.id] = {};
      for (const [sym, target] of Object.entries(st.transitions)) {
        if (ntSet.has(sym)) slrGoto[st.id][sym] = target;
        else addSlrAction(st.id, sym, `s${target}`);
      }
      for (const it of st.items) {
        if (it.dot >= it.rhs.length) {
          if (it.prodIndex === 0) {
            addSlrAction(st.id, '$', 'acc');
          } else {
            const flw = followMap.get(it.lhs) ?? new Set<string>();
            for (const term of flw) {
              addSlrAction(st.id, term, `r${it.prodIndex}`);
            }
          }
        }
      }
    }

    const firstObj: Record<string, string[]> = {};
    const followObj: Record<string, string[]> = {};
    nonTerminals.forEach((nt) => {
      firstObj[nt] = Array.from(firstMap.get(nt)!);
      followObj[nt] = Array.from(followMap.get(nt)!);
    });

    return {
      startSymbol,
      nonTerminals,
      terminals,
      productions,
      first: firstObj,
      follow: followObj,
      ll1Table,
      ll1Conflicts,
      isLL1: ll1Conflicts.length === 0,
      lrStates,
      slrAction,
      slrGoto,
      slrConflicts,
      isSLR1: slrConflicts.length === 0,
    };
  } catch (err) {
    return {
      startSymbol: '',
      nonTerminals: [],
      terminals: [],
      productions: [],
      first: {},
      follow: {},
      ll1Table: {},
      ll1Conflicts: [],
      isLL1: false,
      lrStates: [],
      slrAction: {},
      slrGoto: {},
      slrConflicts: [],
      isSLR1: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export function traceLL1(analysis: GrammarAnalysis, inputStr: string): { accepted: boolean; rows: LL1TraceRow[] } {
  const rows: LL1TraceRow[] = [];
  if (analysis.error || !analysis.startSymbol) return { accepted: false, rows };

  const tokens = [...inputStr.trim().split(/\s+/).filter(Boolean), '$'];
  const stack = ['$', analysis.startSymbol];
  const ntSet = new Set(analysis.nonTerminals);
  let ip = 0;

  for (let step = 1; step <= 120; step++) {
    const top = stack[stack.length - 1];
    const cur = tokens[ip] ?? '$';
    const stackStr = stack.join(' ');
    const remStr = tokens.slice(ip).join(' ');

    if (top === '$' && cur === '$') {
      rows.push({ step, stack: stackStr, input: remStr, action: 'ACCEPT' });
      return { accepted: true, rows };
    }
    if (top === cur) {
      stack.pop();
      ip++;
      rows.push({ step, stack: stackStr, input: remStr, action: `Match '${cur}'` });
    } else if (ntSet.has(top)) {
      const entries = analysis.ll1Table[top]?.[cur];
      if (!entries || entries.length === 0) {
        rows.push({ step, stack: stackStr, input: remStr, action: `ERROR: No entry for M[${top}, ${cur}]` });
        return { accepted: false, rows };
      }
      const chosen = entries[0];
      const rhsPart = chosen.split('->')[1].trim().split(/\s+/);
      stack.pop();
      if (!(rhsPart.length === 1 && rhsPart[0] === EPS)) {
        for (let k = rhsPart.length - 1; k >= 0; k--) {
          stack.push(rhsPart[k]);
        }
      }
      rows.push({ step, stack: stackStr, input: remStr, action: `Output ${chosen}` });
    } else {
      rows.push({ step, stack: stackStr, input: remStr, action: `ERROR: Expected '${top}', found '${cur}'` });
      return { accepted: false, rows };
    }
  }
  return { accepted: false, rows };
}

export function traceSLR1(analysis: GrammarAnalysis, inputStr: string): { accepted: boolean; rows: SlrTraceRow[] } {
  const rows: SlrTraceRow[] = [];
  if (analysis.error || analysis.lrStates.length === 0) return { accepted: false, rows };

  const tokens = [...inputStr.trim().split(/\s+/).filter(Boolean), '$'];
  const stateStack: number[] = [0];
  const symStack: string[] = ['$'];
  let ip = 0;

  for (let step = 1; step <= 150; step++) {
    const s = stateStack[stateStack.length - 1];
    const a = tokens[ip] ?? '$';
    const acts = analysis.slrAction[s]?.[a];
    const stateStr = stateStack.join(' ');
    const symStr = symStack.join(' ');
    const remStr = tokens.slice(ip).join(' ');

    if (!acts || acts.length === 0) {
      rows.push({ step, stateStack: stateStr, symbolStack: symStr, input: remStr, action: `ERROR: Unexpected '${a}' in state ${s}` });
      return { accepted: false, rows };
    }
    const act = acts[0];
    if (act === 'acc') {
      rows.push({ step, stateStack: stateStr, symbolStack: symStr, input: remStr, action: 'ACCEPT' });
      return { accepted: true, rows };
    }
    if (act.startsWith('s')) {
      const nextState = parseInt(act.slice(1), 10);
      rows.push({ step, stateStack: stateStr, symbolStack: symStr, input: remStr, action: `Shift '${a}' -> State ${nextState}` });
      symStack.push(a);
      stateStack.push(nextState);
      ip++;
    } else if (act.startsWith('r')) {
      const prodIdx = parseInt(act.slice(1), 10);
      const prod = analysis.productions[prodIdx - 1];
      if (!prod) return { accepted: false, rows };
      const popLen = prod.rhs[0] === EPS ? 0 : prod.rhs.length;
      for (let k = 0; k < popLen; k++) {
        symStack.pop();
        stateStack.pop();
      }
      const topState = stateStack[stateStack.length - 1];
      const gotoState = analysis.slrGoto[topState]?.[prod.lhs];
      if (gotoState === undefined) {
        rows.push({ step, stateStack: stateStr, symbolStack: symStr, input: remStr, action: `ERROR: Missing GOTO(${topState}, ${prod.lhs})` });
        return { accepted: false, rows };
      }
      rows.push({
        step,
        stateStack: stateStr,
        symbolStack: symStr,
        input: remStr,
        action: `Reduce by ${prod.lhs} -> ${prod.rhs.join(' ')} (GOTO ${gotoState})`,
      });
      symStack.push(prod.lhs);
      stateStack.push(gotoState);
    }
  }
  return { accepted: false, rows };
}

export const GRAMMAR_PRESETS = [
  {
    name: 'LL(1) Arithmetic Expression',
    grammar: `E -> T E'
E' -> + T E' | ε
T -> F T'
T' -> * F T' | ε
F -> ( E ) | id`,
    sample: 'id + id * id',
  },
  {
    name: 'SLR(1) Classic Expression',
    grammar: `E -> E + T | T
T -> T * F | F
F -> ( E ) | id`,
    sample: 'id + id * id',
  },
  {
    name: 'If-Else Statement (Ambiguity Demo)',
    grammar: `S -> if E then S else S | if E then S | a
E -> b`,
    sample: 'if b then if b then a else a',
  },
];
