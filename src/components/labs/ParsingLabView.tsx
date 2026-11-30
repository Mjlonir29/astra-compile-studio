import React, { useMemo, useState } from 'react';
import {
  analyzeGrammar,
  GRAMMAR_PRESETS,
  traceLL1,
  traceSLR1,
} from '../../labs/parsingLab';

export const ParsingLabView: React.FC = () => {
  const [grammarText, setGrammarText] = useState(GRAMMAR_PRESETS[0].grammar);
  const [inputStr, setInputStr] = useState(GRAMMAR_PRESETS[0].sample);
  const [activeSub, setActiveSub] = useState<'ll1' | 'slr1'>('ll1');

  const analysis = useMemo(() => analyzeGrammar(grammarText), [grammarText]);
  const ll1Trace = useMemo(() => traceLL1(analysis, inputStr), [analysis, inputStr]);
  const slrTrace = useMemo(() => traceSLR1(analysis, inputStr), [analysis, inputStr]);

  const ll1Terminals = [...analysis.terminals, '$'];

  return (
    <div className="lab-workbench">
      <div className="card">
        <div className="card-title">
          <span>Syntax Analysis Lab — LL(1) Predictive & LR(0)/SLR(1) Bottom-Up Parser (Module III & Lab M5)</span>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {GRAMMAR_PRESETS.map((p) => (
              <button
                key={p.name}
                className="btn btn-sm"
                onClick={() => {
                  setGrammarText(p.grammar);
                  setInputStr(p.sample);
                  setActiveSub(p.name.includes('SLR') ? 'slr1' : 'll1');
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
              CONTEXT-FREE GRAMMAR (Space-separated symbols, use ε or eps for epsilon)
            </label>
            <textarea
              className="text-input"
              rows={6}
              value={grammarText}
              onChange={(e) => setGrammarText(e.target.value)}
              style={{ width: '100%', fontFamily: 'var(--font-mono)', resize: 'vertical' }}
            />
          </div>
          <div>
            <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>
              SPACE-SEPARATED TOKEN INPUT TO PARSE
            </label>
            <input
              className="text-input"
              value={inputStr}
              onChange={(e) => setInputStr(e.target.value)}
              style={{ width: '100%', fontFamily: 'var(--font-mono)', marginBottom: 10 }}
            />
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span className={`badge ${analysis.isLL1 ? 'badge-emerald' : 'badge-amber'}`}>
                LL(1): {analysis.isLL1 ? 'Conflict-Free' : `${analysis.ll1Conflicts.length} Conflict(s)`}
              </span>
              <span className={`badge ${analysis.isSLR1 ? 'badge-emerald' : 'badge-amber'}`}>
                SLR(1): {analysis.isSLR1 ? 'Conflict-Free' : `${analysis.slrConflicts.length} Conflict(s)`}
              </span>
              <span className="badge badge-indigo">{analysis.lrStates.length} LR(0) States</span>
            </div>

            {analysis.error && (
              <div className="diag-item error" style={{ marginTop: 8 }}>
                {analysis.error}
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button
                className={`btn btn-sm ${activeSub === 'll1' ? 'btn-primary' : ''}`}
                onClick={() => setActiveSub('ll1')}
              >
                LL(1) Predictive Parser
              </button>
              <button
                className={`btn btn-sm ${activeSub === 'slr1' ? 'btn-primary' : ''}`}
                onClick={() => setActiveSub('slr1')}
              >
                LR(0) / SLR(1) Bottom-Up Parser
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* FIRST & FOLLOW Sets */}
      <div className="card">
        <div className="card-title">FIRST & FOLLOW Sets</div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Non-Terminal</th>
              <th>FIRST(X)</th>
              <th>FOLLOW(X)</th>
            </tr>
          </thead>
          <tbody>
            {analysis.nonTerminals.map((nt) => (
              <tr key={nt}>
                <td style={{ color: 'var(--accent-cyan)', fontWeight: 700 }}>{nt}</td>
                <td style={{ color: 'var(--accent-emerald)' }}>{`{ ${analysis.first[nt]?.join(', ') ?? ''} }`}</td>
                <td style={{ color: 'var(--accent-amber)' }}>{`{ ${analysis.follow[nt]?.join(', ') ?? ''} }`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {activeSub === 'll1' ? (
        <div className="grid-2">
          <div className="card">
            <div className="card-title">
              <span>LL(1) Predictive Parsing Table</span>
              {!analysis.isLL1 && <span className="badge badge-rose">Not LL(1)</span>}
            </div>
            <div style={{ overflow: 'auto', border: '1px solid var(--border-subtle)', borderRadius: 8 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>NT \ Terminal</th>
                    {ll1Terminals.map((t) => (
                      <th key={t}>{t}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {analysis.nonTerminals.map((nt) => (
                    <tr key={nt}>
                      <td style={{ color: 'var(--accent-cyan)', fontWeight: 700 }}>{nt}</td>
                      {ll1Terminals.map((t) => {
                        const cell = analysis.ll1Table[nt]?.[t] ?? [];
                        return (
                          <td
                            key={t}
                            style={{
                              color: cell.length > 1 ? 'var(--accent-rose)' : cell.length === 1 ? 'var(--accent-emerald)' : 'var(--text-muted)',
                            }}
                          >
                            {cell.length ? cell.join(' | ') : '—'}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <div className="card-title">
              <span>LL(1) Stack Trace</span>
              <span className={`badge ${ll1Trace.accepted ? 'badge-emerald' : 'badge-rose'}`}>
                {ll1Trace.accepted ? 'ACCEPTED' : 'REJECTED / CONFLICT'}
              </span>
            </div>
            <div style={{ maxHeight: 300, overflow: 'auto', border: '1px solid var(--border-subtle)', borderRadius: 8 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Step</th>
                    <th>Stack</th>
                    <th>Remaining Input</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {ll1Trace.rows.map((r) => (
                    <tr key={r.step}>
                      <td>{r.step}</td>
                      <td style={{ color: 'var(--accent-indigo)' }}>{r.stack}</td>
                      <td>{r.input}</td>
                      <td style={{ color: r.action.startsWith('ERROR') ? 'var(--accent-rose)' : 'var(--accent-emerald)' }}>
                        {r.action}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="grid-2">
            <div className="card">
              <div className="card-title">
                <span>SLR(1) ACTION / GOTO Table</span>
                {!analysis.isSLR1 && <span className="badge badge-rose">Shift/Reduce Conflict</span>}
              </div>
              <div style={{ maxHeight: 320, overflow: 'auto', border: '1px solid var(--border-subtle)', borderRadius: 8 }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>State</th>
                      {ll1Terminals.map((t) => (
                        <th key={t}>{t}</th>
                      ))}
                      {analysis.nonTerminals.map((nt) => (
                        <th key={nt} style={{ color: 'var(--accent-indigo)' }}>
                          {nt}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {analysis.lrStates.map((st) => (
                      <tr key={st.id}>
                        <td style={{ fontWeight: 700, color: 'var(--accent-cyan)' }}>I{st.id}</td>
                        {ll1Terminals.map((t) => {
                          const acts = analysis.slrAction[st.id]?.[t] ?? [];
                          return (
                            <td
                              key={t}
                              style={{
                                color: acts.length > 1 ? 'var(--accent-rose)' : acts[0] === 'acc' ? 'var(--accent-emerald)' : 'var(--text-primary)',
                              }}
                            >
                              {acts.length ? acts.join('/') : '—'}
                            </td>
                          );
                        })}
                        {analysis.nonTerminals.map((nt) => (
                          <td key={nt} style={{ color: 'var(--accent-amber)' }}>
                            {analysis.slrGoto[st.id]?.[nt] ?? '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <div className="card-title">
                <span>SLR(1) Shift-Reduce Stack Trace</span>
                <span className={`badge ${slrTrace.accepted ? 'badge-emerald' : 'badge-rose'}`}>
                  {slrTrace.accepted ? 'ACCEPTED' : 'REJECTED'}
                </span>
              </div>
              <div style={{ maxHeight: 320, overflow: 'auto', border: '1px solid var(--border-subtle)', borderRadius: 8 }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Step</th>
                      <th>States</th>
                      <th>Symbols</th>
                      <th>Input</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {slrTrace.rows.map((r) => (
                      <tr key={r.step}>
                        <td>{r.step}</td>
                        <td style={{ color: 'var(--accent-cyan)' }}>{r.stateStack}</td>
                        <td style={{ color: 'var(--accent-indigo)' }}>{r.symbolStack}</td>
                        <td>{r.input}</td>
                        <td style={{ color: r.action.startsWith('ERROR') ? 'var(--accent-rose)' : 'var(--accent-emerald)' }}>
                          {r.action}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-title">LR(0) Canonical Collection of Item Sets</div>
            <div className="grid-3">
              {analysis.lrStates.map((st) => (
                <div
                  key={st.id}
                  style={{
                    background: 'var(--bg-code)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 8,
                    padding: 10,
                    fontFamily: 'var(--font-mono)',
                    fontSize: 11,
                  }}
                >
                  <div style={{ color: 'var(--accent-cyan)', fontWeight: 700, marginBottom: 4 }}>State I{st.id}</div>
                  {st.items.map((it, idx) => {
                    const before = it.rhs.slice(0, it.dot).join(' ');
                    const after = it.rhs.slice(it.dot).join(' ');
                    return (
                      <div key={idx} style={{ color: 'var(--text-secondary)' }}>
                        {it.lhs} → {before} <span style={{ color: 'var(--accent-amber)' }}>•</span> {after}
                      </div>
                    );
                  })}
                  {Object.keys(st.transitions).length > 0 && (
                    <div style={{ marginTop: 6, color: 'var(--accent-emerald)', fontSize: 10.5 }}>
                      GOTO: {Object.entries(st.transitions).map(([sym, tid]) => `${sym}→I${tid}`).join(', ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
