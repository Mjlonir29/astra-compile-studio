import React from 'react';
import { ArrowUpRight, CheckCircle2, GraduationCap, Sparkles, X } from 'lucide-react';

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
    title: '1. Recursion & Call Stack',
    subtitle: 'fibonacci.mc → VM Activation Records',
    badge: 'Module IV',
    action: () => ({ mode: 'ide' as const, tab: 'vm', exampleId: 'fibonacci.mc' }),
  },
  {
    title: '2. Loops & Control-Flow Graph',
    subtitle: 'quicksort_arrays.mc → CFG Basic Blocks',
    badge: 'Module IV',
    action: () => ({ mode: 'ide' as const, tab: 'ir', exampleId: 'quicksort_arrays.mc' }),
  },
  {
    title: '3. Optimizer & Code Folding',
    subtitle: 'optimizer_showcase.mc → Before/After Diff',
    badge: 'Module IV',
    action: () => ({ mode: 'ide' as const, tab: 'ir', exampleId: 'optimizer_showcase.mc' }),
  },
  {
    title: '4. Regex → NFA → DFA',
    subtitle: 'Thompson Construction & Live Simulator',
    badge: 'Module II',
    action: () => ({ mode: 'automata' as const }),
  },
  {
    title: '5. LL(1) & SLR(1) Parsers',
    subtitle: 'FIRST/FOLLOW, Item Sets & Stack Trace',
    badge: 'Module III',
    action: () => ({ mode: 'parsing' as const }),
  },
  {
    title: '6. Macro, Assembler & Loaders',
    subtitle: 'MNT/MDT, SYMTAB, ESTAB & Memory Map',
    badge: 'Lab M1 & M2',
    action: () => ({ mode: 'cousins' as const }),
  },
];

const ITEMS: {
  course: string;
  topic: string;
  where: string;
  action: () => { mode: 'ide' | 'automata' | 'parsing' | 'cousins'; tab?: string };
}[] = [
  {
    course: 'BTS50114 M1',
    topic: 'Phases of Compilation, Analysis-Synthesis Model & Preprocessor',
    where: 'Animated 8-Stage Pipeline Strip + #define/#ifdef Preprocessor',
    action: () => ({ mode: 'ide', tab: 'lexer' }),
  },
  {
    course: 'BTS50114 M2 & Lab M3/M4',
    topic: 'Regular Languages, RE → NFA → DFA & Lexical Scanner',
    where: 'Automata Lab + DFA-Driven Lexer (Comments & Whitespace)',
    action: () => ({ mode: 'automata' }),
  },
  {
    course: 'BTS50114 M3 & Lab M5',
    topic: 'CFGs, FIRST/FOLLOW, LL(1), LR(0)/SLR(1) & AST Generation',
    where: 'Parsing Lab (LL1 + SLR1) + Interactive SVG AST',
    action: () => ({ mode: 'parsing' }),
  },
  {
    course: 'BTS50114 M4 & Lab M1',
    topic: 'SDD Attribute Flow, Scoped Symbol Table & Activation Records',
    where: 'Symbol Table CRUD + SDD Log + VM Call Stack Debugger',
    action: () => ({ mode: 'ide', tab: 'symbols' }),
  },
  {
    course: 'BTS50114 M4',
    topic: 'ICG (TAC, Quadruples, Triples), CFG & Code Optimization',
    where: 'IR & CFG Tab (Constant Folding, Algebraic, DCE, Peephole)',
    action: () => ({ mode: 'ide', tab: 'ir' }),
  },
  {
    course: 'BTS50114 M5 & Lab M5',
    topic: 'Liveness, Graph-Coloring RegAlloc, Target ASM & Structs',
    where: 'Codegen Tab + MiniC Struct Data Abstraction',
    action: () => ({ mode: 'ide', tab: 'codegen' }),
  },
  {
    course: 'BTS59118 Lab M1 & M2',
    topic: '1/2-Pass Macro, 1/2-Pass Assembler, Abs/Reloc/DLL Loaders',
    where: 'Assembler & Loaders Workbench (MNT/MDT/ALA, SYMTAB, ESTAB)',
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
              <GraduationCap size={18} color="var(--accent-cyan)" />
              <span className="badge badge-cyan">B.Tech CSE • Semester V</span>
              <span className="badge badge-indigo">BTS50114 &amp; BTS59118</span>
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800, fontStyle: 'italic', textTransform: 'uppercase', letterSpacing: '0.02em', margin: '4px 0 2px' }}>
              Varsity Study Playbook &amp; Compiler Arena
            </h2>
            <div style={{ color: 'var(--text-secondary)', fontSize: 12 }}>
              Brainware University — Interactive Viva Match Drills &amp; Syllabus Coverage Matrix
            </div>
          </div>
          <button className="btn btn-sm" onClick={onClose}>
            <X size={14} /> Close
          </button>
        </div>

        {/* 1-Click Viva Demo Tour */}
        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, letterSpacing: '0.05em' }}>
          <Sparkles size={12} style={{ verticalAlign: -2, marginRight: 5, color: 'var(--accent-amber)' }} />
          1-CLICK VIVA DEMO TOUR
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
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 12.5, marginBottom: 2 }}>
                {item.title}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{item.subtitle}</div>
            </button>
          ))}
        </div>

        {/* Complete Syllabus Matrix */}
        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, letterSpacing: '0.05em' }}>
          COMPLETE SYLLABUS MAPPING
        </div>
        <div style={{ border: '1px solid var(--border-subtle)', borderRadius: 10, overflow: 'hidden' }}>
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
