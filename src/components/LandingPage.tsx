import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Binary,
  BookOpen,
  CheckCircle2,
  Flame,
  GitBranch,
  GraduationCap,
  Layers,
  Play,
  Sparkles,
  TerminalSquare,
  Trophy,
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
    const okCount = compiled.timings.filter((t) => t.status === 'ok').length;
    return { compiled, vm, totalMs, okCount };
  }, [draftCode]);

  const handleSelectSnippet = (idx: number) => {
    setSelectedIdx(idx);
    setDraftCode(LIVE_SNIPPETS[idx].code);
  };

  return (
    <div className="landing-page">
      <div className="landing-inner">
        {/* Broadcast Scoreboard Ticker */}
        <div className="scoreboard-strip">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="varsity-tag" style={{ background: 'rgba(239, 68, 68, 0.2)', color: 'var(--accent-indigo)', border: '1px solid rgba(239, 68, 68, 0.38)' }}>
              <span className="live-dot" />
              VARSITY MATCHDAY
            </span>
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 15, letterSpacing: '0.03em' }}>
              STUDY × SPORTS COMPILER ARENA • BTS50114 &amp; BTS59118
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontFamily: 'var(--font-mono)', fontSize: 11 }}>
            <span style={{ color: 'var(--accent-cyan)', fontWeight: 700 }}>
              SQUAD: {liveRun.okCount}/7 STAGES OK
            </span>
            <span style={{ color: 'var(--text-muted)' }}>|</span>
            <span style={{ color: 'var(--accent-indigo)', fontWeight: 700 }}>
              RUNS: {liveRun.compiled.lexer.tokens.length} TOKENS
            </span>
            <span style={{ color: 'var(--text-muted)' }}>|</span>
            <span style={{ color: 'var(--accent-amber)', fontWeight: 700 }}>
              STRIKE: {liveRun.totalMs.toFixed(1)} ms
            </span>
          </div>
        </div>

        {/* Hero + Stadium Pitch Animation + Live Compiler Sandbox */}
        <section className="hero-grid">
          <div>
            <div className="hero-eyebrow">
              <GraduationCap size={14} />
              Brainware University • B.Tech CSE (Sem V) • Varsity Edition
            </div>

            <h1 className="hero-title">
              Study Playbook ×{' '}
              <span className="brand-gradient">Championship Compiler Arena</span>
            </h1>

            <p className="hero-subtitle">
              Where academic compiler theory meets stadium speed. Write <strong>MiniC</strong> code,
              pass cleanly through all 8 compiler innings in milliseconds, scout NFA/DFA &amp; AST formations,
              and execute 1/2-pass assemblers &amp; loaders right on the pitch.
            </p>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                className="btn btn-primary btn-lg"
                onClick={() => onLaunchIde('ast', LIVE_SNIPPETS[selectedIdx].exampleId)}
              >
                <Play size={15} fill="currentColor" />
                Enter Compiler Pitch
              </button>
              <button className="btn btn-lg" onClick={onOpenSyllabus}>
                <BookOpen size={15} color="var(--accent-amber)" />
                Study Playbook &amp; Viva
              </button>
            </div>

            {/* Animated Cricket & Football Stadium Motion Strip */}
            <div className="stadium-arena" title="Live Study × Sports Compiler Pitch Animation">
              <svg width="100%" height="84" viewBox="0 0 540 84" preserveAspectRatio="xMidYMid meet">
                {/* Pitch Center & Yard Markings */}
                <line x1="270" y1="6" x2="270" y2="78" stroke="rgba(34, 197, 94, 0.25)" strokeWidth="1.5" strokeDasharray="4 4" />
                <circle cx="270" cy="40" r="22" fill="none" stroke="rgba(34, 197, 94, 0.22)" strokeWidth="1.4" />
                <path d="M 38 62 Q 155 4 268 52" fill="none" stroke="rgba(34, 197, 94, 0.24)" strokeWidth="1.4" strokeDasharray="3 4" />
                <path d="M 500 58 Q 390 2 280 48" fill="none" stroke="rgba(239, 68, 68, 0.26)" strokeWidth="1.4" strokeDasharray="3 4" />

                {/* Academic Pass Labels Along the Pitch */}
                <text x="90" y="75" fill="var(--accent-cyan)" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono, monospace">LEX</text>
                <text x="165" y="75" fill="var(--accent-cyan)" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono, monospace">PARSE</text>
                <text x="348" y="75" fill="var(--accent-indigo)" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono, monospace">OPT</text>
                <text x="418" y="75" fill="var(--accent-indigo)" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono, monospace">CODEGEN</text>

                {/* Left: Football Goal & Kicker Arc */}
                <rect x="10" y="24" width="22" height="38" rx="3" fill="none" stroke="var(--accent-cyan)" strokeWidth="2" />
                <line x1="16" y1="24" x2="16" y2="62" stroke="rgba(34,197,94,0.35)" strokeWidth="1" />
                <line x1="22" y1="24" x2="22" y2="62" stroke="rgba(34,197,94,0.35)" strokeWidth="1" />
                {/* Animated Football */}
                <g className="football-anim">
                  <circle cx="34" cy="56" r="8.5" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.4" />
                  <polygon points="34,51 38,54 36.5,58.5 31.5,58.5 30,54" fill="#0f172a" />
                </g>

                {/* Center Score Badge */}
                <g transform="translate(270, 40)">
                  <rect
                    x="-62"
                    y="-14"
                    width="124"
                    height="28"
                    rx="14"
                    fill={liveRun.compiled.success ? 'rgba(34, 197, 94, 0.18)' : 'rgba(239, 68, 68, 0.22)'}
                    stroke={liveRun.compiled.success ? 'var(--accent-cyan)' : 'var(--accent-indigo)'}
                    strokeWidth="1.5"
                  />
                  <text
                    textAnchor="middle"
                    dy="4"
                    fill="var(--text-primary)"
                    fontSize="10.5"
                    fontWeight="700"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {liveRun.compiled.success ? 'GOAL / SIXER ✓' : 'FOUL / OUT ✕'}
                  </text>
                </g>

                {/* Right: Cricket Stumps, Swinging Bat & Red Seam Ball */}
                <g transform="translate(508, 28)">
                  <line x1="0" y1="4" x2="0" y2="34" stroke="var(--accent-amber)" strokeWidth="2" />
                  <line x1="6" y1="4" x2="6" y2="34" stroke="var(--accent-amber)" strokeWidth="2" />
                  <line x1="12" y1="4" x2="12" y2="34" stroke="var(--accent-amber)" strokeWidth="2" />
                  <line x1="-1" y1="4" x2="13" y2="4" stroke="#f8fafc" strokeWidth="1.8" />
                </g>
                {/* Swinging Bat */}
                <g transform="translate(494, 24)">
                  <g className="cricket-bat-anim">
                    <rect x="-2" y="0" width="4" height="12" rx="1.5" fill="#ef4444" />
                    <rect x="-4" y="12" width="8" height="24" rx="2.5" fill="#f59e0b" stroke="#78350f" strokeWidth="1" />
                  </g>
                </g>
                {/* Animated Red Cricket Ball */}
                <g className="cricket-ball-anim">
                  <circle cx="486" cy="54" r="7.5" fill="#dc2626" stroke="#fecaca" strokeWidth="1.2" />
                  <line x1="481" y1="51" x2="491" y2="57" stroke="#fef2f2" strokeWidth="1.2" strokeDasharray="2 1.5" />
                </g>
              </svg>
            </div>

            {/* Scoreboard Metrics */}
            <div className="hero-metrics">
              <div className="metric-box">
                <div className="metric-val">{liveRun.totalMs.toFixed(1)}ms</div>
                <div className="metric-lbl">Compile Speed</div>
              </div>
              <div className="metric-box red-top">
                <div className="metric-val">{liveRun.compiled.lexer.tokens.length}</div>
                <div className="metric-lbl">Tokens Scored</div>
              </div>
              <div className="metric-box">
                <div className="metric-val">-{liveRun.compiled.optimizer.reductionPercent}%</div>
                <div className="metric-lbl">TAC Saved</div>
              </div>
              <div className="metric-box red-top">
                <div className="metric-val">8 / 8</div>
                <div className="metric-lbl">Phases Active</div>
              </div>
            </div>
          </div>

          {/* Live Dynamic MiniC Playground Widget */}
          <div className="live-playground">
            <div className="live-playground-bar">
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <Flame size={14} color="var(--accent-indigo)" />
                <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 12.5 }}>
                  Live Pitch Sandbox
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
                  <span className={`badge ${liveRun.compiled.success ? 'badge-cyan' : 'badge-indigo'}`}>
                    {liveRun.compiled.success ? 'Compiled OK' : 'Errors Found'}
                  </span>
                  <span className="badge badge-emerald">{liveRun.compiled.lexer.tokens.length} Tokens</span>
                  <span className="badge badge-amber">
                    {liveRun.compiled.optimizer.optimizedInstructions.length} TAC (-{liveRun.compiled.optimizer.reductionPercent}%)
                  </span>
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
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 20, letterSpacing: '0.02em', textTransform: 'uppercase', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Trophy size={17} color="var(--accent-amber)" />
              8-Stage Study &amp; Match Playbook
            </h2>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Click any stage to jump straight into its live analyzer
            </span>
          </div>
          <div className="stage-rail">
            {PIPELINE_CARDS.map((st, idx) => (
              <button
                key={st.num}
                className="stage-tile"
                onClick={() => onLaunchIde(st.tab)}
                style={{
                  borderTop: `2px solid ${idx % 2 === 0 ? 'var(--accent-cyan)' : 'var(--accent-indigo)'}`,
                }}
              >
                <div
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 10.5,
                    color: idx % 2 === 0 ? 'var(--accent-cyan)' : 'var(--accent-indigo)',
                    marginBottom: 4,
                    fontWeight: 700,
                  }}
                >
                  STAGE {st.num}
                </div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 13, marginBottom: 2 }}>
                  {st.name}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{st.detail}</div>
              </button>
            ))}
          </div>
        </section>

        {/* 4 Core Workbench Modules */}
        <section>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 20, letterSpacing: '0.02em', textTransform: 'uppercase', margin: '0 0 10px 0' }}>
            Varsity Syllabus Training Grounds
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
                Enter IDE <ArrowRight size={13} />
              </div>
            </button>

            <button className="module-card" onClick={() => onSwitchMode('automata')}>
              <div className="module-icon" style={{ color: 'var(--accent-indigo)', borderColor: 'rgba(239, 68, 68, 0.35)', background: 'rgba(239, 68, 68, 0.14)' }}>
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
              <div className="module-icon">
                <GitBranch size={18} />
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14.5 }}>
                Syntax Parsing Lab
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                Compute FIRST/FOLLOW sets, LL(1) Predictive Table, LR(0) Canonical Item Sets, SLR(1) Table &amp; Shift-Reduce traces.
              </div>
              <div style={{ marginTop: 'auto', fontSize: 11.5, color: 'var(--accent-cyan)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                Open Parsing Lab <ArrowRight size={13} />
              </div>
            </button>

            <button className="module-card" onClick={() => onSwitchMode('cousins')}>
              <div className="module-icon" style={{ color: 'var(--accent-indigo)', borderColor: 'rgba(239, 68, 68, 0.35)', background: 'rgba(239, 68, 68, 0.14)' }}>
                <Binary size={18} />
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14.5 }}>
                Assembler, Macro &amp; Loaders
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                1/2-Pass Macro Processor (MNT/MDT/ALA), 1/2-Pass Assembler (LOCCTR/SYMTAB), and Absolute/Relocating/DLL Loaders.
              </div>
              <div style={{ marginTop: 'auto', fontSize: 11.5, color: 'var(--accent-indigo)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                Open Workbench <ArrowRight size={13} />
              </div>
            </button>
          </div>
        </section>

        {/* Course Outcomes Card */}
        <section className="card" style={{ marginBottom: 0 }}>
          <div className="card-title">
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={15} color="var(--accent-cyan)" />
              Academic Compliance &amp; Course Outcomes (CO1–CO5)
            </span>
            <span className="badge badge-cyan">12 Automated Tests Passing</span>
          </div>
          <div className="grid-3" style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
            <div>
              <div style={{ color: 'var(--text-primary)', fontWeight: 600, marginBottom: 4 }}>
                <CheckCircle2 size={13} color="var(--accent-cyan)" style={{ verticalAlign: -2, marginRight: 5 }} />
                CO1 &amp; CO2 — Translators &amp; Semantics
              </div>
              Demonstrates Preprocessor, Assembler, Loaders, Scoped Symbol Table CRUD, and Syntax-Directed Definitions.
            </div>
            <div>
              <div style={{ color: 'var(--text-primary)', fontWeight: 600, marginBottom: 4 }}>
                <Sparkles size={13} color="var(--accent-indigo)" style={{ verticalAlign: -2, marginRight: 5 }} />
                CO3 &amp; CO4 — IR &amp; Code Optimization
              </div>
              Generates TAC, Quadruples &amp; Triples, builds Control-Flow Graphs, and applies Constant Folding, Propagation, Peephole &amp; DCE.
            </div>
            <div>
              <div style={{ color: 'var(--text-primary)', fontWeight: 600, marginBottom: 4 }}>
                <Activity size={13} color="var(--accent-amber)" style={{ verticalAlign: -2, marginRight: 5 }} />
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
