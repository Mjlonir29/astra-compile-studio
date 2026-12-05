import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Binary,
  Cpu,
  GitBranch,
  GraduationCap,
  Home,
  Moon,
  Play,
  Search,
  Sun,
  TerminalSquare,
  Workflow,
} from 'lucide-react';
import { DEFAULT_EXAMPLES, ExampleFile } from './compiler/examples';
import { compileProgram } from './compiler/pipeline';
import { VmResult } from './compiler/types';
import { runVirtualMachine } from './compiler/vm';
import { CodeEditor, CodeEditorHandle } from './components/CodeEditor';
import { CommandPalette } from './components/CommandPalette';
import { ConsolePanel } from './components/ConsolePanel';
import { EditorFileTabs } from './components/EditorFileTabs';
import { LandingPage } from './components/LandingPage';
import { AstSvgViewer } from './components/inspector/AstSvgViewer';
import { IrOptimizerView } from './components/inspector/IrOptimizerView';
import { PreprocessorLexerView } from './components/inspector/PreprocessorLexerView';
import { StageCoachBar } from './components/inspector/StageCoachBar';
import { SymbolTableView } from './components/inspector/SymbolTableView';
import { TargetRegAllocView } from './components/inspector/TargetRegAllocView';
import { VmDebuggerView } from './components/inspector/VmDebuggerView';
import { AutomataLabView } from './components/labs/AutomataLabView';
import { CousinsWorkbenchView } from './components/labs/CousinsWorkbenchView';
import { ParsingLabView } from './components/labs/ParsingLabView';
import { SyllabusMapModal } from './components/SyllabusMapModal';

const STORAGE_KEY = 'astra_compile_ide_files_v2';
const THEME_KEY = 'astra_compile_theme_v1';

