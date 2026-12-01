import React, { useEffect, useMemo, useState } from 'react';
import { CornerDownLeft, Search, X } from 'lucide-react';
import { ExampleFile } from '../compiler/examples';

export interface CommandAction {
  id: string;
  category: string;
  title: string;
  subtitle: string;
  run: () => void;
}

interface CommandPaletteProps {
  files: ExampleFile[];
  onClose: () => void;
  onSelectFile: (id: string) => void;
  onSwitchMode: (mode: 'home' | 'ide' | 'automata' | 'parsing' | 'cousins', tab?: string) => void;
  onToggleTheme: () => void;
  onOpenSyllabus: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  files,
  onClose,
  onSelectFile,
  onSwitchMode,
  onToggleTheme,
  onOpenSyllabus,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const actions = useMemo<CommandAction[]>(() => {
    const list: CommandAction[] = [
      { id: 'home', category: 'View', title: 'Project Overview & Live Sandbox', subtitle: 'Formal landing page', run: () => onSwitchMode('home') },
      { id: 'ide-ast', category: 'Compiler', title: 'Inspector: AST & BNF Grammar', subtitle: 'Syntax Analysis SVG Tree', run: () => onSwitchMode('ide', 'ast') },
      { id: 'ide-lex', category: 'Compiler', title: 'Inspector: Preprocessor & Lexer', subtitle: 'Macros & DFA Tokens', run: () => onSwitchMode('ide', 'lexer') },
      { id: 'ide-sym', category: 'Compiler', title: 'Inspector: Symbol Table & SDD', subtitle: 'Scoped symbols & attributes', run: () => onSwitchMode('ide', 'symbols') },
      { id: 'ide-ir', category: 'Compiler', title: 'Inspector: IR, CFG & Optimizer', subtitle: 'TAC, Quadruples & Optimization Diff', run: () => onSwitchMode('ide', 'ir') },
      { id: 'ide-cg', category: 'Compiler', title: 'Inspector: RegAlloc & Target ASM', subtitle: 'Liveness & Interference Graph', run: () => onSwitchMode('ide', 'codegen') },
      { id: 'ide-vm', category: 'Compiler', title: 'Inspector: VM Debugger & Call Stack', subtitle: 'Step execution & Activation Records', run: () => onSwitchMode('ide', 'vm') },
      { id: 'lab-auto', category: 'Lab', title: 'Automata Lab (Regex → NFA → DFA)', subtitle: 'Thompson construction & simulation', run: () => onSwitchMode('automata') },
      { id: 'lab-parse', category: 'Lab', title: 'Parsing Lab (LL(1) & LR(0)/SLR(1))', subtitle: 'FIRST/FOLLOW & Shift-Reduce', run: () => onSwitchMode('parsing') },
      { id: 'lab-cousins', category: 'Lab', title: 'Assembler, Macro & Loaders Workbench', subtitle: 'MNT/MDT, SYMTAB, ESTAB', run: () => onSwitchMode('cousins') },
      { id: 'syllabus', category: 'Project', title: 'Open Viva Demo Tour & Syllabus Matrix', subtitle: 'BTS50114 & BTS59118 coverage', run: onOpenSyllabus },
      { id: 'theme', category: 'Appearance', title: 'Toggle Aurora Dark / Daylight Projector Theme', subtitle: 'Switch color scheme', run: onToggleTheme },
      ...files.map((f) => ({
        id: `file-${f.id}`,
        category: 'File',
        title: `Open ${f.name}`,
        subtitle: f.subtitle,
        run: () => {
          onSwitchMode('ide');
          onSelectFile(f.id);
        },
      })),
    ];

    if (!query.trim()) return list;
    const q = query.toLowerCase();
    return list.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.subtitle.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
    );
  }, [files, query, onSelectFile, onSwitchMode, onToggleTheme, onOpenSyllabus]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="card cmd-card" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 14px',
            borderBottom: '1px solid var(--border-subtle)',
            background: 'var(--bg-elevated)',
          }}
        >
          <Search size={15} color="var(--accent-cyan)" />
          <input
            autoFocus
            placeholder="Jump to compiler stage, lab, file, or viva demo..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && actions.length > 0) {
                actions[0].run();
                onClose();
              }
            }}
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: 'var(--text-primary)',
              fontSize: 13,
              fontFamily: 'var(--font-sans)',
            }}
          />
          <button className="btn btn-ghost btn-sm" onClick={onClose} style={{ padding: 4 }}>
            <X size={14} />
          </button>
        </div>

        <div style={{ overflowY: 'auto', flex: 1 }}>
          {actions.length === 0 ? (
            <div style={{ padding: 20, color: 'var(--text-muted)', textAlign: 'center' }}>
              No matching commands.
            </div>
          ) : (
            actions.map((act) => (
              <button
                key={act.id}
                className="cmd-item"
                onClick={() => {
                  act.run();
                  onClose();
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 12.5 }}>{act.title}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{act.subtitle}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="badge badge-indigo">{act.category}</span>
                  <CornerDownLeft size={12} color="var(--text-muted)" />
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
