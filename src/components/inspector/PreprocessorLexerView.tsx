import React, { useMemo, useState } from 'react';
import { CompilationResult, TokenType } from '../../compiler/types';

interface Props {
  result: CompilationResult;
}

const TOKEN_BADGE: Record<TokenType, string> = {
  KEYWORD: 'badge-violet',
  TYPE: 'badge-cyan',
  IDENTIFIER: 'badge-indigo',
  INT_LITERAL: 'badge-amber',
  FLOAT_LITERAL: 'badge-amber',
  STRING_LITERAL: 'badge-emerald',
  BOOL_LITERAL: 'badge-rose',
  OPERATOR: 'badge-cyan',
  DELIMITER: 'badge-indigo',
  EOF: 'badge-rose',
};

export const PreprocessorLexerView: React.FC<Props> = ({ result }) => {
  const [filter, setFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [showPreprocessed, setShowPreprocessed] = useState(false);

  const tokens = useMemo(() => {
    return result.lexer.tokens.filter((t) => {
      if (typeFilter !== 'ALL' && t.type !== typeFilter) return false;
      if (filter && !t.lexeme.toLowerCase().includes(filter.toLowerCase())) return false;
      return true;
    });
  }, [result.lexer.tokens, filter, typeFilter]);

  return (
    <div>
      {/* Preprocessor Section */}
      <div className="card">
        <div className="card-title">
          <span>Preprocessor (Module I — Compiler Cousin)</span>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <span className="badge badge-cyan">{result.preprocessor.macros.length} Macros</span>
            <span className="badge badge-emerald">{result.preprocessor.expansions.length} Expansions</span>
            <button className="btn btn-sm" onClick={() => setShowPreprocessed((v) => !v)}>
              {showPreprocessed ? 'Hide Output' : 'View Preprocessed Source'}
            </button>
          </div>
        </div>

        {result.preprocessor.macros.length > 0 ? (
          <table className="data-table">
            <thead>
              <tr>
                <th>Macro</th>
                <th>Replacement Value</th>
                <th>Defined Line</th>
              </tr>
            </thead>
            <tbody>
              {result.preprocessor.macros.map((m, i) => (
                <tr key={i}>
                  <td style={{ color: 'var(--accent-violet)' }}>{m.name}</td>
                  <td style={{ color: 'var(--accent-emerald)' }}>{m.value}</td>
                  <td>L{m.line}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>
            No <code>#define</code> macros in current file. Try <code>#define LIMIT 10</code>.
          </div>
        )}

        {showPreprocessed && (
          <pre className="code-block" style={{ marginTop: 10, maxHeight: 160 }}>
            {result.preprocessor.code}
          </pre>
        )}
      </div>

      {/* Lexical Analyzer Section */}
      <div className="card">
        <div className="card-title">
          <span>Lexical Analyzer / DFA Scanner (Module II & Lab M4)</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <span className="badge badge-indigo">{result.lexer.tokens.length} Tokens</span>
            <span className="badge badge-amber">{result.lexer.commentsRemoved} Comments Stripped</span>
            <span className="badge badge-cyan">{result.lexer.whitespaceSkipped} Whitespace Skipped</span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
          <input
            className="text-input"
            placeholder="Filter lexeme..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            style={{ flex: 1 }}
          />
          <select
            className="select-input"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="ALL">All Token Types</option>
            <option value="KEYWORD">KEYWORD</option>
            <option value="TYPE">TYPE</option>
            <option value="IDENTIFIER">IDENTIFIER</option>
            <option value="INT_LITERAL">INT_LITERAL</option>
            <option value="FLOAT_LITERAL">FLOAT_LITERAL</option>
            <option value="STRING_LITERAL">STRING_LITERAL</option>
            <option value="BOOL_LITERAL">BOOL_LITERAL</option>
            <option value="OPERATOR">OPERATOR</option>
            <option value="DELIMITER">DELIMITER</option>
          </select>
        </div>

        <div style={{ maxHeight: 360, overflow: 'auto', border: '1px solid var(--border-subtle)', borderRadius: 8 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Token Type</th>
                <th>Lexeme</th>
                <th>Pos</th>
                <th>DFA Recognition Trace</th>
              </tr>
            </thead>
            <tbody>
              {tokens.map((tok) => (
                <tr key={tok.id}>
                  <td style={{ color: 'var(--text-muted)' }}>{tok.id}</td>
                  <td>
                    <span className={`badge ${TOKEN_BADGE[tok.type]}`}>{tok.type}</span>
                  </td>
                  <td style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{tok.lexeme}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>
                    {tok.line}:{tok.col}
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: 11 }}>{tok.dfaPath}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
