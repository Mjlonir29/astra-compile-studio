import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AstNode, CompilationResult } from '../../compiler/types';

interface Props {
  result: CompilationResult;
}

interface TreeNodeData {
  id: string;
  label: string;
  sublabel?: string;
  typeBadge?: string;
  line: number;
  sddNote?: string;
  children: TreeNodeData[];
}

interface PositionedNode {
  data: TreeNodeData;
  x: number;
  y: number;
  parentX?: number;
  parentY?: number;
}

function astToTree(node: AstNode): TreeNodeData {
  const base = {
    id: node.id,
    line: node.line,
    typeBadge: node.inferredType,
    sddNote: node.sddNote,
  };

  switch (node.kind) {
    case 'Program':
      return { ...base, label: 'Program', children: node.declarations.map(astToTree) };
    case 'StructDecl':
      return {
        ...base,
        label: `Struct ${node.name}`,
        sublabel: `${node.fields.length} fields`,
        children: node.fields.map((f, i) => ({
          id: `${node.id}_f${i}`,
          label: `${f.fieldType} ${f.name}`,
          line: f.line,
          children: [],
        })),
      };
    case 'FuncDecl':
      return {
        ...base,
        label: `fn ${node.name}()`,
        sublabel: `-> ${node.returnType}`,
        children: [...node.params.map(astToTree), astToTree(node.body)],
      };
    case 'Param':
      return { ...base, label: `Param ${node.name}`, sublabel: node.paramType, children: [] };
    case 'VarDecl':
      return {
        ...base,
        label: `Var ${node.name}`,
        sublabel: node.varType,
        children: node.initializer ? [astToTree(node.initializer)] : [],
      };
    case 'Block':
      return { ...base, label: 'Block', sublabel: `${node.statements.length} stmts`, children: node.statements.map(astToTree) };
    case 'IfStmt':
      return {
        ...base,
        label: 'If',
        children: [astToTree(node.condition), astToTree(node.thenBranch), ...(node.elseBranch ? [astToTree(node.elseBranch)] : [])],
      };
    case 'WhileStmt':
      return { ...base, label: 'While', children: [astToTree(node.condition), astToTree(node.body)] };
    case 'ForStmt':
      return {
        ...base,
        label: 'For',
        children: [
          ...(node.init ? [astToTree(node.init)] : []),
          ...(node.condition ? [astToTree(node.condition)] : []),
          ...(node.update ? [astToTree(node.update)] : []),
          astToTree(node.body),
        ],
      };
    case 'ReturnStmt':
      return { ...base, label: 'Return', children: node.value ? [astToTree(node.value)] : [] };
    case 'PrintStmt':
      return { ...base, label: 'Print', children: node.args.map(astToTree) };
    case 'ExprStmt':
      return { ...base, label: 'ExprStmt', children: [astToTree(node.expr)] };
    case 'AssignExpr':
      return { ...base, label: 'Assign (=)', children: [astToTree(node.target), astToTree(node.value)] };
    case 'BinaryExpr':
      return { ...base, label: `Op (${node.op})`, children: [astToTree(node.left), astToTree(node.right)] };
    case 'UnaryExpr':
      return { ...base, label: `Unary (${node.op})`, children: [astToTree(node.operand)] };
    case 'CallExpr':
      return { ...base, label: `Call ${node.callee}()`, children: node.args.map(astToTree) };
    case 'IndexExpr':
      return { ...base, label: 'Index []', children: [astToTree(node.array), astToTree(node.index)] };
    case 'MemberExpr':
      return { ...base, label: `.${node.property}`, children: [astToTree(node.object)] };
    case 'InputExpr':
      return { ...base, label: 'input()', children: node.prompt ? [astToTree(node.prompt)] : [] };
    case 'IntLit':
      return { ...base, label: String(node.value), sublabel: 'int', children: [] };
    case 'FloatLit':
      return { ...base, label: String(node.value), sublabel: 'float', children: [] };
    case 'BoolLit':
      return { ...base, label: String(node.value), sublabel: 'bool', children: [] };
    case 'StringLit':
      return { ...base, label: JSON.stringify(node.value), sublabel: 'string', children: [] };
    case 'IdentExpr':
      return { ...base, label: node.name, sublabel: 'ident', children: [] };
  }
}

function layoutTree(root: TreeNodeData): { nodes: PositionedNode[]; width: number; height: number } {
  const nodes: PositionedNode[] = [];
  const xStep = 136;
  const yStep = 78;
  let leafIdx = 0;

  function place(node: TreeNodeData, depth: number): { x: number; y: number } {
    const y = 42 + depth * yStep;
    let x: number;
    if (node.children.length === 0) {
      x = 80 + leafIdx * xStep;
      leafIdx++;
    } else {
      const childCoords = node.children.map((c) => place(c, depth + 1));
      x = (childCoords[0].x + childCoords[childCoords.length - 1].x) / 2;
      childCoords.forEach((_, idx) => {
        const childPos = nodes.find((n) => n.data.id === node.children[idx].id);
        if (childPos) {
          childPos.parentX = x;
          childPos.parentY = y;
        }
      });
    }
    nodes.push({ data: node, x, y });
    return { x, y };
  }

  place(root, 0);
  const maxX = Math.max(...nodes.map((n) => n.x), 300) + 100;
  const maxY = Math.max(...nodes.map((n) => n.y), 200) + 60;
  return { nodes, width: maxX, height: maxY };
}

