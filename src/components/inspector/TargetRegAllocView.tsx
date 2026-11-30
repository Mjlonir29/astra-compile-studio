import React from 'react';
import { CompilationResult } from '../../compiler/types';

interface Props {
  result: CompilationResult;
}

const REG_COLORS: Record<string, string> = {
  R0: '#38bdf8',
  R1: '#818cf8',
  R2: '#34d399',
  R3: '#fbbf24',
  R4: '#c084fc',
  R5: '#fb7185',
  R6: '#2dd4bf',
  R7: '#f97316',
};

export const TargetRegAllocView: React.FC<Props> = ({ result }) => {
  const { liveness, interferenceNodes, interferenceEdges, registerMap, assemblyText } = result.codegen;
  const maxIdx = Math.max(1, ...liveness.map((l) => l.end));

  // Circular layout for Interference Graph
  const cx = 175;
  const cy = 140;
  const radius = 98;
  const nodePos = new Map<string, { x: number; y: number }>();
  interferenceNodes.slice(0, 14).forEach((name, i, arr) => {
    const angle = (2 * Math.PI * i) / Math.max(1, arr.length) - Math.PI / 2;
    nodePos.set(name, {
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle),
    });
  });

  return (
    <div>
      <div className="grid-2">
        {/* Liveness Intervals */}
        <div className="card">
          <div className="card-title">
            <span>Liveness & Register Allocation (Module V)</span>
            <span className="badge badge-cyan">{liveness.length} Vars</span>
          </div>
          <div style={{ maxHeight: 260, overflow: 'auto' }}>
            {liveness.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>No register intervals yet.</div>
            ) : (
              liveness.map((item) => {
                const leftPct = (item.start / maxIdx) * 100;
                const widthPct = Math.max(8, ((item.end - item.start + 1) / (maxIdx + 1)) * 100);
                const color = REG_COLORS[item.register] ?? '#fb7185';
                return (
                  <div
                    key={item.variable}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '72px 1fr 56px',
                      alignItems: 'center',
                      gap: 8,
                      marginBottom: 6,
                      fontSize: 11,
                      fontFamily: 'var(--font-mono)',
                    }}
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.variable}</span>
                    <div
                      style={{
                        height: 12,
                        background: 'rgba(148, 163, 184, 0.1)',
                        borderRadius: 99,
                        position: 'relative',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          position: 'absolute',
                          left: `${Math.min(90, leftPct)}%`,
                          width: `${Math.min(100 - Math.min(90, leftPct), widthPct)}%`,
                          height: '100%',
                          background: color,
                          borderRadius: 99,
                        }}
                      />
                    </div>
                    <span
                      className="badge"
                      style={{
                        background: `${color}22`,
                        color,
                        textAlign: 'center',
                      }}
                    >
                      {item.register}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Register Interference Graph SVG */}
        <div className="card">
          <div className="card-title">
            <span>Graph Coloring Interference Graph</span>
            <span className="badge badge-violet">{interferenceEdges.length} Edges</span>
          </div>
          <div className="svg-canvas-box" style={{ height: 270, display: 'grid', placeItems: 'center' }}>
            <svg width="100%" height="260" viewBox="0 0 350 270" preserveAspectRatio="xMidYMid meet">
              {interferenceEdges.map((edge, idx) => {
                const p1 = nodePos.get(edge.a);
                const p2 = nodePos.get(edge.b);
                if (!p1 || !p2) return null;
                return (
                  <line
                    key={idx}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke="rgba(148, 163, 184, 0.35)"
                    strokeWidth={1.3}
                  />
                );
              })}
              {Array.from(nodePos.entries()).map(([name, pos]) => {
                const reg = registerMap[name] ?? 'R0';
                const fill = REG_COLORS[reg] ?? '#fb7185';
                return (
                  <g key={name} transform={`translate(${pos.x}, ${pos.y})`}>
                    <circle r={19} fill="var(--bg-elevated)" stroke={fill} strokeWidth={2.2} />
                    <text
                      textAnchor="middle"
                      y={-1}
                      fill="var(--text-primary)"
                      fontSize={9.5}
                      fontWeight={600}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {name.length > 6 ? name.slice(0, 5) : name}
                    </text>
                    <text
                      textAnchor="middle"
                      y={10}
                      fill={fill}
                      fontSize={8.5}
                      fontWeight={700}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {reg}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* Generated Target Assembly */}
      <div className="card">
        <div className="card-title">
          <span>Target Code Generation (Assembly Output — Module V & Lab M5)</span>
          <span className="badge badge-emerald">{result.codegen.assembly.length} Instructions</span>
        </div>
        <pre className="code-block" style={{ maxHeight: 280 }}>
          {assemblyText || '; Compile valid code to emit target assembly'}
        </pre>
      </div>
    </div>
  );
};
