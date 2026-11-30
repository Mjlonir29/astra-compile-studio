import React, { useMemo, useState } from 'react';
import {
  AUTOMATA_PRESETS,
  AutomatonGraph,
  buildAutomataFromRegex,
  simulateDfa,
  simulateNfa,
} from '../../labs/automata';

function AutomatonSvg({
  graph,
  title,
  highlightedStates,
}: {
  graph: AutomatonGraph;
  title: string;
  highlightedStates: number[];
}) {
  // Layered / circular placement for clear readability
  const count = graph.states.length;
  const cols = Math.max(1, Math.min(6, Math.ceil(Math.sqrt(count) * 1.4)));
  const xGap = 118;
  const yGap = 104;

  const pos = new Map<number, { x: number; y: number }>();
  graph.states.forEach((s, idx) => {
    const c = idx % cols;
    const r = Math.floor(idx / cols);
    pos.set(s, {
      x: 72 + c * xGap,
      y: 66 + r * yGap,
    });
  });

  const width = Math.max(460, cols * xGap + 70);
  const height = Math.max(200, Math.ceil(Math.max(1, count) / cols) * yGap + 60);

  // Group parallel edges between same (from, to)
  const grouped = new Map<string, { from: number; to: number; symbols: string[] }>();
  for (const e of graph.edges) {
    const k = `${e.from}->${e.to}`;
    if (!grouped.has(k)) grouped.set(k, { from: e.from, to: e.to, symbols: [] });
    if (!grouped.get(k)!.symbols.includes(e.symbol)) {
      grouped.get(k)!.symbols.push(e.symbol);
    }
  }

  return (
    <div className="card">
      <div className="card-title">
        <span>{title}</span>
        <div style={{ display: 'flex', gap: 6 }}>
          <span className="badge badge-cyan">{graph.states.length} States</span>
          <span className="badge badge-emerald">{graph.edges.length} Transitions</span>
        </div>
      </div>
      <div className="svg-canvas-box" style={{ height: 300 }}>
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
          <defs>
            <marker id={`arrow-${title.replace(/\s+/g, '')}`} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#38bdf8" />
            </marker>
          </defs>

          {/* Start arrow */}
          {pos.has(graph.startState) && (
            <line
              x1={pos.get(graph.startState)!.x - 46}
              y1={pos.get(graph.startState)!.y}
              x2={pos.get(graph.startState)!.x - 22}
              y2={pos.get(graph.startState)!.y}
              stroke="#34d399"
              strokeWidth={2}
              markerEnd={`url(#arrow-${title.replace(/\s+/g, '')})`}
            />
          )}

          {/* Edges */}
          {Array.from(grouped.values()).map((g, i) => {
            const p1 = pos.get(g.from);
            const p2 = pos.get(g.to);
            if (!p1 || !p2) return null;
            const label = g.symbols.length > 4 ? `${g.symbols.slice(0, 3).join(',')}…` : g.symbols.join(',');

            if (g.from === g.to) {
              return (
                <g key={i}>
                  <path
                    d={`M ${p1.x - 8} ${p1.y - 18} C ${p1.x - 24} ${p1.y - 54}, ${p1.x + 24} ${p1.y - 54}, ${p1.x + 8} ${p1.y - 18}`}
                    fill="none"
                    stroke="rgba(129, 140, 248, 0.7)"
                    strokeWidth={1.5}
                    markerEnd={`url(#arrow-${title.replace(/\s+/g, '')})`}
                  />
                  <text
                    x={p1.x}
                    y={p1.y - 46}
                    textAnchor="middle"
                    fill="#fbbf24"
                    fontSize={10}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {label}
                  </text>
                </g>
              );
            }

            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            const dist = Math.hypot(dx, dy) || 1;
            const ux = dx / dist;
            const uy = dy / dist;
            const sx = p1.x + ux * 20;
            const sy = p1.y + uy * 20;
            const ex = p2.x - ux * 22;
            const ey = p2.y - uy * 22;
            const curve = grouped.has(`${g.to}->${g.from}`) ? 24 : 12;
            const cx = (sx + ex) / 2 - uy * curve;
            const cy = (sy + ey) / 2 + ux * curve;

            return (
              <g key={i}>
                <path
                  d={`M ${sx} ${sy} Q ${cx} ${cy} ${ex} ${ey}`}
                  fill="none"
                  stroke={g.symbols.includes('ε') ? 'rgba(192, 132, 252, 0.65)' : 'rgba(56, 189, 248, 0.55)'}
                  strokeWidth={1.5}
                  strokeDasharray={g.symbols.includes('ε') ? '4 3' : undefined}
                  markerEnd={`url(#arrow-${title.replace(/\s+/g, '')})`}
                />
                <text
                  x={cx}
                  y={cy - 4}
                  textAnchor="middle"
                  fill={g.symbols.includes('ε') ? '#c084fc' : '#fbbf24'}
                  fontSize={10}
                  fontWeight={600}
                  fontFamily="JetBrains Mono, monospace"
                >
                  {label}
                </text>
              </g>
            );
          })}

          {/* States */}
          {graph.states.map((s) => {
            const p = pos.get(s)!;
            const isAccept = graph.acceptStates.includes(s);
            const isActive = highlightedStates.includes(s);
            return (
              <g key={s} transform={`translate(${p.x}, ${p.y})`}>
                <circle
                  r={19}
                  fill={isActive ? 'rgba(16, 185, 129, 0.22)' : 'var(--bg-elevated)'}
                  stroke={isActive ? 'var(--accent-emerald)' : isAccept ? 'var(--accent-cyan)' : 'rgba(148, 163, 184, 0.5)'}
                  strokeWidth={isActive ? 2.5 : 1.6}
                />
                {isAccept && (
                  <circle r={14.5} fill="none" stroke="var(--accent-cyan)" strokeWidth={1.2} />
                )}
                <text
                  textAnchor="middle"
                  dy={4}
                  fill="var(--text-primary)"
                  fontSize={11}
                  fontWeight={700}
                  fontFamily="JetBrains Mono, monospace"
                >
                  q{s}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export const AutomataLabView: React.FC = () => {
  const [regex, setRegex] = useState(AUTOMATA_PRESETS[3].regex);
  const [testInput, setTestInput] = useState(AUTOMATA_PRESETS[3].sample);

  const built = useMemo(() => buildAutomataFromRegex(regex), [regex]);
  const dfaSim = useMemo(() => simulateDfa(built.dfa, testInput), [built.dfa, testInput]);
  const nfaSim = useMemo(() => simulateNfa(built.nfa, testInput), [built.nfa, testInput]);

  const lastDfaStates =
    dfaSim.steps.length > 0 ? dfaSim.steps[dfaSim.steps.length - 1].toStates : [built.dfa.startState];
  const lastNfaStates =
    nfaSim.steps.length > 0 ? nfaSim.steps[nfaSim.steps.length - 1].toStates : [built.nfa.startState];

  return (
    <div className="lab-workbench">
      <div className="card">
        <div className="card-title">
          <span>Regex → Thompson NFA → Subset DFA Generator & Simulator (Theory M2 & Lab M3/M4)</span>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {AUTOMATA_PRESETS.map((p) => (
              <button
                key={p.name}
                className="btn btn-sm"
                onClick={() => {
                  setRegex(p.regex);
                  setTestInput(p.sample);
                }}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>

        <div className="grid-2" style={{ marginTop: 8 }}>
          <div>
            <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>
              REGULAR EXPRESSION (Supports |, *, +, ?, (), [a-z], \.)
            </label>
            <input
              className="text-input"
              value={regex}
              onChange={(e) => setRegex(e.target.value)}
              style={{ width: '100%', fontFamily: 'var(--font-mono)' }}
            />
          </div>
          <div>
            <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>
              TEST STRING (LIVE NFA & DFA SIMULATION)
            </label>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                className="text-input"
                value={testInput}
                onChange={(e) => setTestInput(e.target.value)}
                style={{ flex: 1, fontFamily: 'var(--font-mono)' }}
              />
              <span className={`badge ${dfaSim.accepted ? 'badge-emerald' : 'badge-rose'}`}>
                DFA: {dfaSim.accepted ? 'ACCEPTED' : 'REJECTED'}
              </span>
              <span className={`badge ${nfaSim.accepted ? 'badge-emerald' : 'badge-rose'}`}>
                NFA: {nfaSim.accepted ? 'ACCEPTED' : 'REJECTED'}
              </span>
            </div>
          </div>
        </div>

        {built.error ? (
          <div className="diag-item error" style={{ marginTop: 10 }}>
            {built.error}
          </div>
        ) : (
          <div style={{ marginTop: 10, display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: 11.5, fontFamily: 'var(--font-mono)' }}>
            <span className="badge badge-indigo">Postfix: {built.postfix}</span>
            <span className="badge badge-cyan">Alphabet Σ: {`{${built.dfa.alphabet.join(', ')}}`}</span>
            <span className="badge badge-emerald">
              DFA Accepting: {built.dfa.acceptStates.map((s) => `q${s}`).join(', ') || 'none'}
            </span>
          </div>
        )}
      </div>

      <div className="grid-2">
        <AutomatonSvg graph={built.nfa} title="1. Thompson ε-NFA" highlightedStates={lastNfaStates} />
        <AutomatonSvg graph={built.dfa} title="2. Subset-Constructed DFA" highlightedStates={lastDfaStates} />
      </div>

      {/* DFA Transition Table + Simulation Trace */}
      <div className="grid-2">
        <div className="card">
          <div className="card-title">DFA Transition Table (Subset State Mapping)</div>
          <div style={{ maxHeight: 240, overflow: 'auto', border: '1px solid var(--border-subtle)', borderRadius: 8 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>DFA State</th>
                  <th>NFA Subset</th>
                  {built.dfa.alphabet.slice(0, 10).map((sym) => (
                    <th key={sym}>{sym}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {built.dfa.states.map((s) => (
                  <tr key={s}>
                    <td style={{ color: built.dfa.acceptStates.includes(s) ? 'var(--accent-emerald)' : 'var(--accent-cyan)' }}>
                      {s === built.dfa.startState ? '→ ' : ''}
                      {built.dfa.acceptStates.includes(s) ? `*q${s}` : `q${s}`}
                    </td>
                    <td style={{ color: 'var(--text-muted)' }}>{built.dfa.stateLabels?.[s] ?? `{${s}}`}</td>
                    {built.dfa.alphabet.slice(0, 10).map((sym) => {
                      const edge = built.dfa.edges.find((e) => e.from === s && e.symbol === sym);
                      return <td key={sym}>{edge ? `q${edge.to}` : '—'}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-title">Step-by-Step DFA Execution Trace</div>
          <div style={{ maxHeight: 240, overflow: 'auto', border: '1px solid var(--border-subtle)', borderRadius: 8 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Step</th>
                  <th>Input Char</th>
                  <th>From State</th>
                  <th>To State</th>
                </tr>
              </thead>
              <tbody>
                {dfaSim.steps.map((st) => (
                  <tr key={st.step}>
                    <td>{st.step}</td>
                    <td style={{ color: 'var(--accent-amber)', fontWeight: 700 }}>'{st.char}'</td>
                    <td>{st.fromStates.map((x) => `q${x}`).join(', ')}</td>
                    <td style={{ color: st.toStates.length ? 'var(--accent-emerald)' : 'var(--accent-rose)' }}>
                      {st.toStates.length ? st.toStates.map((x) => `q${x}`).join(', ') : 'DEAD (No Transition)'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
