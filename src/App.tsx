import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Binary,
  ChevronRight,
  Cpu,
  GitBranch,
  GraduationCap,
  Home,
  Layers,
  Moon,
  PanelLeft,
  Play,
  Search,
  Sparkles,
  Sun,
  Table2,
  TerminalSquare,
  Workflow,
} from 'lucide-react';
import { DEFAULT_EXAMPLES, ExampleFile } from './compiler/examples';
import { compileProgram } from './compiler/pipeline';
import { CompilerPhaseId, VmResult } from './compiler/types';
import { runVirtualMachine } from './compiler/vm';
import { CodeEditor, CodeEditorHandle } from './components/CodeEditor';
import { CommandPalette } from './components/CommandPalette';
import { ConsolePanel } from './components/ConsolePanel';
import { FileExplorer } from './components/FileExplorer';
import { LandingPage } from './components/LandingPage';
import { AstSvgViewer } from './components/inspector/AstSvgViewer';
import { IrOptimizerView } from './components/inspector/IrOptimizerView';
import { PreprocessorLexerView } from './components/inspector/PreprocessorLexerView';
import { SymbolTableView } from './components/inspector/SymbolTableView';
import { TargetRegAllocView } from './components/inspector/TargetRegAllocView';
import { VmDebuggerView } from './components/inspector/VmDebuggerView';
import { AutomataLabView } from './components/labs/AutomataLabView';
import { CousinsWorkbenchView } from './components/labs/CousinsWorkbenchView';
import { ParsingLabView } from './components/labs/ParsingLabView';
import { SyllabusMapModal } from './components/SyllabusMapModal';

const STORAGE_KEY = 'astra_compile_ide_files_v1';
const THEME_KEY = 'astra_compile_theme_v1';

type StudioMode = 'home' | 'ide' | 'automata' | 'parsing' | 'cousins';
type InspectorTab = 'lexer' | 'ast' | 'symbols' | 'ir' | 'codegen' | 'vm';
type ThemeMode = 'aurora' | 'daylight';

const PHASE_TO_TAB: Record<CompilerPhaseId, InspectorTab> = {
  preprocessor: 'lexer',
  lexer: 'lexer',
  parser: 'ast',
  semantic: 'symbols',
  icg: 'ir',
  optimizer: 'ir',
  codegen: 'codegen',
  vm: 'vm',
};

const SHORT_PHASE_LABELS: Record<CompilerPhaseId, string> = {
  preprocessor: 'Preprocess',
  lexer: 'Lexer',
  parser: 'Parser',
  semantic: 'Semantic',
  icg: 'ICG',
  optimizer: 'Optimize',
  codegen: 'Codegen',
  vm: 'VM',
};