type StudioMode = 'home' | 'ide' | 'automata' | 'parsing' | 'cousins';
type InspectorTab = 'lexer' | 'ast' | 'symbols' | 'ir' | 'codegen' | 'vm';
type ThemeMode = 'aurora' | 'daylight';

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
  const [consoleCollapsed, setConsoleCollapsed] = useState(false);
  const [splitPercent, setSplitPercent] = useState(49);
  const [draggingSplit, setDraggingSplit] = useState(false);
  const [editorFontSize, setEditorFontSize] = useState(13);

  const editorRef = useRef<CodeEditorHandle>(null);
  const panesRef = useRef<HTMLDivElement>(null);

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
      setConsoleCollapsed(false);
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

  useEffect(() => {
    if (!draggingSplit) return;
    const onMove = (e: MouseEvent) => {
      const container = panesRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setSplitPercent(Math.min(68, Math.max(32, pct)));
    };
    const onUp = () => setDraggingSplit(false);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [draggingSplit]);

  const handleResetActiveFile = () => {
    const orig = DEFAULT_EXAMPLES.find((ex) => ex.id === activeFile.id);
    if (!orig) return;
    setFiles((prev) => prev.map((f) => (f.id === orig.id ? { ...orig } : f)));
    handleRun([], orig.code);
  };

  const handleExportReport = () => {
    const lines = [
      `# Compilation Report — ${activeFile.name}`,
      ``,
      `- **Generated by:** AstraCompile Varsity Arena (BTS50114 & BTS59118)`,
      `- **Status:** ${compilation.success ? 'Success (0 errors)' : `${compilation.diagnostics.length} diagnostic(s)`}`,
      `- **Tokens:** ${compilation.lexer.tokens.length}`,
      `- **Symbols:** ${compilation.semantic.symbols.length}`,
      `- **TAC Instructions:** ${compilation.icg.instructions.length} -> ${compilation.optimizer.optimizedInstructions.length} (-${compilation.optimizer.reductionPercent}%)`,
      ``,
      `## Source Code`,
      '```c',
      activeFile.code.trimEnd(),
      '```',
      ``,
      `## Symbol Table`,
      `| Name | Kind | Type | Scope | Offset |`,
      `| :--- | :--- | :--- | :--- | :--- |`,
      ...compilation.semantic.symbols.map(
        (s) => `| ${s.name} | ${s.kind} | ${s.dataType} | ${s.scopeName} | +${s.offset} |`
      ),
      ``,
      `## Optimized Three-Address Code (TAC)`,
      '```text',
      compilation.optimizer.optimizedInstructions.map((i, idx) => `${idx}: ${i.text}`).join('\n'),
      '```',
      ``,
      `## Target Assembly`,
      '```asm',
      compilation.codegen.assemblyText,
      '```',
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeFile.name.replace(/\.[^.]+$/, '')}-compiler-report.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSelectExample = (id: string) => {
    setActiveFileId(id);
    setInputQueue([]);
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
          <button className="brand-btn" onClick={() => setMode('home')} title="Go to Project Overview">
            <div className="brand-logo">
              <Cpu size={16} strokeWidth={2.3} />
            </div>
            <div className="brand-title">
              <span>AstraCompile</span>
              <span className="brand-badge">
                <span className="live-dot" />
                Varsity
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
            Playbook
          </button>
          <button
            className={`mode-btn ${mode === 'ide' ? 'active' : ''}`}
            onClick={() => setMode('ide')}
          >
            <TerminalSquare size={13} />
            Compiler Pitch
          </button>
          <button
            className={`mode-btn ${mode === 'automata' ? 'active' : ''}`}
            onClick={() => setMode('automata')}
          >
            <Workflow size={13} />
            Automata Drill
          </button>
          <button
            className={`mode-btn ${mode === 'parsing' ? 'active' : ''}`}
            onClick={() => setMode('parsing')}
          >
            <GitBranch size={13} />
            Parsing Tactics
          </button>
          <button
            className={`mode-btn ${mode === 'cousins' ? 'active' : ''}`}
            onClick={() => setMode('cousins')}
          >
            <Binary size={13} />
            Assembler
          </button>
        </nav>

        <div className="topbar-actions">
          <button
            className="btn btn-sm"
            onClick={() => setShowPalette(true)}
            title="Quick Jump Command Palette (Ctrl+K)"
          >
            <Search size={12} color="var(--accent-cyan)" />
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

      {/* Active Mode View */}
      {mode === 'home' && (
        <LandingPage
          onLaunchIde={handleLaunchIde}
          onSwitchMode={(next) => setMode(next)}
          onOpenSyllabus={() => setShowSyllabus(true)}
        />
      )}

      {mode === 'ide' && (() => {
        const phaseStatus = (phase: string) =>
          compilation.timings.find((t) => t.phase === phase)?.status ?? 'skipped';
        const dotClass = (st: string) =>
          st === 'ok' ? 'dot-ok' : st === 'error' ? 'dot-error' : 'dot-skipped';

        const origMatch = DEFAULT_EXAMPLES.find((ex) => ex.id === activeFile.id);
        const canReset = !!origMatch && origMatch.code !== activeFile.code;

        return (
          <main className="zen-ide-shell">
            <div ref={panesRef} className="zen-panes-flex">
              <section className="zen-left-pane" style={{ width: `${splitPercent}%` }}>
                <EditorFileTabs
                  files={files}
                  activeId={activeFile.id}
                  activeCode={activeFile.code}
                  fontSize={editorFontSize}
                  canReset={canReset}
                  onChangeFontSize={(delta) => setEditorFontSize((s) => Math.min(18, Math.max(11, s + delta)))}
                  onResetFile={handleResetActiveFile}
                  onSelect={handleSelectExample}
                  onCreate={handleCreateFile}
                  onDelete={handleDeleteFile}
                  onImport={handleImportFile}
                />
                <div className="editor-container" style={{ flex: 1 }}>
                  <CodeEditor
                    ref={editorRef}
                    value={activeFile.code}
                    onChange={handleCodeChange}
                    diagnostics={compilation.diagnostics}
                    theme={theme}
                    fontSize={editorFontSize}
                    onRun={() => handleRun()}
                  />
                </div>
              </section>

              <div
                className={`split-resizer ${draggingSplit ? 'dragging' : ''}`}
                onMouseDown={() => setDraggingSplit(true)}
                title="Drag to resize editor & inspector"
              />

              <section className="zen-right-pane">
                <div className="tabs-bar">
                  <button
                    className={`tab-btn ${inspectorTab === 'lexer' ? 'active' : ''}`}
                    onClick={() => setInspectorTab('lexer')}
                  >
                    <span className={`pipeline-dot ${dotClass(phaseStatus('lexer'))}`} />
                    1. Lexer
                  </button>
                  <button
                    className={`tab-btn ${inspectorTab === 'ast' ? 'active' : ''}`}
                    onClick={() => setInspectorTab('ast')}
                  >
                    <span className={`pipeline-dot ${dotClass(phaseStatus('parser'))}`} />
                    2. AST
                  </button>
                  <button
                    className={`tab-btn ${inspectorTab === 'symbols' ? 'active' : ''}`}
                    onClick={() => setInspectorTab('symbols')}
                  >
                    <span className={`pipeline-dot ${dotClass(phaseStatus('semantic'))}`} />
                    3. Symbols
                  </button>
                  <button
                    className={`tab-btn ${inspectorTab === 'ir' ? 'active' : ''}`}
                    onClick={() => setInspectorTab('ir')}
                  >
                    <span className={`pipeline-dot ${dotClass(phaseStatus('optimizer'))}`} />
                    4. IR &amp; CFG
                  </button>
                  <button
                    className={`tab-btn ${inspectorTab === 'codegen' ? 'active' : ''}`}
                    onClick={() => setInspectorTab('codegen')}
                  >
                    <span className={`pipeline-dot ${dotClass(phaseStatus('codegen'))}`} />
                    5. Codegen
                  </button>
                  <button
                    className={`tab-btn ${inspectorTab === 'vm' ? 'active' : ''}`}
                    onClick={() => setInspectorTab('vm')}
                  >
                    <span
                      className={`pipeline-dot ${
                        vmResult && !vmResult.error ? 'dot-ok' : vmResult?.error ? 'dot-error' : 'dot-skipped'
                      }`}
                    />
                    6. Debugger
                  </button>
                </div>

                <div className="inspector-body" key={inspectorTab}>
                  <StageCoachBar
                    activeTab={inspectorTab}
                    onSelectTab={setInspectorTab}
                    onExportReport={handleExportReport}
                  />
                  {inspectorTab === 'lexer' && <PreprocessorLexerView result={compilation} />}
                  {inspectorTab === 'ast' && <AstSvgViewer result={compilation} />}
                  {inspectorTab === 'symbols' && <SymbolTableView result={compilation} />}
                  {inspectorTab === 'ir' && <IrOptimizerView result={compilation} />}
                  {inspectorTab === 'codegen' && <TargetRegAllocView result={compilation} />}
                  {inspectorTab === 'vm' && <VmDebuggerView vmResult={vmResult} />}
                </div>
              </section>
            </div>

            <ConsolePanel
              diagnostics={compilation.diagnostics}
              vmResult={vmResult}
              totalCompileMs={totalCompileMs}
              collapsed={consoleCollapsed}
              onToggleCollapse={() => setConsoleCollapsed((c) => !c)}
              onJumpToLine={(line, col) => editorRef.current?.jumpTo(line, col)}
              onSubmitInput={handleSubmitInput}
              onClear={() => setVmResult(null)}
            />
          </main>
        );
      })()}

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
