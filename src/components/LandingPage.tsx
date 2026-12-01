import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Binary,
  BookOpen,
  CheckCircle2,
  GitBranch,
  GraduationCap,
  Layers,
  Play,
  Sparkles,
  TerminalSquare,
  Workflow,
} from 'lucide-react';
import { DEFAULT_EXAMPLES } from '../compiler/examples';
import { compileProgram } from '../compiler/pipeline';
import { runVirtualMachine } from '../compiler/vm';

interface LandingPageProps {
  onLaunchIde: (inspectorTab?: string, exampleId?: string, customCode?: string) => void;
  onSwitchMode: (mode: 'automata' | 'parsing' | 'cousins') => void;
  onOpenSyllabus: () => void;
}

const LIVE_SNIPPETS = [
  {
    label: 'Fibonacci + Macros',
    exampleId: 'fibonacci.mc',
    code: DEFAULT_EXAMPLES[0].code,
  },
  {
    label: 'Optimizer Folding',
    exampleId: 'optimizer_showcase.mc',
    code: DEFAULT_EXAMPLES[3].code,
  },
  {
    label: 'Structs & Types',
    exampleId: 'structs_and_types.mc',
    code: DEFAULT_EXAMPLES[2].code,
  },
];

const PIPELINE_CARDS = [
  { num: '01', name: 'Preprocessor', detail: '#define & #ifdef', tab: 'lexer' },
  { num: '02', name: 'DFA Lexer', detail: 'Tokens & Comments', tab: 'lexer' },
  { num: '03', name: 'LL(1) Parser', detail: 'BNF & SVG AST', tab: 'ast' },
  { num: '04', name: 'Semantic', detail: 'Symbol Table & SDD', tab: 'symbols' },
  { num: '05', name: 'IR Gen', detail: 'TAC, Quads & Triples', tab: 'ir' },
  { num: '06', name: 'Optimizer', detail: 'Folding, DCE & CFG', tab: 'ir' },
  { num: '07', name: 'Codegen', detail: 'RegAlloc & Target ASM', tab: 'codegen' },
  { num: '08', name: 'Virtual Machine', detail: 'Call Stack & Runtime', tab: 'vm' },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onLaunchIde,
  onSwitchMode,
  onOpenSyllabus,
}) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [draftCode, setDraftCode] = useState(LIVE_SNIPPETS[0].code);

  const liveRun = useMemo(() => {
    const compiled = compileProgram(draftCode);
    const vm = compiled.success
      ? runVirtualMachine(compiled.optimizer.optimizedInstructions, [])
      : null;
    const totalMs = compiled.timings.reduce((acc, t) => acc + t.durationMs, 0);
    return { compiled, vm, totalMs };
  }, [draftCode]);

  const handleSelectSnippet = (idx: number) => {
    setSelectedIdx(idx);
    setDraftCode(LIVE_SNIPPETS[idx].code);
  };

  return (
    <div className="landing-page">
      <div className="landing-inner">
        {/* Formal Academic Hero + Dynamic Live Compiler Preview */}
        <section className="hero-grid">
          <div>
            <div className="hero-eyebrow">
              <GraduationCap size={14} />
              Brainware University • B.Tech CSE (Sem V) • BTS50114 &amp; BTS59118
            </div>

            <h1 className="hero-title">
              Mini IDE with{' '}
              <span className="brand-gradient">Integrated Multi-Phase Compiler</span>
            </h1>

            <p className="hero-subtitle">
              A complete, interactive compiler workbench designed for academic exploration and live demonstration.
              Write <strong>MiniC</strong> code, inspect every compilation stage from preprocessor macros to
              register allocation, simulate NFA/DFA automata, and run 1/2-pass assemblers &amp; loaders directly in your browser.
            </p>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                className="btn btn-primary btn-lg"
                onClick={() => onLaunchIde('ast', LIVE_SNIPPETS[selectedIdx].exampleId)}
              >
                <Play size={15} fill="currentColor" />
                Launch Compiler IDE
              </button>
              <button className="btn btn-lg" onClick={onOpenSyllabus}>
                <BookOpen size={15} color="var(--accent-amber)" />
                Viva Tour &amp; Syllabus Matrix
              </button>
            </div>

            <div className="hero-metrics">
              <div className="metric-box">
                <div className="metric-val">8 Stages</div>
                <div className="metric-lbl">End-to-End Compiler Pipeline</div>
              </div>
              <div className="metric-box">
                <div className="metric-val">100%</div>
                <div className="metric-lbl">Theory &amp; Lab Syllabus Covered</div>
              </div>
              <div className="metric-box">
                <div className="metric-val">Zero Setup</div>
                <div className="metric-lbl">Client-Side TypeScript Engine</div>
              </div>
            </div>
          </div>

          {/* Live Dynamic MiniC Playground Widget */}
          <div className="live-playground">
            <div className="live-playground-bar">
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="pipeline-dot dot-ok" />
                <span style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 12 }}>
                  Live Compiler Sandbox
                </span>
              </div>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {LIVE_SNIPPETS.map((s, idx) => (
                  <button
                    key={s.label}
                    className={`btn btn-sm ${selectedIdx === idx ? 'btn-primary' : ''}`}
                    onClick={() => handleSelectSnippet(idx)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              value={draftCode}
              onChange={(e) => setDraftCode(e.target.value)}
              spellCheck={false}
              rows={9}
              style={{
                width: '100%',
                border: 'none',
                outline: 'none',
                resize: 'none',
                padding: '12px 14px',
                background: 'var(--bg-code)',
                color: 'var(--text-primary)',
                fontFamily: 'var(--font-mono)',
                fontSize: 11.5,
                lineHeight: 1.55,
              }}
            />

            <div
              style={{
                padding: '10px 14px',
                borderTop: '1px solid var(--border-subtle)',
                background: 'var(--bg-elevated)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <span className={`badge ${liveRun.compiled.success ? 'badge-emerald' : 'badge-rose'}`}>
                    {liveRun.compiled.success ? 'Compiled OK' : 'Errors Found'}
                  </span>
                  <span className="badge badge-cyan">{liveRun.compiled.lexer.tokens.length} Tokens</span>
                  <span className="badge badge-indigo">
                    {liveRun.compiled.optimizer.optimizedInstructions.length} TAC (-{liveRun.compiled.optimizer.reductionPercent}%)
                  </span>
                  <span className="badge badge-amber">{liveRun.totalMs.toFixed(1)} ms</span>
                </div>
                <button
                  className="btn btn-sm btn-emerald"
                  onClick={() => {
                    const currentPreset = LIVE_SNIPPETS[selectedIdx];
                    if (draftCode === currentPreset.code) {
                      onLaunchIde('vm', currentPreset.exampleId);
                    } else {
                      onLaunchIde('vm', undefined, draftCode);
                    }
                  }}
                >
                  Inspect in Full IDE <ArrowRight size={12} />
                </button>
              </div>

              <pre className="code-block" style={{ maxHeight: 84, fontSize: 11 }}>
                {liveRun.vm
                  ? liveRun.vm.output.join('\n') || '(no stdout)'
                  : liveRun.compiled.diagnostics.map((d) => `[${d.phase}] L${d.line}: ${d.message}`).join('\n')}
              </pre>
            </div>
          </div>
        </section>

        {/* Interactive 8-Stage Pipeline Rail */}
        <section>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 16, margin: 0 }}>
              Interactive Compilation Architecture
            </h2>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Click any stage to inspect it directly inside the IDE
            </span>
          </div>
          <div className="stage-rail">
            {PIPELINE_CARDS.map((st) => (
              <button
                key={st.num}
                className="stage-tile"
                onClick={() => onLaunchIde(st.tab)}
              >
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--accent-cyan)', marginBottom: 4 }}>
                  STAGE {st.num}
                </div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 13, marginBottom: 2 }}>
                  {st.name}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{st.detail}</div>
              </button>
            ))}
          </div>
        </section>

        {/* 4 Core Workbench Modules */}
        <section>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 16, margin: '0 0 10px 0' }}>
            Integrated Syllabus Workbenches
          </h2>
          <div className="module-grid">
            <button className="module-card" onClick={() => onLaunchIde('ast')}>
              <div className="module-icon">
                <TerminalSquare size={18} />
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14.5 }}>
                MiniC Compiler IDE
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                CodeMirror editor, DFA Lexer, SVG AST, Scoped Symbol Table, CFG &amp; Optimizer, Register Coloring &amp; VM Debugger.
              </div>
              <div style={{ marginTop: 'auto', fontSize: 11.5, color: 'var(--accent-cyan)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                Open IDE <ArrowRight size={13} />
              </div>
            </button>

            <button className="module-card" onClick={() => onSwitchMode('automata')}>
              <div className="module-icon" style={{ color: 'var(--accent-indigo)', borderColor: 'rgba(129, 140, 248, 0.3)', background: 'rgba(129, 140, 248, 0.12)' }}>
                <Workflow size={18} />
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14.5 }}>
                Automata Lab (NFA / DFA)
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                Convert Regular Expressions via Thompson&apos;s ε-NFA &amp; Subset Construction into interactive DFA state graphs.
              </div>
              <div style={{ marginTop: 'auto', fontSize: 11.5, color: 'var(--accent-indigo)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                Open Automata Lab <ArrowRight size={13} />
              </div>
            </button>

            <button className="module-card" onClick={() => onSwitchMode('parsing')}>
              <div className="module-icon" style={{ color: 'var(--accent-amber)', borderColor: 'rgba(245, 158, 11, 0.3)', background: 'rgba(245, 158, 11, 0.12)' }}>
                <GitBranch size={18} />
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14.5 }}>
                Syntax Parsing Lab
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                Compute FIRST/FOLLOW sets, LL(1) Predictive Table, LR(0) Canonical Item Sets, SLR(1) Table &amp; Shift-Reduce traces.
              </div>
              <div style={{ marginTop: 'auto', fontSize: 11.5, color: 'var(--accent-amber)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                Open Parsing Lab <ArrowRight size={13} />
              </div>
            </button>

            <button className="module-card" onClick={() => onSwitchMode('cousins')}>
              <div className="module-icon" style={{ color: 'var(--accent-emerald)', borderColor: 'rgba(16, 185, 129, 0.3)', background: 'rgba(16, 185, 129, 0.12)' }}>
                <Binary size={18} />
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14.5 }}>
                Assembler, Macro &amp; Loaders
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                1/2-Pass Macro Processor (MNT/MDT/ALA), 1/2-Pass Assembler (LOCCTR/SYMTAB), and Absolute/Relocating/DLL Loaders.
              </div>
              <div style={{ marginTop: 'auto', fontSize: 11.5, color: 'var(--accent-emerald)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                Open Workbench <ArrowRight size={13} />
              </div>
            </button>
          </div>
        </section>

        {/* Formal Course Outcomes Card */}
        <section className="card" style={{ marginBottom: 0 }}>
          <div className="card-title">
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={15} color="var(--accent-cyan)" />
              Academic Compliance &amp; Course Outcomes (CO1–CO5)
            </span>
            <span className="badge badge-emerald">12 Automated Tests Passing</span>
          </div>
          <div className="grid-3" style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
            <div>
              <div style={{ color: 'var(--text-primary)', fontWeight: 600, marginBottom: 4 }}>
                <CheckCircle2 size={13} color="var(--accent-emerald)" style={{ verticalAlign: -2, marginRight: 5 }} />
                CO1 &amp; CO2 — Translators &amp; Semantics
              </div>
              Demonstrates Preprocessor, Assembler, Loaders, Scoped Symbol Table CRUD, and Syntax-Directed Definitions.
            </div>
            <div>
              <div style={{ color: 'var(--text-primary)', fontWeight: 600, marginBottom: 4 }}>
                <Sparkles size={13} color="var(--accent-cyan)" style={{ verticalAlign: -2, marginRight: 5 }} />
                CO3 &amp; CO4 — IR &amp; Code Optimization
              </div>
              Generates TAC, Quadruples &amp; Triples, builds Control-Flow Graphs, and applies Constant Folding, Propagation, Peephole &amp; DCE.
            </div>
            <div>
              <div style={{ color: 'var(--text-primary)', fontWeight: 600, marginBottom: 4 }}>
                <Activity size={13} color="var(--accent-indigo)" style={{ verticalAlign: -2, marginRight: 5 }} />
                CO5 — Compiler Tools &amp; Runtime
              </div>
              Includes live NFA/DFA &amp; LL(1)/SLR(1) generators alongside Graph-Coloring Register Allocation and Activation-Record VM stepping.
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