export function App() {
  const [files, setFiles] = useState<ExampleFile[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_EXAMPLES;
  });

  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'daylight' || saved === 'aurora') return saved;
    } catch {
      // ignore
    }
    return 'aurora';
  });

  const [activeFileId, setActiveFileId] = useState<string>(() => files[0]?.id ?? DEFAULT_EXAMPLES[0].id);
  const [mode, setMode] = useState<StudioMode>('home');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('ast');
  const [vmResult, setVmResult] = useState<VmResult | null>(null);
  const [inputQueue, setInputQueue] = useState<string[]>([]);
  const [showSyllabus, setShowSyllabus] = useState(false);
  const [showPalette, setShowPalette] = useState(false);
  const [showSidebar, setShowSidebar] = useState(true);
  const [sweepKey, setSweepKey] = useState(1);

  const editorRef = useRef<CodeEditorHandle>(null);

  const activeFile = useMemo(
    () => files.find((f) => f.id === activeFileId) ?? files[0],
    [files, activeFileId]
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowPalette((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(files));
    } catch {
      // ignore quota errors
    }
  }, [files]);

  const compilation = useMemo(() => compileProgram(activeFile.code), [activeFile.code]);

  const totalCompileMs = useMemo(
    () => compilation.timings.reduce((acc, t) => acc + t.durationMs, 0),
    [compilation.timings]
  );

  const handleCodeChange = useCallback(
    (newCode: string) => {
      setFiles((prev) => prev.map((f) => (f.id === activeFile.id ? { ...f, code: newCode } : f)));
    },
    [activeFile.id]
  );

  const handleRun = useCallback(
    (overrideInputs?: string[], overrideCode?: string) => {
      setSweepKey((k) => k + 1);
      const sourceToRun = overrideCode ?? activeFile.code;
      const fresh = compileProgram(sourceToRun);
      if (!fresh.success) {
        setVmResult(null);
        return;
      }
      const queue = overrideInputs ?? [];
      if (!overrideInputs) setInputQueue([]);
      const res = runVirtualMachine(fresh.optimizer.optimizedInstructions, queue);
      setVmResult(res);
    },
    [activeFile.code]
  );

  useEffect(() => {
    handleRun([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmitInput = (val: string) => {
    const nextQueue = [...inputQueue, val];
    setInputQueue(nextQueue);
    handleRun(nextQueue);
  };

  const handleCreateFile = (name: string) => {
    const id = `${name}_${Date.now()}`;
    const template = `// New MiniC program: ${name}\nint main() {\n    print("Hello from ${name}!");\n    return 0;\n}\n`;
    setFiles((prev) => [...prev, { id, name, title: name, subtitle: 'Custom file', code: template }]);
    setActiveFileId(id);
    setVmResult(null);
  };

  const handleDeleteFile = (id: string) => {
    setFiles((prev) => {
      const next = prev.filter((f) => f.id !== id);
      if (activeFileId === id && next.length > 0) setActiveFileId(next[0].id);
      return next;
    });
  };

  const handleImportFile = (name: string, content: string) => {
    const id = `${name}_${Date.now()}`;
    setFiles((prev) => [...prev, { id, name, title: name, subtitle: 'Imported file', code: content }]);
    setActiveFileId(id);
    setVmResult(null);
  };

  const handleSelectExample = (id: string) => {
    setActiveFileId(id);
    setInputQueue([]);
    setSweepKey((k) => k + 1);
    const target = files.find((f) => f.id === id);
    if (target) {
      const fresh = compileProgram(target.code);
      if (fresh.success && !target.code.includes('input(')) {
        setVmResult(runVirtualMachine(fresh.optimizer.optimizedInstructions, []));
      } else {
        setVmResult(null);
      }
    }
  };

  const handleLaunchIde = (tab?: string, exampleId?: string, customCode?: string) => {
    setMode('ide');
    if (tab) setInspectorTab(tab as InspectorTab);
    if (exampleId) {
      handleSelectExample(exampleId);
    } else if (customCode !== undefined) {
      const sandboxId = 'sandbox.mc';
      setFiles((prev) => {
        const exists = prev.some((f) => f.id === sandboxId);
        if (exists) {
          return prev.map((f) => (f.id === sandboxId ? { ...f, code: customCode } : f));
        }
        return [
          ...prev,
          { id: sandboxId, name: 'sandbox.mc', title: 'Live Sandbox', subtitle: 'From Overview Sandbox', code: customCode },
        ];
      });
      setActiveFileId(sandboxId);
      handleRun([], customCode);
    } else {
      handleRun([]);
    }
  };

  return (
    <div className="studio-shell">
      {/* Topbar */}
      <header className="topbar">
        <div className="brand">
          {mode === 'ide' && (
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setShowSidebar((v) => !v)}
              title="Toggle File Explorer"
              style={{ padding: '5px 6px' }}
            >
              <PanelLeft size={15} />
            </button>
          )}
          <button className="brand-btn" onClick={() => setMode('home')} title="Go to Project Overview">
            <div className="brand-logo">
              <Cpu size={16} strokeWidth={2.3} />
            </div>
            <div className="brand-title">
              <span className="brand-gradient">AstraCompile</span>
              <span className="brand-badge">
                <span className="live-dot" />
                Arena IDE
              </span>
            </div>
          </button>
        </div>

        <nav className="mode-switcher">
          <button
            className={`mode-btn ${mode === 'home' ? 'active' : ''}`}
            onClick={() => setMode('home')}
          >
            <Home size={13} />
            Overview
          </button>
          <button
            className={`mode-btn ${mode === 'ide' ? 'active' : ''}`}
            onClick={() => setMode('ide')}
          >
            <TerminalSquare size={13} />
            Compiler IDE
          </button>
          <button
            className={`mode-btn ${mode === 'automata' ? 'active' : ''}`}
            onClick={() => setMode('automata')}
          >
            <Workflow size={13} />
            Automata Lab
          </button>
          <button
            className={`mode-btn ${mode === 'parsing' ? 'active' : ''}`}
            onClick={() => setMode('parsing')}
          >
            <GitBranch size={13} />
            Parsing Lab
          </button>
          <button
            className={`mode-btn ${mode === 'cousins' ? 'active' : ''}`}
            onClick={() => setMode('cousins')}
          >
            <Binary size={13} />
            Assembler &amp; Loaders
          </button>
        </nav>

        <div className="topbar-actions">
          <button
            className="btn btn-sm"
            onClick={() => setShowPalette(true)}
            title="Quick Jump Command Palette (Ctrl+K)"
          >
            <Search size={12} color="var(--accent-cyan)" />
            Quick Jump
            <span className="kbd-chip">Ctrl+K</span>
          </button>

          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setTheme((t) => (t === 'aurora' ? 'daylight' : 'aurora'))}
            title={theme === 'aurora' ? 'Switch to Formal Light Theme' : 'Switch to Formal Dark Theme'}
            style={{ padding: '6px 8px' }}
          >
            {theme === 'aurora' ? <Sun size={14} color="var(--accent-amber)" /> : <Moon size={14} color="var(--accent-indigo)" />}
          </button>

          <button className="btn" onClick={() => setShowSyllabus(true)}>
            <GraduationCap size={14} color="var(--accent-cyan)" />
            Syllabus
          </button>

          {mode === 'ide' && (
            <button className="btn btn-primary" onClick={() => handleRun()} title="Compile & Execute (Ctrl+Enter)">
              <Play size={12} fill="currentColor" />
              Kick Off
            </button>
          )}
        </div>
      </header>

      {/* Animated Compilation Pipeline Strip */}
      {mode === 'ide' && (
        <div className="pipeline-bar" key={sweepKey}>
          {compilation.timings.map((t, idx) => {
            const targetTab = PHASE_TO_TAB[t.phase];
            return (
              <React.Fragment key={t.phase}>
                <button
                  className={`pipeline-step sweep ${inspectorTab === targetTab ? 'active' : ''}`}
                  style={{ '--step-i': idx } as React.CSSProperties}
                  onClick={() => setInspectorTab(targetTab)}
                  title={`${t.label} (${t.durationMs.toFixed(1)} ms)`}
                >
                  <span
                    className={`pipeline-dot ${
                      t.status === 'ok' ? 'dot-ok' : t.status === 'error' ? 'dot-error' : 'dot-skipped'
                    }`}
                  />
                  <span>{SHORT_PHASE_LABELS[t.phase]}</span>
                </button>
                {idx < compilation.timings.length - 1 && (
                  <ChevronRight size={11} className="pipeline-arrow" />
                )}
              </React.Fragment>
            );
          })}
          <ChevronRight size={11} className="pipeline-arrow" />
          <button
            className={`pipeline-step sweep ${inspectorTab === 'vm' ? 'active' : ''}`}
            style={{ '--step-i': compilation.timings.length } as React.CSSProperties}
            onClick={() => setInspectorTab('vm')}
          >
            <span
              className={`pipeline-dot ${
                vmResult && !vmResult.error ? 'dot-ok' : vmResult?.error ? 'dot-error' : 'dot-skipped'
              }`}
            />
            <span>VM Stack</span>
            {vmResult && <span className="pipeline-time">{vmResult.cycles}c</span>}
          </button>
        </div>
      )}

      {/* Active Mode View */}
      {mode === 'home' && (
        <LandingPage
          onLaunchIde={handleLaunchIde}
          onSwitchMode={(next) => setMode(next)}
          onOpenSyllabus={() => setShowSyllabus(true)}
        />
      )}

      {mode === 'ide' && (
        <main className={`ide-workspace ${showSidebar ? '' : 'no-sidebar'}`}>
          {showSidebar && (
            <FileExplorer
              files={files}
              activeId={activeFile.id}
              activeCode={activeFile.code}
              onSelect={handleSelectExample}
              onCreate={handleCreateFile}
              onDelete={handleDeleteFile}
              onImport={handleImportFile}
            />
          )}

          <section className="center-column">
            <div className="editor-container">
              <div className="panel-header">
                <span style={{ whiteSpace: 'nowrap' }}>{activeFile.name}</span>
                <span
                  style={{
                    fontSize: 10.5,
                    color: 'var(--text-muted)',
                    textTransform: 'none',
                    fontFamily: 'var(--font-mono)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    marginLeft: 12,
                  }}
                >
                  Ctrl+Enter • {activeFile.subtitle}
                </span>
              </div>
              <CodeEditor
                ref={editorRef}
                value={activeFile.code}
                onChange={handleCodeChange}
                diagnostics={compilation.diagnostics}
                theme={theme}
                onRun={() => handleRun()}
              />
            </div>

            <ConsolePanel
              diagnostics={compilation.diagnostics}
              vmResult={vmResult}
              totalCompileMs={totalCompileMs}
              onJumpToLine={(line, col) => editorRef.current?.jumpTo(line, col)}
              onSubmitInput={handleSubmitInput}
              onClear={() => setVmResult(null)}
            />
          </section>

          <section className="inspector-column">
            <div className="tabs-bar">
              <button
                className={`tab-btn ${inspectorTab === 'lexer' ? 'active' : ''}`}
                onClick={() => setInspectorTab('lexer')}
              >
                <Sparkles size={12} />
                Lexer
              </button>
              <button
                className={`tab-btn ${inspectorTab === 'ast' ? 'active' : ''}`}
                onClick={() => setInspectorTab('ast')}
              >
                <GitBranch size={12} />
                AST
              </button>
              <button
                className={`tab-btn ${inspectorTab === 'symbols' ? 'active' : ''}`}
                onClick={() => setInspectorTab('symbols')}
              >
                <Table2 size={12} />
                Symbols
              </button>
              <button
                className={`tab-btn ${inspectorTab === 'ir' ? 'active' : ''}`}
                onClick={() => setInspectorTab('ir')}
              >
                <Layers size={12} />
                IR &amp; CFG
              </button>
              <button
                className={`tab-btn ${inspectorTab === 'codegen' ? 'active' : ''}`}
                onClick={() => setInspectorTab('codegen')}
              >
                <Cpu size={12} />
                Codegen
              </button>
              <button
                className={`tab-btn ${inspectorTab === 'vm' ? 'active' : ''}`}
                onClick={() => setInspectorTab('vm')}
              >
                <Activity size={12} />
                Debugger
              </button>
            </div>

            <div className="inspector-body" key={inspectorTab}>
              {inspectorTab === 'lexer' && <PreprocessorLexerView result={compilation} />}
              {inspectorTab === 'ast' && <AstSvgViewer result={compilation} />}
              {inspectorTab === 'symbols' && <SymbolTableView result={compilation} />}
              {inspectorTab === 'ir' && <IrOptimizerView result={compilation} />}
              {inspectorTab === 'codegen' && <TargetRegAllocView result={compilation} />}
              {inspectorTab === 'vm' && <VmDebuggerView vmResult={vmResult} />}
            </div>
          </section>
        </main>
      )}

      {mode === 'automata' && <AutomataLabView />}
      {mode === 'parsing' && <ParsingLabView />}
      {mode === 'cousins' && <CousinsWorkbenchView />}

      {/* Subtle Academic Status Footer */}
      <footer className="status-footer">
        <span>Mini IDE with Compiler Integration • B.Tech CSE Sem V (BTS50114 / BTS59118)</span>
        <span>
          {compilation.success
            ? `Ready • ${compilation.lexer.tokens.length} tokens • ${compilation.optimizer.optimizedInstructions.length} TAC`
            : `${compilation.diagnostics.length} diagnostic(s)`}
        </span>
      </footer>

      {showSyllabus && (
        <SyllabusMapModal
          onClose={() => setShowSyllabus(false)}
          onNavigate={(nextMode, nextTab, exampleId) => {
            setMode(nextMode);
            if (exampleId) {
              handleSelectExample(exampleId);
            }
            if (nextTab) setInspectorTab(nextTab as InspectorTab);
          }}
        />
      )}

      {showPalette && (
        <CommandPalette
          files={files}
          onClose={() => setShowPalette(false)}
          onSelectFile={handleSelectExample}
          onSwitchMode={(nextMode, nextTab) => {
            setMode(nextMode);
            if (nextTab) setInspectorTab(nextTab as InspectorTab);
          }}
          onToggleTheme={() => setTheme((t) => (t === 'aurora' ? 'daylight' : 'aurora'))}
          onOpenSyllabus={() => setShowSyllabus(true)}
        />
      )}
    </div>
  );
}

export default App;