export const AstSvgViewer: React.FC<Props> = ({ result }) => {
  const [zoom, setZoom] = useState(0.95);
  const [selected, setSelected] = useState<TreeNodeData | null>(null);
  const [showBnf, setShowBnf] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);

  const layout = useMemo(() => {
    if (!result.parser.ast) return null;
    const tree = astToTree(result.parser.ast);
    return layoutTree(tree);
  }, [result.parser.ast]);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el || !layout || layout.nodes.length === 0) return;
    const rootNode = layout.nodes[layout.nodes.length - 1];
    const targetX = rootNode.x * zoom - el.clientWidth / 2;
    el.scrollLeft = Math.max(0, targetX);
  }, [layout, zoom]);

  return (
    <div>
      <div className="card">
        <div className="card-title">
          <span>Syntax Analysis & Abstract Syntax Tree (Module III & Lab M5)</span>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <label style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
              Zoom
              <input
                type="range"
                min={0.45}
                max={1.4}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
              />
            </label>
            <button className="btn btn-sm" onClick={() => setShowBnf((v) => !v)}>
              {showBnf ? 'Hide BNF Grammar' : 'MiniC BNF Grammar'}
            </button>
          </div>
        </div>

        {showBnf && (
          <pre className="code-block" style={{ marginBottom: 12, maxHeight: 220 }}>
            {result.parser.bnfGrammar.join('\n')}
          </pre>
        )}

        {selected && (
          <div
            style={{
              marginBottom: 10,
              padding: '8px 12px',
              borderRadius: 8,
              background: 'rgba(56, 189, 248, 0.08)',
              border: '1px solid rgba(56, 189, 248, 0.3)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: 12,
            }}
          >
            <div>
              <strong>{selected.label}</strong>{' '}
              {selected.sublabel && <span className="badge badge-indigo">{selected.sublabel}</span>}{' '}
              {selected.typeBadge && <span className="badge badge-emerald">type: {selected.typeBadge}</span>}{' '}
              <span style={{ color: 'var(--text-muted)' }}>(Line {selected.line})</span>
            </div>
            {selected.sddNote && (
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-cyan)', fontSize: 11 }}>
                SDD: {selected.sddNote}
              </span>
            )}
          </div>
        )}

        {layout ? (
          <div ref={canvasRef} className="svg-canvas-box" style={{ height: 420 }}>
            <svg
              width={layout.width * zoom}
              height={layout.height * zoom}
              viewBox={`0 0 ${layout.width} ${layout.height}`}
            >
              <defs>
                <filter id="astGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#0284c7" floodOpacity="0.18" />
                </filter>
              </defs>
              {/* Edges */}
              {layout.nodes.map(
                (n) =>
                  n.parentX !== undefined &&
                  n.parentY !== undefined && (
                    <path
                      key={`edge_${n.data.id}`}
                      d={`M ${n.parentX} ${n.parentY + 20} C ${n.parentX} ${(n.parentY + n.y) / 2}, ${n.x} ${(n.parentY + n.y) / 2}, ${n.x} ${n.y - 20}`}
                      fill="none"
                      stroke="var(--accent-cyan)"
                      strokeOpacity={0.45}
                      strokeWidth={1.6}
                    />
                  )
              )}

              {/* Nodes */}
              {layout.nodes.map((n) => {
                const isSel = selected?.id === n.data.id;
                const w = Math.max(96, Math.min(126, n.data.label.length * 8 + 24));
                return (
                  <g
                    key={n.data.id}
                    transform={`translate(${n.x}, ${n.y})`}
                    style={{ cursor: 'pointer' }}
                    onClick={() => setSelected(n.data)}
                  >
                    <rect
                      x={-w / 2}
                      y={-20}
                      width={w}
                      height={40}
                      rx={9}
                      fill="var(--bg-elevated)"
                      filter={isSel ? 'url(#astGlow)' : undefined}
                      stroke={isSel ? 'var(--accent-cyan)' : n.data.typeBadge === 'error' ? 'var(--accent-rose)' : 'var(--accent-indigo)'}
                      strokeOpacity={isSel ? 1 : 0.65}
                      strokeWidth={isSel ? 2.2 : 1.3}
                    />
                    <text
                      textAnchor="middle"
                      y={n.data.sublabel || n.data.typeBadge ? -2 : 4}
                      fill="var(--text-primary)"
                      fontSize={11.5}
                      fontWeight={600}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {n.data.label.length > 15 ? `${n.data.label.slice(0, 14)}…` : n.data.label}
                    </text>
                    {(n.data.sublabel || n.data.typeBadge) && (
                      <text
                        textAnchor="middle"
                        y={12}
                        fill="var(--accent-cyan)"
                        fontSize={9.5}
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {n.data.typeBadge ?? n.data.sublabel}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        ) : (
          <div style={{ color: 'var(--text-muted)', padding: 20 }}>Fix syntax errors to view the AST.</div>
        )}
      </div>
    </div>
  );
};
