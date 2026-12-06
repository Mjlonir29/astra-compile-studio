import React, { useState } from 'react';
import { CompilationResult } from '../../compiler/types';

interface Props {
  result: CompilationResult;
}

export const IrOptimizerView: React.FC<Props> = ({ result }) => {
  const [subTab, setSubTab] = useState<'tac' | 'quads' | 'cfg'>('tac');

  const blocks = result.optimizer.basicBlocks;
  const edges = result.optimizer.cfgEdges;

  // Compute grid layout for Basic Blocks in CFG SVG
  const cols = Math.max(1, Math.min(3, Math.ceil(Math.sqrt(blocks.length || 1))));
  const boxW = 220;
  const boxH = 110;
  const gapX = 48;
  const gapY = 54;

  const blockPos = new Map<string, { x: number; y: number }>();
  blocks.forEach((b, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    blockPos.set(b.id, {
      x: 24 + col * (boxW + gapX),
      y: 24 + row * (boxH + gapY),
    });
  });

  const svgW = Math.max(480, cols * (boxW + gapX) + 20);
  const svgH = Math.max(260, Math.ceil((blocks.length || 1) / cols) * (boxH + gapY) + 20);

  return (
    <div>
      <div className="card">
        <div className="card-title">
          <span>Intermediate Code &amp; Multi-Pass Optimization</span>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <span className="badge badge-indigo">
              {result.icg.instructions.length} → {result.optimizer.optimizedInstructions.length} TAC
            </span>
            <span className="badge badge-emerald">
              -{result.optimizer.reductionPercent}% Reduced
            </span>
            <span className="badge badge-amber">{result.optimizer.logs.length} Opts</span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
          <button
            className={`btn btn-sm ${subTab === 'tac' ? 'btn-primary' : ''}`}
            onClick={() => setSubTab('tac')}
          >
            TAC & Optimizer Diff
          </button>
          <button
            className={`btn btn-sm ${subTab === 'quads' ? 'btn-primary' : ''}`}
            onClick={() => setSubTab('quads')}
          >
            Quadruples & Triples
          </button>
          <button
            className={`btn btn-sm ${subTab === 'cfg' ? 'btn-primary' : ''}`}
            onClick={() => setSubTab('cfg')}
          >
            Control-Flow Graph ({blocks.length} Blocks)
          </button>
        </div>

        {subTab === 'tac' && (
          <>
            <div className="grid-2">
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>
                  UNOPTIMIZED TAC ({result.icg.instructions.length} instructions)
                </div>
                <pre className="code-block" style={{ maxHeight: 240 }}>
                  {result.icg.instructions.map((ins, i) => `${String(i).padStart(2, '0')}: ${ins.text}`).join('\n') || '(empty)'}
                </pre>
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--accent-emerald)', marginBottom: 6 }}>
                  OPTIMIZED TAC ({result.optimizer.optimizedInstructions.length} instructions)
                </div>
                <pre className="code-block" style={{ maxHeight: 240, borderColor: 'rgba(52, 211, 153, 0.35)' }}>
                  {result.optimizer.optimizedInstructions
                    .map((ins, i) => `${String(i).padStart(2, '0')}: ${ins.text}`)
                    .join('\n') || '(empty)'}
                </pre>
              </div>
            </div>

            <div style={{ marginTop: 12 }}>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>
                OPTIMIZATION TRANSFORMATION LOG
              </div>
              {result.optimizer.logs.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                  No redundant expressions/dead code detected in this program. Try <code>optimizer_showcase.mc</code>!
                </div>
              ) : (
                <div style={{ maxHeight: 190, overflow: 'auto', border: '1px solid var(--border-subtle)', borderRadius: 8 }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Pass</th>
                        <th>Before</th>
                        <th>After</th>
                        <th>Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.optimizer.logs.map((log, i) => (
                        <tr key={i}>
                          <td>
                            <span className="badge badge-violet">{log.pass}</span>
                          </td>
                          <td style={{ color: 'var(--accent-rose)' }}>{log.before}</td>
                          <td style={{ color: 'var(--accent-emerald)' }}>{log.after}</td>
                          <td style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-sans)' }}>
                            {log.description}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {subTab === 'quads' && (
          <div className="grid-2">
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>
                QUADRUPLES (Optimized IR)
              </div>
              <div style={{ maxHeight: 340, overflow: 'auto', border: '1px solid var(--border-subtle)', borderRadius: 8 }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Op</th>
                      <th>Arg1</th>
                      <th>Arg2</th>
                      <th>Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.optimizer.optimizedQuadruples.map((q) => (
                      <tr key={q.index}>
                        <td style={{ color: 'var(--text-muted)' }}>{q.index}</td>
                        <td style={{ color: 'var(--accent-cyan)' }}>{q.op}</td>
                        <td>{q.arg1}</td>
                        <td>{q.arg2}</td>
                        <td style={{ color: 'var(--accent-emerald)' }}>{q.result}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>
                TRIPLES (Unoptimized Indexed IR)
              </div>
              <div style={{ maxHeight: 340, overflow: 'auto', border: '1px solid var(--border-subtle)', borderRadius: 8 }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Op</th>
                      <th>Arg1</th>
                      <th>Arg2</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.icg.triples.map((tr) => (
                      <tr key={tr.index}>
                        <td style={{ color: 'var(--text-muted)' }}>({tr.index})</td>
                        <td style={{ color: 'var(--accent-violet)' }}>{tr.op}</td>
                        <td>{tr.arg1}</td>
                        <td>{tr.arg2}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {subTab === 'cfg' && (
          <div className="svg-canvas-box" style={{ height: 420 }}>
            <svg width={svgW} height={svgH} viewBox={`0 0 ${svgW} ${svgH}`}>
              <defs>
                <marker id="cfgArrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                  <path d="M0,0 L8,4 L0,8 Z" fill="#22c55e" />
                </marker>
                <marker id="cfgBranchArrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                  <path d="M0,0 L8,4 L0,8 Z" fill="#ef4444" />
                </marker>
              </defs>

              {edges.map((e, i) => {
                const from = blockPos.get(e.from);
                const to = blockPos.get(e.to);
                if (!from || !to) return null;
                const x1 = from.x + boxW / 2;
                const y1 = from.y + boxH;
                const x2 = to.x + boxW / 2;
                const y2 = to.y;
                const isBackEdge = to.y <= from.y;
                const pathD = isBackEdge
                  ? `M ${from.x + boxW} ${from.y + boxH / 2} C ${from.x + boxW + 46} ${from.y + boxH / 2}, ${to.x + boxW + 46} ${to.y + boxH / 2}, ${to.x + boxW} ${to.y + boxH / 2}`
                  : `M ${x1} ${y1} C ${x1} ${(y1 + y2) / 2}, ${x2} ${(y1 + y2) / 2}, ${x2} ${y2}`;

                return (
                  <path
                    key={i}
                    d={pathD}
                    fill="none"
                    stroke={e.kind === 'branch-false' ? '#ef4444' : e.kind === 'jump' ? '#f59e0b' : '#22c55e'}
                    strokeWidth={1.6}
                    strokeDasharray={e.kind === 'branch-false' ? '5 3' : undefined}
                    markerEnd={e.kind === 'branch-false' ? 'url(#cfgBranchArrow)' : 'url(#cfgArrow)'}
                  />
                );
              })}

              {blocks.map((blk) => {
                const pos = blockPos.get(blk.id)!;
                return (
                  <g key={blk.id} transform={`translate(${pos.x}, ${pos.y})`}>
                    <rect
                      width={boxW}
                      height={boxH}
                      rx={8}
                      fill="var(--bg-elevated)"
                      stroke="var(--accent-cyan)"
                      strokeOpacity={0.5}
                      strokeWidth={1.3}
                    />
                    <rect width={boxW} height={24} rx={8} fill="rgba(34, 211, 238, 0.14)" />
                    <text
                      x={10}
                      y={16}
                      fill="var(--accent-cyan)"
                      fontSize={11}
                      fontWeight={700}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {blk.id}: {blk.label.slice(0, 20)}
                    </text>
                    {blk.instructions.slice(0, 3).map((ins, idx) => (
                      <text
                        key={idx}
                        x={10}
                        y={42 + idx * 16}
                        fill="var(--text-primary)"
                        fontSize={10.5}
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {ins.text.length > 27 ? `${ins.text.slice(0, 26)}…` : ins.text}
                      </text>
                    ))}
                    {blk.instructions.length > 3 && (
                      <text x={10} y={92} fill="#64748b" fontSize={10} fontFamily="JetBrains Mono, monospace">
                        +{blk.instructions.length - 3} more…
                      </text>
                    )}
                    <text x={10} y={103} fill="#34d399" fontSize={9.5} fontFamily="JetBrains Mono, monospace">
                      IN:{blk.liveIn.slice(0, 3).join(',') || '∅'} | OUT:{blk.liveOut.slice(0, 3).join(',') || '∅'}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </div>
    </div>
  );
};
