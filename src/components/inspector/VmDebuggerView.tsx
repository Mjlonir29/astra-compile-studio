import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, SkipForward } from 'lucide-react';
import { VmResult } from '../../compiler/types';

interface Props {
  vmResult: VmResult | null;
}

export const VmDebuggerView: React.FC<Props> = ({ vmResult }) => {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (vmResult && vmResult.steps.length > 0) {
      setStepIdx(vmResult.steps.length - 1);
    } else {
      setStepIdx(0);
    }
  }, [vmResult]);

  if (!vmResult || vmResult.steps.length === 0) {
    return (
      <div className="card">
        <div className="card-title">Run-time Environment & Activation Records (Module IV)</div>
        <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>
          Click <strong>Compile & Run</strong> to capture execution steps, Call Stack activation records, and memory snapshots.
        </div>
      </div>
    );
  }

  const clamped = Math.min(stepIdx, vmResult.steps.length - 1);
  const snap = vmResult.steps[clamped];

  return (
    <div>
      <div className="card">
        <div className="card-title">
          <span>Step-by-Step VM Debugger & Activation Records (Module IV)</span>
          <span className="badge badge-emerald">
            Step {clamped + 1} / {vmResult.steps.length}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <button className="btn btn-sm" onClick={() => setStepIdx(0)} title="Reset to Step 1">
            <RotateCcw size={12} />
          </button>
          <button
            className="btn btn-sm"
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            disabled={clamped === 0}
          >
            <ChevronLeft size={13} /> Prev
          </button>
          <input
            type="range"
            min={0}
            max={vmResult.steps.length - 1}
            value={clamped}
            onChange={(e) => setStepIdx(parseInt(e.target.value, 10))}
            style={{ flex: 1 }}
          />
          <button
            className="btn btn-sm"
            onClick={() => setStepIdx((i) => Math.min(vmResult.steps.length - 1, i + 1))}
            disabled={clamped >= vmResult.steps.length - 1}
          >
            Next <ChevronRight size={13} />
          </button>
          <button
            className="btn btn-sm"
            onClick={() => setStepIdx(vmResult.steps.length - 1)}
            title="Jump to End"
          >
            <SkipForward size={12} />
          </button>
        </div>

        <div
          style={{
            padding: '8px 12px',
            borderRadius: 8,
            background: 'var(--bg-code)',
            border: '1px solid var(--border-bright)',
            fontFamily: 'var(--font-mono)',
            fontSize: 12,
            marginBottom: 12,
          }}
        >
          <span style={{ color: 'var(--text-muted)' }}>IP={snap.ip} </span>
          <span style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>{snap.instruction}</span>
        </div>

        {/* Call Stack (Activation Records) */}
        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>
          CALL STACK — ACTIVATION RECORDS (Top Frame = Active)
        </div>
        <div style={{ display: 'flex', flexDirection: 'column-reverse', gap: 8, marginBottom: 12 }}>
          {snap.callStack.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>(Call stack empty / program halted)</div>
          ) : (
            snap.callStack.map((frame, i) => (
              <div
                key={i}
                style={{
                  border: `1px solid ${i === snap.callStack.length - 1 ? 'var(--accent-cyan)' : 'var(--border-subtle)'}`,
                  background: i === snap.callStack.length - 1 ? 'rgba(34, 211, 238, 0.08)' : 'var(--bg-code)',
                  borderRadius: 8,
                  padding: '8px 10px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-cyan)' }}>
                    Frame #{i}: {frame.funcName}()
                  </strong>
                  <span className="badge badge-indigo">
                    Return IP: {frame.returnIp === -1 ? 'HALT' : frame.returnIp}
                  </span>
                </div>
                <div className="grid-2" style={{ fontSize: 11.5, fontFamily: 'var(--font-mono)' }}>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Parameters: </span>
                    {Object.keys(frame.params).length === 0
                      ? 'none'
                      : Object.entries(frame.params)
                          .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
                          .join(', ')}
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Locals/Temps: </span>
                    {Object.keys(frame.locals).length === 0
                      ? 'none'
                      : Object.entries(frame.locals)
                          .filter(([k]) => !/^t\d+$/.test(k))
                          .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
                          .join(', ') || '(temps only)'}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="grid-2">
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>GLOBAL MEMORY</div>
            <pre className="code-block" style={{ maxHeight: 130 }}>
              {Object.keys(snap.globals).length === 0
                ? '(no global variables)'
                : JSON.stringify(snap.globals, null, 2)}
            </pre>
          </div>
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>STDOUT AT STEP {clamped + 1}</div>
            <pre className="code-block" style={{ maxHeight: 130 }}>
              {snap.output.join('\n') || '(no output yet)'}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
