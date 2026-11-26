import React from 'react';
import { CheckCircle2, X } from 'lucide-react';

interface Props {
  onClose: () => void;
  onNavigate: (mode: 'ide' | 'automata' | 'parsing' | 'cousins', inspectorTab?: string) => void;
}

const ITEMS: {
  course: string;
  topic: string;
  where: string;
  action: () => { mode: 'ide' | 'automata' | 'parsing' | 'cousins'; tab?: string };
}[] = [
  {
    course: 'BTS50114 M1',
    topic: 'Phases of Compilation, Analysis-Synthesis Model & Cousins (Preprocessor)',
    where: 'Live 8-Stage Pipeline Bar + Preprocessor (#define / #ifdef)',
    action: () => ({ mode: 'ide' as const, tab: 'lexer' }),
  },
  {
    course: 'BTS50114 M2 & Lab M3/M4',
    topic: 'Regular Languages, RE → NFA (Thompson) → DFA (Subset) & Scanner',
    where: 'Automata Lab + DFA-Driven Lexer (Tokens, Comments, Whitespace)',
    action: () => ({ mode: 'automata' as const }),
  },
  {
    course: 'BTS50114 M3 & Lab M5',
    topic: 'CFGs, FIRST/FOLLOW, LL(1) Predictive Parser, LR(0)/SLR(1) & AST',
    where: 'Parsing Lab (LL1 + SLR1 Tables & Traces) + Interactive SVG AST',
    action: () => ({ mode: 'parsing' as const }),
  },
  {
    course: 'BTS50114 M4 & Lab M1',
    topic: 'SDD Attribute Flow, Scoped Symbol Table (CRUD) & Run-Time Activation Records',
    where: 'Symbol Table & SDD Tab + VM Step Debugger Call Stack',
    action: () => ({ mode: 'ide' as const, tab: 'symbols' }),
  },
  {
    course: 'BTS50114 M4',
    topic: 'ICG (TAC, Quadruples, Triples), CFG & Code Optimization',
    where: 'IR & Optimizer Tab (Constant Folding, Algebraic, DCE, Peephole, CFG)',
    action: () => ({ mode: 'ide' as const, tab: 'ir' }),
  },
  {
    course: 'BTS50114 M5 & Lab M5',
    topic: 'Liveness, Graph-Coloring Register Allocation, Target ASM & Structs',
    where: 'Target ASM & RegAlloc Tab + MiniC Struct Data Abstraction',
    action: () => ({ mode: 'ide' as const, tab: 'codegen' }),
  },
  {
    course: 'BTS59118 Lab M1 & M2',
    topic: '1/2-Pass Macro Processor, 1/2-Pass Assembler, Absolute/Relocating/DLL Loaders',
    where: 'Compiler Cousins Workbench (MNT/MDT/ALA, SYMTAB, ESTAB, Memory Map)',
    action: () => ({ mode: 'cousins' as const }),
  },
];

export const SyllabusMapModal: React.FC<Props> = ({ onClose, onNavigate }) => {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(4, 7, 15, 0.78)',
        backdropFilter: 'blur(6px)',
        display: 'grid',
        placeItems: 'center',
        zIndex: 50,
        padding: 20,
      }}
      onClick={onClose}
    >
      <div
        className="card"
        style={{ width: 'min(860px, 95vw)', maxHeight: '85vh', overflow: 'auto', margin: 0, padding: 18 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="card-title" style={{ fontSize: 16 }}>
          <span>Syllabus Coverage Matrix — BTS50114 & BTS59118</span>
          <button className="btn btn-sm" onClick={onClose}>
            <X size={14} /> Close
          </button>
        </div>
        <p style={{ color: 'var(--text-secondary)', marginTop: 0, fontSize: 12 }}>
          Click any module row below to jump directly to its live implementation inside AstraCompile Studio.
        </p>

        <table className="data-table">
          <thead>
            <tr>
              <th>Module</th>
              <th>Syllabus Topic</th>
              <th>Implementation in Studio</th>
              <th>Go</th>
            </tr>
          </thead>
          <tbody>
            {ITEMS.map((item, idx) => (
              <tr key={idx}>
                <td>
                  <span className="badge badge-cyan">{item.course}</span>
                </td>
                <td style={{ fontFamily: 'var(--font-sans)', color: 'var(--text-primary)' }}>{item.topic}</td>
                <td style={{ fontFamily: 'var(--font-sans)', color: 'var(--text-secondary)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <CheckCircle2 size={13} color="var(--accent-emerald)" />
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
  );
};
