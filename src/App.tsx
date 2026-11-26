import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Binary,
  BookOpen,
  ChevronRight,
  Cpu,
  GitBranch,
  Layers,
  PanelLeft,
  Play,
  Sparkles,
  Table2,
  TerminalSquare,
  Workflow,
} from 'lucide-react';
import { DEFAULT_EXAMPLES, ExampleFile } from './compiler/examples';
import { compileProgram } from './compiler/pipeline';
import { CompilerPhaseId, VmResult } from './compiler/types';
import { runVirtualMachine } from './compiler/vm';
import { CodeEditor, CodeEditorHandle } from './components/CodeEditor';
import { ConsolePanel } from './components/ConsolePanel';
import { FileExplorer } from './components/FileExplorer';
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

type StudioMode = 'ide' | 'automata' | 'parsing' | 'cousins';
type InspectorTab = 'lexer' | 'ast' | 'symbols' | 'ir' | 'codegen' | 'vm';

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

  const [activeFileId, setActiveFileId] = useState<string>(() => files[0]?.id ?? DEFAULT_EXAMPLES[0].id);
  const [mode, setMode] = useState<StudioMode>('ide');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('ast');
  const [vmResult, setVmResult] = useState<VmResult | null>(null);
  const [inputQueue, setInputQueue] = useState<string[]>([]);
  const [showSyllabus, setShowSyllabus] = useState(false);
  const [showSidebar, setShowSidebar] = useState(true);

  const editorRef = useRef<CodeEditorHandle>(null);

  const activeFile = useMemo(
    () => files.find((f) => f.id === activeFileId) ?? files[0],
    [files, activeFileId]
  );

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
    (overrideInputs?: string[]) => {
      const fresh = compileProgram(activeFile.code);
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

  return (
    <div className="studio-shell">
      {/* Clean Minimal Topbar */}
      <header className="topbar">
        <div className="brand">
          {mode === 'ide' && (
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setShowSidebar((v) => !v)}
              title="Toggle File Explorer"
              style={{ padding: '4px 6px' }}
            >
              <PanelLeft size={15} />
            </button>
          )}
          <div className="brand-logo">
            <Cpu size={15} strokeWidth={2.4} />
          </div>
          <div className="brand-title">
            AstraCompile
            <span className="brand-badge">Studio</span>
          </div>
        </div>

        <nav className="mode-switcher">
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
            Assembler & Loaders
          </button>
        </nav>

        <div className="topbar-actions">
          <button className="btn btn-ghost" onClick={() => setShowSyllabus(true)}>
            <BookOpen size={13} color="var(--accent-amber)" />
            Syllabus
          </button>
          {mode === 'ide' && (
            <>
              <select
                className="select-input"
                value={activeFile.id}
                onChange={(e) => handleSelectExample(e.target.value)}
                title="Switch Example / File"
                style={{ maxWidth: 190 }}
              >
                {files.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} — {f.title}
                  </option>
                ))}
              </select>
              <button className="btn btn-primary" onClick={() => handleRun()} title="Compile & Execute (Ctrl+Enter)">
                <Play size={12} fill="currentColor" />
                Run
              </button>
            </>
          )}
        </div>
      </header>

      {/* Whisper-quiet Pipeline Breadcrumb Strip */}
      {mode === 'ide' && (
        <div className="pipeline-bar">
          {compilation.timings.map((t, idx) => {
            const targetTab = PHASE_TO_TAB[t.phase];
            return (
              <React.Fragment key={t.phase}>
                <button
                  className={`pipeline-step ${inspectorTab === targetTab ? 'active' : ''}`}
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
            className={`pipeline-step ${inspectorTab === 'vm' ? 'active' : ''}`}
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

      {/* Main Content */}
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
                <span>{activeFile.name}</span>
                <span style={{ fontSize: 10.5, color: 'var(--text-muted)', textTransform: 'none' }}>
                  Ctrl+Enter to run
                </span>
              </div>
              <CodeEditor
                ref={editorRef}
                value={activeFile.code}
                onChange={handleCodeChange}
                diagnostics={compilation.diagnostics}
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
                IR & CFG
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

            <div className="inspector-body">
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

      {showSyllabus && (
        <SyllabusMapModal
          onClose={() => setShowSyllabus(false)}
          onNavigate={(nextMode, nextTab) => {
            setMode(nextMode);
            if (nextTab) setInspectorTab(nextTab as InspectorTab);
          }}
        />
      )}
    </div>
  );
}

export default App;
