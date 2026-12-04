import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Binary,
  BookOpen,
  CheckCircle2,
  Flame,
  GitBranch,
  GraduationCap,
  Layers,
  Play,
  ShieldCheck,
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

const STARTING_XI = [
  { num: '01', name: 'Preprocessor', study: '#define & #ifdef', sportRole: 'Warmup', tab: 'lexer' },
  { num: '02', name: 'DFA Lexer', study: 'Tokens & Comments', sportRole: 'Scout', tab: 'lexer' },
  { num: '03', name: 'LL(1) Parser', study: 'BNF & SVG AST', sportRole: 'Playmaker', tab: 'ast' },
  { num: '04', name: 'Semantic', study: 'Symbol Table & SDD', sportRole: 'Referee', tab: 'symbols' },
  { num: '05', name: 'IR Generator', study: 'TAC, Quads & Triples', sportRole: 'Tactician', tab: 'ir' },
  { num: '06', name: 'Optimizer', study: 'Folding, DCE & CFG', sportRole: 'Coach', tab: 'ir' },
  { num: '07', name: 'Codegen', study: 'RegAlloc & ASM', sportRole: 'Striker', tab: 'codegen' },
  { num: '08', name: 'Virtual Machine', study: 'Call Stack Replay', sportRole: 'Replay', tab: 'vm' },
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
        {/* Top Broadcast Matchday Strip */}
        <div className="scoreboard-strip">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              className="varsity-tag"
              style={{
                background: 'rgba(239, 68, 68, 0.2)',
                color: 'var(--accent-indigo)',
                border: '1px solid rgba(239, 68, 68, 0.38)',
              }}
            >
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

        {/* Row 1: Editorial Hero + Tactical Chalkboard Pitch */}
        <section className="hero-banner">
          <div>
            <div className="hero-eyebrow">
              <GraduationCap size={14} />
              Brainware University • B.Tech CSE (Sem V) • Varsity Edition
            </div>

            <h1 className="hero-title">
              Study Playbook ×{' '}
              <span className="brand-gradient">Championship Compiler Arena</span>
            </h1>

            <p className="hero-subtitle" style={{ marginBottom: 18 }}>
              Master compiler design like a tactical match. Write <strong>MiniC</strong> programs, sprint
              through all 8 compilation stages in milliseconds, inspect AST &amp; NFA/DFA formations, and
              run 1/2-pass assemblers &amp; loaders right on the pitch.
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

            <div className="quick-steps-strip">
              <span className="quick-step-pill">
                <strong style={{ color: 'var(--accent-cyan)' }}>1.</strong> Pick or write MiniC
              </span>
              <ArrowRight size={12} color="var(--text-muted)" />
              <span className="quick-step-pill">
                <strong style={{ color: 'var(--accent-indigo)' }}>2.</strong> Click Kick Off
              </span>
              <ArrowRight size={12} color="var(--text-muted)" />
              <span className="quick-step-pill">
                <strong style={{ color: 'var(--accent-amber)' }}>3.</strong> Step Stages 1–6
              </span>
            </div>
          </div>

          {/* Right: Dual-Sport Tactical Chalkboard & Live Scoreboard */}
          <div className="tactical-pitch-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 13, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--accent-cyan)' }}>
                Tactical Pitch Telemetry
              </span>
              <span className={`varsity-tag ${liveRun.compiled.success ? 'badge-cyan' : 'badge-indigo'}`}>
                {liveRun.compiled.success ? 'CLEAN SHEET ✓' : 'FOUL / ERROR ✕'}
              </span>
            </div>

            <svg width="100%" height="96" viewBox="0 0 540 96" preserveAspectRatio="xMidYMid meet">
              {/* Outer Pitch Touchline */}
              <rect x="4" y="6" width="532" height="84" rx="10" fill="none" stroke="rgba(34, 197, 94, 0.28)" strokeWidth="1.4" />
              <line x1="270" y1="6" x2="270" y2="90" stroke="rgba(34, 197, 94, 0.28)" strokeWidth="1.4" strokeDasharray="4 4" />
              <circle cx="270" cy="48" r="24" fill="none" stroke="rgba(34, 197, 94, 0.24)" strokeWidth="1.4" />

              {/* Pass Trajectories */}
              <path d="M 38 68 Q 155 8 268 56" fill="none" stroke="rgba(34, 197, 94, 0.35)" strokeWidth="1.5" strokeDasharray="3 4" />
              <path d="M 500 62 Q 390 6 280 52" fill="none" stroke="rgba(239, 68, 68, 0.36)" strokeWidth="1.5" strokeDasharray="3 4" />

              {/* Study Pass Nodes */}
              <text x="86" y="82" fill="var(--accent-cyan)" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">LEX</text>
              <text x="162" y="82" fill="var(--accent-cyan)" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">PARSE</text>
              <text x="348" y="82" fill="var(--accent-indigo)" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">OPT</text>
              <text x="416" y="82" fill="var(--accent-indigo)" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">CODEGEN</text>

              {/* Left: Football Goal & Animated Ball */}
              <rect x="12" y="28" width="22" height="40" rx="3" fill="none" stroke="var(--accent-cyan)" strokeWidth="2" />
              <line x1="18" y1="28" x2="18" y2="68" stroke="rgba(34,197,94,0.35)" strokeWidth="1" />
              <line x1="24" y1="28" x2="24" y2="68" stroke="rgba(34,197,94,0.35)" strokeWidth="1" />
              <g className="football-anim">
                <circle cx="36" cy="60" r="8.5" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.4" />
                <polygon points="36,55 40,58 38.5,62.5 33.5,62.5 32,58" fill="#0f172a" />
              </g>

              {/* Center Result Pill */}
              <g transform="translate(270, 48)">
                <rect
                  x="-64"
                  y="-14"
                  width="128"
                  height="28"
                  rx="14"
                  fill={liveRun.compiled.success ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.24)'}
                  stroke={liveRun.compiled.success ? 'var(--accent-cyan)' : 'var(--accent-indigo)'}
                  strokeWidth="1.6"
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
              <g transform="translate(506, 32)">
                <line x1="0" y1="4" x2="0" y2="34" stroke="var(--accent-amber)" strokeWidth="2" />
                <line x1="6" y1="4" x2="6" y2="34" stroke="var(--accent-amber)" strokeWidth="2" />
                <line x1="12" y1="4" x2="12" y2="34" stroke="var(--accent-amber)" strokeWidth="2" />
                <line x1="-1" y1="4" x2="13" y2="4" stroke="#f8fafc" strokeWidth="1.8" />
              </g>
              <g transform="translate(492, 28)">
                <g className="cricket-bat-anim">
                  <rect x="-2" y="0" width="4" height="12" rx="1.5" fill="#ef4444" />
                  <rect x="-4" y="12" width="8" height="24" rx="2.5" fill="#f59e0b" stroke="#78350f" strokeWidth="1" />
                </g>
              </g>
              <g className="cricket-ball-anim">
                <circle cx="484" cy="58" r="7.5" fill="#dc2626" stroke="#fecaca" strokeWidth="1.2" />
                <line x1="479" y1="55" x2="489" y2="61" stroke="#fef2f2" strokeWidth="1.2" strokeDasharray="2 1.5" />
              </g>
            </svg>

            <div className="hero-metrics" style={{ marginTop: 10 }}>
              <div className="metric-box">
                <div className="metric-val">{liveRun.totalMs.toFixed(1)}ms</div>
                <div className="metric-lbl">Strike Rate</div>
              </div>
              <div className="metric-box red-top">
                <div className="metric-val">{liveRun.compiled.lexer.tokens.length}</div>
                <div className="metric-lbl">Tokens</div>
              </div>
              <div className="metric-box">
                <div className="metric-val">-{liveRun.compiled.optimizer.reductionPercent}%</div>
                <div className="metric-lbl">IR Saved</div>
              </div>
              <div className="metric-box red-top">
                <div className="metric-val">8 / 8</div>
                <div className="metric-lbl">Lineup</div>
              </div>
            </div>
          </div>
        </section>

        {/* Row 2: Asymmetric Bento Split — Live Pitch Sandbox + Tactical Locker-Room Board */}
        <section className="bento-split">
          {/* Left: Live Pitch Sandbox */}
          <div className="live-playground" style={{ display: 'flex', flexDirection: 'column' }}>
            <div className="live-playground-bar">
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <Flame size={15} color="var(--accent-indigo)" />
                <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15, letterSpacing: '0.02em', textTransform: 'uppercase' }}>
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
                flex: 1,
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

              <pre className="code-block" style={{ maxHeight: 82, fontSize: 11 }}>
                {liveRun.vm
                  ? liveRun.vm.output.join('\n') || '(no stdout)'
                  : liveRun.compiled.diagnostics.map((d) => `[${d.phase}] L${d.line}: ${d.message}`).join('\n')}
              </pre>
            </div>
          </div>

          {/* Right: Tabbed Tactical Locker-Room Board */}
          <div className="tactical-board">
            <div className="live-playground-bar">
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <Trophy size={15} color="var(--accent-amber)" />
                <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15, letterSpacing: '0.02em', textTransform: 'uppercase' }}>
                  Varsity Tactical Board
                </span>
              </div>
              <div className="segmented-group" style={{ padding: 2 }}>
                <button
                  className={`btn btn-sm ${boardTab === 'formation' ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setBoardTab('formation')}
                >
                  8-Stage Lineup
                </button>
                <button
                  className={`btn btn-sm ${boardTab === 'arenas' ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setBoardTab('arenas')}
                >
                  Training Grounds (4 Labs)
                </button>
              </div>
            </div>

            {boardTab === 'formation' ? (
              <div className="formation-grid">
                {STARTING_XI.map((st, idx) => (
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
                        {st.num} • {st.sportRole.toUpperCase()}
                      </div>
                      <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15 }}>
                        {st.name}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{st.study}</div>
                    </div>
                    <ArrowRight size={14} color="var(--text-muted)" />
                  </button>
                ))}
              </div>
            ) : (
              <div className="arena-list">
                <button className="arena-tile" onClick={() => onLaunchIde('ast')}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <TerminalSquare size={17} color="var(--accent-cyan)" />
                    <span className="badge badge-cyan">IDE</span>
                  </div>
                  <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15 }}>
                    Compiler Pitch
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                    CodeMirror editor, DFA Lexer, SVG AST, Symbol Table, CFG Optimizer &amp; VM Debugger.
                  </div>
                </button>

                <button className="arena-tile" onClick={() => onSwitchMode('automata')}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Workflow size={17} color="var(--accent-indigo)" />
                    <span className="badge badge-indigo">M2 / Lab M3</span>
                  </div>
                  <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15 }}>
                    Automata Drill
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                    Regex → Thompson ε-NFA → Subset DFA interactive state graphs &amp; live simulation.
                  </div>
                </button>

                <button className="arena-tile" onClick={() => onSwitchMode('parsing')}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <GitBranch size={17} color="var(--accent-cyan)" />
                    <span className="badge badge-cyan">M3 / Lab M5</span>
                  </div>
                  <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15 }}>
                    Parsing Tactics
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                    FIRST/FOLLOW, LL(1) Table, LR(0) Item Sets, SLR(1) Table &amp; Shift-Reduce traces.
                  </div>
                </button>

                <button className="arena-tile" onClick={() => onSwitchMode('cousins')}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Binary size={17} color="var(--accent-indigo)" />
                    <span className="badge badge-indigo">Lab M1 &amp; M2</span>
                  </div>
                  <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15 }}>
                    Assembler &amp; Loaders
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                    1/2-Pass Macro (MNT/MDT/ALA), 1/2-Pass Assembler &amp; Abs/Reloc/DLL Loaders.
                  </div>
                </button>
              </div>
            )}

            <div
              style={{
                marginTop: 'auto',
                padding: '10px 14px',
                borderTop: '1px solid var(--border-subtle)',
                background: 'var(--bg-elevated)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: 11.5,
                color: 'var(--text-secondary)',
              }}
            >
              <span>All 4 Training Grounds ready for live college demo</span>
              <button className="btn btn-sm" onClick={onOpenSyllabus}>
                View CO1–CO5 Matrix
              </button>
            </div>
          </div>
        </section>

        {/* Row 3: Clean 4-Card Academic Trophy Strip */}
        <section className="trophy-strip">
          <div className="trophy-card">
            <Layers size={18} color="var(--accent-cyan)" style={{ flexShrink: 0 }} />
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14.5 }}>
                THEORY: BTS50114
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Modules I–V Fully Integrated</div>
            </div>
          </div>
          <div className="trophy-card">
            <Binary size={18} color="var(--accent-indigo)" style={{ flexShrink: 0 }} />
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14.5 }}>
                LAB: BTS59118
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Assembler, Macro, NFA/DFA, Parser</div>
            </div>
          </div>
          <div className="trophy-card">
            <ShieldCheck size={18} color="var(--accent-emerald)" style={{ flexShrink: 0 }} />
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14.5 }}>
                12 / 12 TESTS PASSING
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Verified Compiler &amp; Lab Engines</div>
            </div>
          </div>
          <button
            className="trophy-card"
            onClick={onOpenSyllabus}
            style={{ cursor: 'pointer', textAlign: 'left', color: 'inherit' }}
          >
            <CheckCircle2 size={18} color="var(--accent-amber)" style={{ flexShrink: 0 }} />
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14.5 }}>
                VIVA PLAYBOOK READY
              </div>
              <div style={{ fontSize: 11, color: 'var(--accent-cyan)' }}>Launch 1-Click Tour →</div>
            </div>
          </button>
        </section>
      </div>
    </div>
  );
};
