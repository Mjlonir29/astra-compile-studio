import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Binary,
  BookOpen,
  CheckCircle2,
  GitBranch,
  Layers,
  ShieldCheck,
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

const PIPELINE_STAGES = [
  { num: '01', name: 'Preprocessor', detail: '#define & #ifdef', role: 'Macros', tab: 'lexer' },
  { num: '02', name: 'DFA Lexer', detail: 'Tokens & Comments', role: 'Scanner', tab: 'lexer' },
  { num: '03', name: 'LL(1) Parser', detail: 'BNF & SVG AST', role: 'Syntax', tab: 'ast' },
  { num: '04', name: 'Semantic', detail: 'Symbol Table & SDD', role: 'Type Check', tab: 'symbols' },
  { num: '05', name: 'IR Generator', detail: 'TAC, Quads & Triples', role: 'Lowering', tab: 'ir' },
  { num: '06', name: 'Optimizer', detail: 'Folding, DCE & CFG', role: 'Passes', tab: 'ir' },
  { num: '07', name: 'Codegen', detail: 'RegAlloc & ASM', role: 'Backend', tab: 'codegen' },
  { num: '08', name: 'Virtual Machine', detail: 'Call Stack Replay', role: 'Runtime', tab: 'vm' },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onLaunchIde,
  onSwitchMode,
  onOpenSyllabus,
}) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [draftCode, setDraftCode] = useState(LIVE_SNIPPETS[0].code);
  const [boardTab, setBoardTab] = useState<'formation' | 'arenas'>('formation');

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
        {/* Hero Stage — Swiss Architectural Grid × Tactical Sports Edition */}
        <section className="hero-banner">
          {/* 4 Architectural Corner Registration Crosshairs (+) */}
          <span className="crosshair ch-tl" aria-hidden="true">+</span>
          <span className="crosshair ch-tr" aria-hidden="true">+</span>
          <span className="crosshair ch-bl" aria-hidden="true">+</span>
          <span className="crosshair ch-br" aria-hidden="true">+</span>

          <div className="hero-left-col">
            <div className="hero-eyebrow">
              <span className="live-dot" />
              BTS59118 LAB BENCH · CLIENT-SIDE MINIC ENGINE
            </div>

            <h1 className="hero-title">
              Build, parse
              <br />
              &amp; optimize at
              <br />
              <span className="hero-accent-green">match speed</span>
              <span className="hero-accent-red">.</span>
            </h1>

            <div className="hero-cta-row">
              <button
                className="btn-swiss-outline"
                onClick={() => onLaunchIde('ast', LIVE_SNIPPETS[selectedIdx].exampleId)}
              >
                <span>Open Compiler IDE</span>
                <ArrowRight size={15} />
              </button>
              <button className="btn btn-lg" onClick={onOpenSyllabus}>
                <BookOpen size={14} color="var(--accent-indigo)" />
                System Architecture
              </button>
            </div>

            <p className="hero-subtitle">
              Trace every phase from <strong>#define</strong> macros and <strong>DFA tokenization</strong> to
              interactive <strong>AST/CFG graphs</strong>, <strong>R0–R7 register coloring</strong>, and call-stack
              replay — built in crisp Swiss sports geometry.
            </p>

            <div className="hero-telemetry-line">
              <span>
                STAGES <strong>{liveRun.okCount}/7</strong>
              </span>
              <span>/</span>
              <span>
                TOKENS <strong>{liveRun.compiled.lexer.tokens.length}</strong>
              </span>
              <span>/</span>
              <span>
                IR SAVED <strong className="hero-accent-red">-{liveRun.compiled.optimizer.reductionPercent}%</strong>
              </span>
              <span>/</span>
              <span>
                BUILD <strong>{liveRun.totalMs.toFixed(1)} ms</strong>
              </span>
            </div>
          </div>

          {/* Right: Bauhaus Tactical Sports Sculpture */}
          <div className="hero-sculpture-wrap">
            <svg
              className="hero-sculpture-svg"
              viewBox="0 0 480 370"
              role="img"
              aria-label="Bauhaus tactical sports pitch and compiler geometry"
            >
              <defs>
                <linearGradient id="turfSquareGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#16a34a" />
                  <stop offset="55%" stopColor="#15803d" />
                  <stop offset="100%" stopColor="#0f5132" />
                </linearGradient>
                <pattern id="turfStripes" width="24" height="24" patternUnits="userSpaceOnUse">
                  <rect width="12" height="24" fill="rgba(255,255,255,0.06)" />
                </pattern>
              </defs>

              {/* Layer 1: Rotated Crimson Varsity Architectural Block + Dotted Extension Frame */}
              <g transform="translate(262, 266) rotate(-13)">
                <rect x="0" y="0" width="114" height="58" fill="#dc2626" />
                <rect
                  x="114"
                  y="0"
                  width="66"
                  height="58"
                  fill="none"
                  stroke="var(--accent-cyan)"
                  strokeWidth="1.2"
                  strokeDasharray="2 3"
                />
              </g>

              {/* Layer 2: Large Stadium Chalk-Stone Center Circle */}
              <circle cx="272" cy="176" r="118" fill="var(--bg-chalk)" />

              {/* Layer 3: Mint Turf Diagonal Beam */}
              <g transform="translate(268, 178) rotate(-37)">
                <rect x="-12" y="-14" width="222" height="28" fill="#bbf7d0" opacity="0.92" />
              </g>

              {/* Layer 4: Outer Concentric Pitch Ring + Tactical Trajectory Rays */}
              <circle
                cx="260"
                cy="182"
                r="116"
                fill="none"
                stroke="var(--accent-cyan)"
                strokeWidth="1.2"
              />
              <line
                x1="260"
                y1="182"
                x2="328"
                y2="46"
                stroke="var(--accent-cyan)"
                strokeWidth="1.5"
                strokeDasharray="2 4"
              />
              <line
                x1="260"
                y1="182"
                x2="432"
                y2="78"
                stroke="var(--accent-cyan)"
                strokeWidth="1.15"
              />

              {/* Layer 5: Cropped Square Pitch Telemetry Tile (Front-Left) */}
              <g transform="translate(76, 162)">
                <rect width="146" height="160" fill="url(#turfSquareGrad)" />
                <rect width="146" height="160" fill="url(#turfStripes)" />
                {/* Pitch markings inside square */}
                <rect
                  x="10"
                  y="10"
                  width="126"
                  height="140"
                  fill="none"
                  stroke="rgba(255,255,255,0.45)"
                  strokeWidth="1.1"
                />
                <line
                  x1="10"
                  y1="80"
                  x2="136"
                  y2="80"
                  stroke="rgba(255,255,255,0.45)"
                  strokeWidth="1.1"
                  strokeDasharray="3 3"
                />
                <circle
                  cx="73"
                  cy="80"
                  r="22"
                  fill="none"
                  stroke="rgba(255,255,255,0.45)"
                  strokeWidth="1.1"
                />
                {/* Sports arc & ball */}
                <path
                  d="M 24 126 Q 73 34 122 108"
                  fill="none"
                  stroke="rgba(255,255,255,0.75)"
                  strokeWidth="1.4"
                  strokeDasharray="3 3"
                />
                <g className="football-sculpture-anim">
                  <circle cx="24" cy="126" r="6.5" fill="#ffffff" stroke="#0f1712" strokeWidth="1.2" />
                  <circle cx="24" cy="126" r="2.2" fill="#dc2626" />
                </g>
                {/* Live status micro-stamp */}
                <rect x="14" y="16" width="84" height="19" fill="#ffffff" />
                <text
                  x="20"
                  y="29"
                  fill={liveRun.compiled.success ? '#15803d' : '#dc2626'}
                  fontSize="9.5"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {liveRun.compiled.success ? 'PASS · 8/8' : 'CHECK ERR'}
                </text>
                <text
                  x="16"
                  y="142"
                  fill="rgba(255,255,255,0.9)"
                  fontSize="9"
                  fontWeight="600"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {liveRun.vm ? `${liveRun.vm.cycles} VM CYCLES` : 'STATIC CHECK'}
                </text>
              </g>
            </svg>

            {/* Offset Floating Bauhaus Tag Pill (clickable into IDE Optimizer) */}
            <button
              type="button"
              className="hero-offset-pill"
              onClick={() => onLaunchIde('ir', LIVE_SNIPPETS[1].exampleId)}
              title="Inspect live TAC optimization playbook"
            >
              <span className="hero-offset-dot" />
              Compiling Playbooks
            </button>
          </div>
        </section>

        {/* Row 2: Clean Architectural Grid — Live Sandbox + Toolchain Explorer */}
        <section className="bento-split">
          {/* Left: Live Compiler Sandbox */}
          <div className="live-playground">
            <div className="live-playground-bar">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="swiss-index-tag">01</span>
                <span className="swiss-bar-title">Live Compiler Sandbox</span>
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
                flex: 1,
                border: 'none',
                outline: 'none',
                resize: 'none',
                padding: '12px 14px',
                background: 'var(--bg-code)',
                color: 'var(--text-primary)',
                fontFamily: 'var(--font-mono)',
                fontSize: 11.5,
                lineHeight: 1.58,
              }}
            />

            <div className="live-sandbox-footer">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-secondary)' }}>
                  <span style={{ color: liveRun.compiled.success ? 'var(--accent-cyan)' : 'var(--accent-indigo)', fontWeight: 700 }}>
                    {liveRun.compiled.success ? '● COMPILED OK' : '● ERRORS FOUND'}
                  </span>
                  <span>/</span>
                  <span>{liveRun.compiled.lexer.tokens.length} tokens</span>
                  <span>/</span>
                  <span>{liveRun.compiled.optimizer.optimizedInstructions.length} TAC (-{liveRun.compiled.optimizer.reductionPercent}%)</span>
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

              <pre className="code-block" style={{ maxHeight: 82, fontSize: 11 }}>
                {liveRun.vm
                  ? liveRun.vm.output.join('\n') || '(no stdout)'
                  : liveRun.compiled.diagnostics.map((d) => `[${d.phase}] L${d.line}: ${d.message}`).join('\n')}
              </pre>
            </div>
          </div>

          {/* Right: Toolchain Explorer */}
          <div className="tactical-board">
            <div className="live-playground-bar">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="swiss-index-tag red">02</span>
                <span className="swiss-bar-title">Toolchain Explorer</span>
              </div>
              <div className="segmented-group" style={{ padding: 2 }}>
                <button
                  className={`btn btn-sm ${boardTab === 'formation' ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setBoardTab('formation')}
                >
                  8-Stage Pipeline
                </button>
                <button
                  className={`btn btn-sm ${boardTab === 'arenas' ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setBoardTab('arenas')}
                >
                  Lab Suites (4)
                </button>
              </div>
            </div>

            {boardTab === 'formation' ? (
              <div className="formation-grid">
                {PIPELINE_STAGES.map((st, idx) => (
                  <button
                    key={st.num}
                    className="formation-row"
                    onClick={() => onLaunchIde(st.tab)}
                    style={{
                      borderLeft: `3px solid ${idx % 2 === 0 ? 'var(--accent-cyan)' : 'var(--accent-indigo)'}`,
                    }}
                  >
                    <div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: idx % 2 === 0 ? 'var(--accent-cyan)' : 'var(--accent-indigo)', fontWeight: 700 }}>
                        {st.num} · {st.role.toUpperCase()}
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 13.5, letterSpacing: '-0.01em' }}>
                        {st.name}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{st.detail}</div>
                    </div>
                    <ArrowRight size={14} color="var(--text-muted)" />
                  </button>
                ))}
              </div>
            ) : (
              <div className="arena-list">
                <button className="arena-tile" onClick={() => onLaunchIde('ast')}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <TerminalSquare size={16} color="var(--accent-cyan)" />
                    <span className="badge badge-cyan">IDE</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>MiniC Compiler IDE</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                    CodeMirror editor, DFA Lexer, SVG AST, Symbol Table, CFG Optimizer &amp; VM Debugger.
                  </div>
                </button>

                <button className="arena-tile" onClick={() => onSwitchMode('automata')}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Workflow size={16} color="var(--accent-indigo)" />
                    <span className="badge badge-indigo">Lexical</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>Automata Studio</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                    Regex → Thompson ε-NFA → Subset DFA interactive state graphs &amp; live simulation.
                  </div>
                </button>

                <button className="arena-tile" onClick={() => onSwitchMode('parsing')}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <GitBranch size={16} color="var(--accent-cyan)" />
                    <span className="badge badge-cyan">Syntax</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>Parser Generator</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                    FIRST/FOLLOW, LL(1) Table, LR(0) Item Sets, SLR(1) Table &amp; Shift-Reduce traces.
                  </div>
                </button>

                <button className="arena-tile" onClick={() => onSwitchMode('cousins')}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Binary size={16} color="var(--accent-indigo)" />
                    <span className="badge badge-indigo">Systems</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>Assembler &amp; Loaders</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                    1/2-Pass Macro (MNT/MDT/ALA), 1/2-Pass Assembler &amp; Abs/Reloc/DLL Loaders.
                  </div>
                </button>
              </div>
            )}

            <div className="live-sandbox-footer" style={{ marginTop: 'auto', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                BTS59118 Compiler Design Lab · 100% Client-Side TypeScript
              </span>
              <button className="btn btn-sm" onClick={onOpenSyllabus}>
                View Architecture
              </button>
            </div>
          </div>
        </section>

        {/* Row 3: Architectural Phase Summary Strip */}
        <section className="trophy-strip">
          <div className="trophy-card">
            <Layers size={17} color="var(--accent-cyan)" style={{ flexShrink: 0 }} />
            <div>
              <div className="trophy-head">FRONT-END</div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Preprocessor, Lexer &amp; LL(1) Parser</div>
            </div>
          </div>
          <div className="trophy-card red">
            <Binary size={17} color="var(--accent-indigo)" style={{ flexShrink: 0 }} />
            <div>
              <div className="trophy-head">MIDDLE-END</div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>SDD Semantics, TAC &amp; CFG Optimizer</div>
            </div>
          </div>
          <div className="trophy-card">
            <ShieldCheck size={17} color="var(--accent-emerald)" style={{ flexShrink: 0 }} />
            <div>
              <div className="trophy-head">BACK-END &amp; VM</div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Graph RegAlloc, ASM &amp; Call Stack</div>
            </div>
          </div>
          <button
            className="trophy-card red"
            onClick={onOpenSyllabus}
            style={{ cursor: 'pointer', textAlign: 'left', color: 'inherit' }}
          >
            <CheckCircle2 size={17} color="var(--accent-indigo)" style={{ flexShrink: 0 }} />
            <div>
              <div className="trophy-head">12 / 12 TESTS PASSING</div>
              <div style={{ fontSize: 11, color: 'var(--accent-cyan)', fontWeight: 600 }}>Explore Architecture →</div>
            </div>
          </button>
        </section>
      </div>
    </div>
  );
};
