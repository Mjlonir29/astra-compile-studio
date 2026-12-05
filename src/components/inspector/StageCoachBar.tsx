import React from 'react';
import { ArrowRight, Compass, FileDown } from 'lucide-react';

export type InspectorTabId = 'lexer' | 'ast' | 'symbols' | 'ir' | 'codegen' | 'vm';

interface StageMeta {
  step: number;
  title: string;
  sportTag: string;
  summary: string;
  nextTab?: InspectorTabId;
  nextLabel?: string;
}

const STAGE_META: Record<InspectorTabId, StageMeta> = {
  lexer: {
    step: 1,
    title: 'Preprocessor & Lexer',
    sportTag: 'Scouting',
    summary: 'Expands #define macros, strips comments, and breaks your code into DFA-verified tokens.',
    nextTab: 'ast',
    nextLabel: 'Next: 2. AST',
  },
  ast: {
    step: 2,
    title: 'Syntax Parser & AST',
    sportTag: 'Formation',
    summary: 'Checks grammar rules and draws the Abstract Syntax Tree of your program.',
    nextTab: 'symbols',
    nextLabel: 'Next: 3. Symbols',
  },
  symbols: {
    step: 3,
    title: 'Semantic & Symbol Table',
    sportTag: 'Referee Check',
    summary: 'Validates variable types & scopes and tracks every symbol in memory.',
    nextTab: 'ir',
    nextLabel: 'Next: 4. IR & CFG',
  },
  ir: {
    step: 4,
    title: 'IR, CFG & Optimizer',
    sportTag: 'Tactics Board',
    summary: 'Generates Three-Address Code, optimizes redundant math, and maps the Control-Flow Graph.',
    nextTab: 'codegen',
    nextLabel: 'Next: 5. Codegen',
  },
  codegen: {
    step: 5,
    title: 'Register Alloc & Assembly',
    sportTag: 'Starting Lineup',
    summary: 'Assigns CPU registers (R0–R7) via Graph Coloring and emits Target Assembly.',
    nextTab: 'vm',
    nextLabel: 'Next: 6. Debugger',
  },
  vm: {
    step: 6,
    title: 'VM Debugger & Call Stack',
    sportTag: 'Match Replay',
    summary: 'Step forward or backward through execution to watch Activation Records & variables live.',
    nextTab: 'lexer',
    nextLabel: 'Restart: 1. Lexer',
  },
};

interface StageCoachBarProps {
  activeTab: InspectorTabId;
  onSelectTab: (tab: InspectorTabId) => void;
  onExportReport?: () => void;
}

export const StageCoachBar: React.FC<StageCoachBarProps> = ({
  activeTab,
  onSelectTab,
  onExportReport,
}) => {
  const meta = STAGE_META[activeTab];

  return (
    <div className="coach-bar">
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, minWidth: 0 }}>
        <div className="coach-icon">
          <Compass size={14} />
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap', marginBottom: 2 }}>
            <span style={{ fontWeight: 600, fontSize: 12.5, color: 'var(--text-primary)' }}>
              Stage {meta.step}: {meta.title}
            </span>
            <span className="badge badge-cyan" style={{ fontSize: 10 }}>
              {meta.sportTag}
            </span>
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
            {meta.summary}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
        {onExportReport && (
          <button
            className="btn btn-sm"
            onClick={onExportReport}
            title="Download full compilation report (.md) for lab submission"
          >
            <FileDown size={12} />
            Report
          </button>
        )}
        {meta.nextTab && (
          <button
            className="btn btn-sm btn-emerald"
            onClick={() => onSelectTab(meta.nextTab!)}
          >
            {meta.nextLabel}
            <ArrowRight size={12} />
          </button>
        )}
      </div>
    </div>
  );
};
