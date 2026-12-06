import React from 'react';
import { ArrowUpRight, CheckCircle2, Cpu, Sparkles, X } from 'lucide-react';

interface Props {
  onClose: () => void;
  onNavigate: (
    mode: 'ide' | 'automata' | 'parsing' | 'cousins',
    inspectorTab?: string,
    exampleId?: string
  ) => void;
}

const TOUR_ITEMS = [
  {
    title: '1. Recursive Call Stack',
    subtitle: 'fibonacci.mc → VM Activation Records',
    badge: 'Runtime',
    action: () => ({ mode: 'ide' as const, tab: 'vm', exampleId: 'fibonacci.mc' }),
  },
  {
    title: '2. Loops & Control-Flow Graph',
    subtitle: 'quicksort_arrays.mc → CFG Basic Blocks',
    badge: 'CFG',
    action: () => ({ mode: 'ide' as const, tab: 'ir', exampleId: 'quicksort_arrays.mc' }),
  },
  {
    title: '3. Optimizer & Code Folding',
    subtitle: 'optimizer_showcase.mc → Before/After Diff',
    badge: 'Optimizer',
    action: () => ({ mode: 'ide' as const, tab: 'ir', exampleId: 'optimizer_showcase.mc' }),
  },
  {
    title: '4. Regex → NFA → DFA',
    subtitle: 'Thompson Construction & Live Simulator',
    badge: 'Automata',
    action: () => ({ mode: 'automata' as const }),
  },
  {
    title: '5. LL(1) & SLR(1) Parsers',
    subtitle: 'FIRST/FOLLOW, Item Sets & Stack Trace',
    badge: 'Parsing',
    action: () => ({ mode: 'parsing' as const }),
  },
  {
    title: '6. Macro, Assembler & Loaders',
    subtitle: 'MNT/MDT, SYMTAB, ESTAB & Memory Map',
    badge: 'Systems',
    action: () => ({ mode: 'cousins' as const }),
  },
];

const ITEMS: {
  layer: string;
  capability: string;
  where: string;
  action: () => { mode: 'ide' | 'automata' | 'parsing' | 'cousins'; tab?: string };
}[] = [
  {
    layer: 'Preprocess & Lexer',
    capability: 'Macro expansion (#define/#ifdef), comment stripping & DFA token stream',
    where: 'Preprocessor + DFA Scanner (1. Lexer)',
    action: () => ({ mode: 'ide', tab: 'lexer' }),
  },
  {
    layer: 'Automata Engine',
    capability: 'Regex to Postfix, Thompson ε-NFA, Subset DFA & string simulation',
    where: 'Automata Studio (SVG State Graphs)',
    action: () => ({ mode: 'automata' }),
  },
  {
    layer: 'Syntax & Parsing',
    capability: 'FIRST/FOLLOW, LL(1) Table, LR(0)/SLR(1) Item Sets & AST visualization',
    where: 'Parser Generator + Interactive SVG AST',
    action: () => ({ mode: 'parsing' }),
  },
  {
    layer: 'Semantics & Runtime',
    capability: 'Scoped Symbol Table CRUD, SDD evaluation & Activation Record VM',
    where: 'Symbol Table (3. Symbols) + Step Debugger (6. Debugger)',
    action: () => ({ mode: 'ide', tab: 'symbols' }),
  },
  {
    layer: 'IR & Optimization',
    capability: 'TAC, Quadruples, Triples, Control-Flow Graph & multi-pass optimizer',
    where: 'IR & CFG Inspector (4. IR & CFG)',
    action: () => ({ mode: 'ide', tab: 'ir' }),
  },
  {
    layer: 'Backend Codegen',
    capability: 'Liveness intervals, Graph-Coloring RegAlloc (R0–R7) & Target ASM',
    where: 'Codegen Inspector (5. Codegen)',
    action: () => ({ mode: 'ide', tab: 'codegen' }),
  },
  {
    layer: 'System Toolchain',
    capability: '1/2-Pass Macro Processor, 1/2-Pass Assembler & Abs/Reloc/DLL Loaders',
    where: 'Assembler & Loaders Workbench',
    action: () => ({ mode: 'cousins' }),
  },
];

export const SyllabusMapModal: React.FC<Props> = ({ onClose, onNavigate }) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="card modal-card" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: 14,
            paddingBottom: 14,
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <Cpu size={16} color="var(--accent-cyan)" />
              <span className="badge badge-cyan">AstraCompile v1.0</span>
              <span className="badge badge-indigo">TypeScript Compiler Engine</span>
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 700, letterSpacing: '0.01em', margin: '4px 0 2px' }}>
              System Architecture &amp; Interactive Guide
            </h2>
            <div style={{ color: 'var(--text-secondary)', fontSize: 12 }}>
              Jump straight to any compiler stage, parser generator, or systems toolchain module.
            </div>
          </div>
          <button className="btn btn-sm" onClick={onClose}>
            <X size={14} /> Close
          </button>
        </div>

        {/* Interactive Quick Demos */}
        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, letterSpacing: '0.05em' }}>
          <Sparkles size={12} style={{ verticalAlign: -2, marginRight: 5, color: 'var(--accent-amber)' }} />
          QUICK-LAUNCH DEMOS
        </div>
        <div className="tour-grid">
          {TOUR_ITEMS.map((item) => (
            <button
              key={item.title}
              className="tour-card"
              onClick={() => {
                const target = item.action();
                onNavigate(target.mode, 'tab' in target ? target.tab : undefined, 'exampleId' in target ? target.exampleId : undefined);
                onClose();
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span className="badge badge-indigo">{item.badge}</span>
                <ArrowUpRight size={13} color="var(--accent-cyan)" />
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14, marginBottom: 2 }}>
                {item.title}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{item.subtitle}</div>
            </button>
          ))}
        </div>

        {/* Toolchain Capabilities Matrix */}
        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, letterSpacing: '0.05em' }}>
          TOOLCHAIN CAPABILITIES
        </div>
        <div style={{ border: '1px solid var(--border-subtle)', borderRadius: 10, overflow: 'hidden' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Layer</th>
                <th>Capability</th>
                <th>Workbench View</th>
                <th>Go</th>
              </tr>
            </thead>
            <tbody>
              {ITEMS.map((item, idx) => (
                <tr key={idx}>
                  <td>
                    <span className="badge badge-cyan">{item.layer}</span>
                  </td>
                  <td style={{ fontFamily: 'var(--font-sans)', color: 'var(--text-primary)' }}>{item.capability}</td>
                  <td style={{ fontFamily: 'var(--font-sans)', color: 'var(--text-secondary)' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <CheckCircle2 size={13} color="var(--accent-emerald)" style={{ flexShrink: 0 }} />
                      {item.where}
                    </span>
                  </td>
                  <td>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        const target = item.action();
                        onNavigate(target.mode, target.tab);
                        onClose();
                      }}
                    >
                      Open
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
