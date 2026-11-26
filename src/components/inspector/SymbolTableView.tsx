import React, { useMemo, useState } from 'react';
import { CompilationResult, SymbolEntry } from '../../compiler/types';

interface Props {
  result: CompilationResult;
}

export const SymbolTableView: React.FC<Props> = ({ result }) => {
  const [search, setSearch] = useState('');
  const [manualEntries, setManualEntries] = useState<SymbolEntry[]>([]);
  const [modifiedMap, setModifiedMap] = useState<Record<string, Partial<SymbolEntry>>>({});
  const [newSym, setNewSym] = useState({ name: '', dataType: 'int', scopeName: 'global', offset: '0' });

  const combined = useMemo(() => {
    const all = [...result.semantic.symbols, ...manualEntries].map((s) =>
      modifiedMap[s.id] ? { ...s, ...modifiedMap[s.id] } : s
    );
    if (!search.trim()) return all;
    const q = search.toLowerCase();
    return all.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.scopeName.toLowerCase().includes(q) ||
        s.dataType.toLowerCase().includes(q)
    );
  }, [result.semantic.symbols, manualEntries, modifiedMap, search]);

  const handleInsert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSym.name.trim()) return;
    setManualEntries((prev) => [
      ...prev,
      {
        id: `manual_${Date.now()}`,
        name: newSym.name.trim(),
        kind: 'variable',
        dataType: newSym.dataType,
        scopeName: newSym.scopeName || 'global',
        scopeLevel: newSym.scopeName === 'global' ? 0 : 1,
        line: 0,
        offset: parseInt(newSym.offset, 10) || 0,
        size: 4,
      },
    ]);
    setNewSym({ ...newSym, name: '' });
  };

  const handleModifyType = (entry: SymbolEntry) => {
    const nextType = entry.dataType === 'int' ? 'float' : entry.dataType === 'float' ? 'string' : 'int';
    setModifiedMap((prev) => ({ ...prev, [entry.id]: { dataType: nextType } }));
  };

  return (
    <div>
      <div className="card">
        <div className="card-title">
          <span>Scoped Symbol Table (Theory M4 & Lab M1 CRUD)</span>
          <span className="badge badge-cyan">{combined.length} Symbols</span>
        </div>

        {/* Interactive CRUD Bar (Lab Module I: create, insert, modify, search, display) */}
        <form onSubmit={handleInsert} style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
          <input
            className="text-input"
            placeholder="Search symbol/scope..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ flex: 1, minWidth: 140 }}
          />
          <input
            className="text-input"
            placeholder="Insert symbol name"
            value={newSym.name}
            onChange={(e) => setNewSym({ ...newSym, name: e.target.value })}
            style={{ width: 130 }}
          />
          <select
            className="select-input"
            value={newSym.dataType}
            onChange={(e) => setNewSym({ ...newSym, dataType: e.target.value })}
          >
            <option value="int">int</option>
            <option value="float">float</option>
            <option value="bool">bool</option>
            <option value="string">string</option>
          </select>
          <input
            className="text-input"
            placeholder="Scope"
            value={newSym.scopeName}
            onChange={(e) => setNewSym({ ...newSym, scopeName: e.target.value })}
            style={{ width: 90 }}
          />
          <button className="btn btn-primary btn-sm" type="submit">
            + Insert
          </button>
        </form>

        <div style={{ maxHeight: 280, overflow: 'auto', border: '1px solid var(--border-subtle)', borderRadius: 8 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Symbol</th>
                <th>Kind</th>
                <th>Type</th>
                <th>Scope (Level)</th>
                <th>Offset / Size</th>
                <th>Line</th>
                <th>Modify</th>
              </tr>
            </thead>
            <tbody>
              {combined.map((s) => (
                <tr key={s.id}>
                  <td style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{s.name}</td>
                  <td>
                    <span className="badge badge-indigo">{s.kind}</span>
                  </td>
                  <td>
                    <span className="badge badge-cyan">{s.dataType}</span>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>
                    {s.scopeName} (L{s.scopeLevel})
                  </td>
                  <td style={{ color: 'var(--accent-amber)' }}>
                    +{s.offset} ({s.size}B)
                  </td>
                  <td style={{ color: 'var(--text-muted)' }}>{s.line || 'manual'}</td>
                  <td>
                    <button
                      className="btn btn-sm"
                      onClick={() => handleModifyType(s)}
                      title="Cycle type attribute (Lab M1 Modify)"
                    >
                      Cycle Type
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* SDD Evaluation Log */}
      <div className="card">
        <div className="card-title">
          <span>Syntax-Directed Definition (SDD) Attribute Flow (Module IV)</span>
          <span className="badge badge-emerald">{result.semantic.sddLog.length} Evaluations</span>
        </div>
        <div style={{ maxHeight: 220, overflow: 'auto', border: '1px solid var(--border-subtle)', borderRadius: 8 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>AST Node</th>
                <th>SDD Semantic Rule</th>
                <th>Synthesized Type</th>
                <th>Line</th>
              </tr>
            </thead>
            <tbody>
              {result.semantic.sddLog.slice(0, 80).map((entry, idx) => (
                <tr key={idx}>
                  <td style={{ color: 'var(--text-muted)' }}>{entry.nodeId}</td>
                  <td style={{ color: 'var(--text-primary)' }}>{entry.rule}</td>
                  <td>
                    <span
                      className={`badge ${
                        entry.synthesizedType === 'error' ? 'badge-rose' : 'badge-emerald'
                      }`}
                    >
                      {entry.synthesizedType}
                    </span>
                  </td>
                  <td>L{entry.line}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
