import React, { useMemo, useState } from 'react';
import {
  ASSEMBLER_PRESET,
  DLL_SECONDARY_PRESET,
  MACRO_PRESET,
  runAssembler,
  runLoader,
  runMacroProcessor,
} from '../../labs/cousins';

export const CousinsWorkbenchView: React.FC = () => {
  const [section, setSection] = useState<'macro' | 'assembler' | 'loader'>('macro');

  const [macroSource, setMacroSource] = useState(MACRO_PRESET);
  const [macroMode, setMacroMode] = useState<'1-pass' | '2-pass'>('2-pass');

  const [asmSource, setAsmSource] = useState(ASSEMBLER_PRESET);
  const [asmMode, setAsmMode] = useState<'1-pass' | '2-pass'>('2-pass');
  const [symSearch, setSymSearch] = useState('');

  const [loaderKind, setLoaderKind] = useState<'absolute' | 'relocating' | 'direct-linking'>('relocating');
  const [relocAddr, setRelocAddr] = useState('4000');

  const macroRes = useMemo(() => runMacroProcessor(macroSource, macroMode), [macroSource, macroMode]);
  const asmRes = useMemo(() => runAssembler(asmSource, asmMode), [asmSource, asmMode]);
  const loaderRes = useMemo(
    () => runLoader(loaderKind, asmRes.objectRecords, relocAddr, DLL_SECONDARY_PRESET),
    [loaderKind, asmRes.objectRecords, relocAddr]
  );

  const filteredSymtab = useMemo(() => {
    if (!symSearch.trim()) return asmRes.symtab;
    return asmRes.symtab.filter((s) => s.symbol.toLowerCase().includes(symSearch.toLowerCase()));
  }, [asmRes.symtab, symSearch]);

  return (
    <div className="lab-workbench">
      {/* Clean Segmented Sub-Navigation */}
      <div className="segmented-bar">
        <div className="segmented-group">
          <button
            className={`mode-btn ${section === 'macro' ? 'active' : ''}`}
            onClick={() => setSection('macro')}
          >
            1. Macro Processor (1/2-Pass)
          </button>
          <button
            className={`mode-btn ${section === 'assembler' ? 'active' : ''}`}
            onClick={() => setSection('assembler')}
          >
            2. Assembler & SYMTAB (1/2-Pass)
          </button>
          <button
            className={`mode-btn ${section === 'loader' ? 'active' : ''}`}
            onClick={() => setSection('loader')}
          >
            3. Loaders (Abs / Reloc / DLL)
          </button>
        </div>

        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
          BTS59118 Lab Modules I & II — Seamless Macro → Assembler → Loader pipeline
        </div>
      </div>

      {/* 1. Macro Processor */}
      {section === 'macro' && (
        <div className="card">
          <div className="card-title">
            <span>Macro Processor — 1-Pass & 2-Pass (Lab Module II)</span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                className={`btn btn-sm ${macroMode === '2-pass' ? 'btn-primary' : ''}`}
                onClick={() => setMacroMode('2-pass')}
              >
                2-Pass
              </button>
              <button
                className={`btn btn-sm ${macroMode === '1-pass' ? 'btn-primary' : ''}`}
                onClick={() => setMacroMode('1-pass')}
              >
                1-Pass
              </button>
              <button
                className="btn btn-emerald btn-sm"
                onClick={() => {
                  setAsmSource(macroRes.expandedCode);
                  setSection('assembler');
                }}
              >
                Send to Assembler →
              </button>
            </div>
          </div>

          <div className="grid-2">
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>MACRO SOURCE</div>
              <textarea
                className="text-input"
                rows={10}
                value={macroSource}
                onChange={(e) => setMacroSource(e.target.value)}
                style={{ width: '100%', fontFamily: 'var(--font-mono)' }}
              />
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'var(--accent-emerald)', marginBottom: 4 }}>EXPANDED ASSEMBLY</div>
              <pre className="code-block" style={{ height: 192 }}>
                {macroRes.expandedCode}
              </pre>
            </div>
          </div>

          <div className="grid-3" style={{ marginTop: 14 }}>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>MNT (Macro Name Table)</div>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Name</th>
                    <th>MDT</th>
                    <th>Params</th>
                  </tr>
                </thead>
                <tbody>
                  {macroRes.mnt.map((m) => (
                    <tr key={m.index}>
                      <td>{m.index}</td>
                      <td style={{ color: 'var(--accent-cyan)' }}>{m.name}</td>
                      <td>{m.mdtIndex}</td>
                      <td>{m.paramCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>MDT (Macro Definition Table)</div>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Idx</th>
                    <th>Definition Line</th>
                  </tr>
                </thead>
                <tbody>
                  {macroRes.mdt.map((m) => (
                    <tr key={m.index}>
                      <td>{m.index}</td>
                      <td>{m.line}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>ALA (Argument List Array)</div>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Macro</th>
                    <th>Formal</th>
                    <th>Actual</th>
                  </tr>
                </thead>
                <tbody>
                  {macroRes.ala.map((a, i) => (
                    <tr key={i}>
                      <td>{a.macro}</td>
                      <td style={{ color: 'var(--accent-amber)' }}>{a.formal}</td>
                      <td style={{ color: 'var(--accent-emerald)' }}>{a.actual}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. Assembler */}
      {section === 'assembler' && (
        <div className="card">
          <div className="card-title">
            <span>Assembler — 1-Pass & 2-Pass + Symbol Table (Lab Module I)</span>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <button
                className={`btn btn-sm ${asmMode === '2-pass' ? 'btn-primary' : ''}`}
                onClick={() => setAsmMode('2-pass')}
              >
                2-Pass
              </button>
              <button
                className={`btn btn-sm ${asmMode === '1-pass' ? 'btn-primary' : ''}`}
                onClick={() => setAsmMode('1-pass')}
              >
                1-Pass
              </button>
              <span className="badge badge-cyan">Len: 0x{asmRes.programLengthHex}</span>
              <button className="btn btn-emerald btn-sm" onClick={() => setSection('loader')}>
                Load Object Code →
              </button>
            </div>
          </div>

          <div className="grid-2">
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>ASSEMBLY SOURCE</div>
              <textarea
                className="text-input"
                rows={12}
                value={asmSource}
                onChange={(e) => setAsmSource(e.target.value)}
                style={{ width: '100%', fontFamily: 'var(--font-mono)' }}
              />
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>
                PASS 1 LOCCTR & PASS 2 OBJECT CODE
              </div>
              <div style={{ maxHeight: 230, overflow: 'auto', border: '1px solid var(--border-subtle)', borderRadius: 8 }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>LOC</th>
                      <th>Label</th>
                      <th>Opcode</th>
                      <th>Operand</th>
                      <th>ObjCode</th>
                    </tr>
                  </thead>
                  <tbody>
                    {asmRes.lines.map((l) => (
                      <tr key={l.lineNo}>
                        <td style={{ color: 'var(--accent-amber)' }}>{l.locHex}</td>
                        <td style={{ color: 'var(--accent-indigo)' }}>{l.label}</td>
                        <td style={{ color: 'var(--accent-cyan)' }}>{l.opcode}</td>
                        <td>{l.operand}</td>
                        <td style={{ color: 'var(--accent-emerald)' }}>{l.objectCode || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="grid-2" style={{ marginTop: 14 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>ASSEMBLER SYMTAB</span>
                <input
                  className="text-input"
                  placeholder="Search symbol..."
                  value={symSearch}
                  onChange={(e) => setSymSearch(e.target.value)}
                  style={{ padding: '2px 8px', fontSize: 11 }}
                />
              </div>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Symbol</th>
                    <th>Address</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSymtab.map((s) => (
                    <tr key={s.symbol}>
                      <td style={{ color: 'var(--accent-cyan)' }}>{s.symbol}</td>
                      <td style={{ color: 'var(--accent-amber)' }}>0x{s.addressHex}</td>
                      <td>
                        <span className={`badge ${s.defined ? 'badge-emerald' : 'badge-rose'}`}>
                          {s.defined ? 'Defined' : 'Forward Ref'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>
                OBJECT PROGRAM RECORDS (H / T / M / E)
              </div>
              <pre className="code-block" style={{ maxHeight: 190 }}>
                {asmRes.objectRecords.join('\n')}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* 3. Loaders */}
      {section === 'loader' && (
        <div className="card">
          <div className="card-title">
            <span>Loaders — Absolute, Relocating & Direct-Linking (Lab Module II)</span>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <button
                className={`btn btn-sm ${loaderKind === 'absolute' ? 'btn-primary' : ''}`}
                onClick={() => setLoaderKind('absolute')}
              >
                Absolute
              </button>
              <button
                className={`btn btn-sm ${loaderKind === 'relocating' ? 'btn-primary' : ''}`}
                onClick={() => setLoaderKind('relocating')}
              >
                Relocating
              </button>
              <button
                className={`btn btn-sm ${loaderKind === 'direct-linking' ? 'btn-primary' : ''}`}
                onClick={() => setLoaderKind('direct-linking')}
              >
                Direct-Linking (2-Pass)
              </button>
              {loaderKind !== 'absolute' && (
                <input
                  className="text-input"
                  value={relocAddr}
                  onChange={(e) => setRelocAddr(e.target.value)}
                  style={{ width: 80, fontFamily: 'var(--font-mono)' }}
                  title="Target Load Address (Hex)"
                />
              )}
            </div>
          </div>

          <div className="grid-2">
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>
                LOADED MEMORY MAP (Exec Start: 0x{loaderRes.execStartHex})
              </div>
              <div style={{ maxHeight: 280, overflow: 'auto', border: '1px solid var(--border-subtle)', borderRadius: 8 }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Address</th>
                      <th>Bytes</th>
                      <th>Source / Relocation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loaderRes.memoryMap.map((m) => (
                      <tr key={m.addressHex}>
                        <td style={{ color: 'var(--accent-amber)' }}>0x{m.addressHex}</td>
                        <td style={{ color: 'var(--accent-emerald)' }}>{m.bytes}</td>
                        <td style={{ color: 'var(--text-secondary)' }}>{m.source}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              {loaderRes.estab.length > 0 && (
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>
                    ESTAB (External Symbol Table — Pass 1)
                  </div>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Control Section</th>
                        <th>Symbol</th>
                        <th>Address</th>
                        <th>Length</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loaderRes.estab.map((e, i) => (
                        <tr key={i}>
                          <td>{e.controlSection}</td>
                          <td style={{ color: 'var(--accent-cyan)' }}>{e.symbol}</td>
                          <td style={{ color: 'var(--accent-amber)' }}>0x{e.addressHex}</td>
                          <td>{e.lengthHex}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>LOADER TRACE LOG</div>
              <pre className="code-block" style={{ maxHeight: 210 }}>
                {loaderRes.logs.join('\n')}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
