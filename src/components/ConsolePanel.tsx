import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Terminal,
  Trash2,
} from 'lucide-react';
import { CompilerDiagnostic, VmResult } from '../compiler/types';

interface ConsolePanelProps {
  diagnostics: CompilerDiagnostic[];
  vmResult: VmResult | null;
  totalCompileMs: number;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onJumpToLine: (line: number, col: number) => void;
  onSubmitInput: (value: string) => void;
  onClear: () => void;
}

export const ConsolePanel: React.FC<ConsolePanelProps> = ({
  diagnostics,
  vmResult,
  totalCompileMs,
  collapsed,
  onToggleCollapse,
  onJumpToLine,
  onSubmitInput,
  onClear,
}) => {
  const [inputVal, setInputVal] = useState('');

  const handleInputSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputVal.trim()) return;
    onSubmitInput(inputVal);
    setInputVal('');
  };

  const errorCount = diagnostics.filter((d) => d.severity === 'error').length;

  return (
    <div className={`console-drawer ${collapsed ? 'collapsed' : ''}`}>
      <div
        className="panel-header"
        style={{ cursor: 'pointer', userSelect: 'none' }}
        onClick={onToggleCollapse}
        title={collapsed ? 'Expand Output Console' : 'Collapse Output Console'}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Terminal size={13} color="var(--accent-cyan)" />
          Output &amp; Diagnostics
          <span className="badge badge-cyan">{totalCompileMs.toFixed(1)} ms</span>
          {errorCount > 0 ? (
            <span className="badge badge-rose">FOUL • {errorCount} Error(s)</span>
          ) : (
            <span className="badge badge-emerald">GOAL • Build OK</span>
          )}
          {vmResult && (
            <span className="badge badge-amber">{vmResult.cycles} Cycles</span>
          )}
        </span>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }} onClick={(e) => e.stopPropagation()}>
          <button className="btn btn-ghost btn-sm" onClick={onClear} title="Clear Console">
            <Trash2 size={11} />
            Clear
          </button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand Console' : 'Collapse Console'}
            style={{ padding: '3px 6px' }}
          >
            {collapsed ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="console-body">
          {diagnostics.length === 0 ? (
            <div className="console-line" style={{ color: 'var(--accent-emerald)' }}>
              <CheckCircle2 size={14} style={{ marginTop: 2, flexShrink: 0 }} />
              <span>Clean sheet! Compiled with 0 errors. Step through Stages 1–6 on the right to inspect every phase.</span>
            </div>
          ) : (
            diagnostics.map((d, idx) => (
              <div
                key={idx}
                className={`diag-item ${d.severity}`}
                onClick={() => onJumpToLine(d.line, d.col)}
                title="Click to jump to line in editor"
              >
                {d.severity === 'error' ? (
                  <AlertCircle size={14} style={{ marginTop: 1, flexShrink: 0 }} />
                ) : (
                  <AlertTriangle size={14} style={{ marginTop: 1, flexShrink: 0 }} />
                )}
                <span>
                  <strong>[{d.phase.toUpperCase()}]</strong> Line {d.line}:{d.col} — {d.message}
                </span>
              </div>
            ))
          )}

          {vmResult && (
            <div
              style={{
                marginTop: 6,
                paddingTop: 8,
                borderTop: '1px dashed var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
              }}
            >
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                ── VM Stdout ({vmResult.cycles} cycles) ──
              </div>
              {vmResult.output.map((line, i) => (
                <div key={i} className="console-line" style={{ color: 'var(--text-primary)' }}>
                  <span style={{ color: 'var(--accent-cyan)' }}>&gt;</span>
                  <span>{line}</span>
                </div>
              ))}
              {vmResult.error && (
                <div className="diag-item error">
                  <AlertCircle size={14} style={{ flexShrink: 0 }} />
                  <span>{vmResult.error}</span>
                </div>
              )}
              {vmResult.waitingForInput && (
                <form
                  onSubmit={handleInputSubmit}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    marginTop: 4,
                    padding: '6px 8px',
                    background: 'rgba(34, 197, 94, 0.08)',
                    borderRadius: 6,
                    border: '1px solid rgba(34, 197, 94, 0.3)',
                  }}
                >
                  <span style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>
                    {vmResult.inputPrompt || 'Input:'}
                  </span>
                  <input
                    className="text-input"
                    value={inputVal}
                    onChange={(e) => setInputVal(e.target.value)}
                    placeholder="Type value & press Enter"
                    autoFocus
                    style={{ flex: 1 }}
                  />
                  <button className="btn btn-primary btn-sm" type="submit">
                    Send
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
