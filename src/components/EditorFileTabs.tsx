import React, { useMemo, useRef, useState } from 'react';
import { Download, FileCode2, FilePlus2, RotateCcw, Upload, X } from 'lucide-react';
import { ExampleFile } from '../compiler/examples';

interface EditorFileTabsProps {
  files: ExampleFile[];
  activeId: string;
  activeCode: string;
  fontSize: number;
  canReset: boolean;
  onChangeFontSize: (delta: number) => void;
  onResetFile: () => void;
  onSelect: (id: string) => void;
  onCreate: (name: string) => void;
  onDelete: (id: string) => void;
  onImport: (name: string, content: string) => void;
}

export const EditorFileTabs: React.FC<EditorFileTabsProps> = ({
  files,
  activeId,
  activeCode,
  fontSize,
  canReset,
  onChangeFontSize,
  onResetFile,
  onSelect,
  onCreate,
  onDelete,
  onImport,
}) => {
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const uploadRef = useRef<HTMLInputElement>(null);

  const stats = useMemo(() => {
    const lines = activeCode.split(/\r?\n/).length;
    const words = activeCode.trim() ? activeCode.trim().split(/\s+/).length : 0;
    const chars = activeCode.length;
    return { lines, words, chars };
  }, [activeCode]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newName.trim();
    if (!cleaned) return;
    const finalName = cleaned.endsWith('.mc') ? cleaned : `${cleaned}.mc`;
    onCreate(finalName);
    setNewName('');
    setCreating(false);
  };

  const handleDownload = () => {
    const file = files.find((f) => f.id === activeId);
    const blob = new Blob([activeCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file?.name ?? 'program.mc';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImport(f.name, reader.result);
      }
    };
    reader.readAsText(f);
    e.target.value = '';
  };

  return (
    <div className="file-tabs-bar">
      <div className="file-tabs-scroll">
        {files.map((file) => {
          const isActive = file.id === activeId;
          return (
            <div
              key={file.id}
              className={`file-tab ${isActive ? 'active' : ''}`}
              onClick={() => onSelect(file.id)}
              title={`${file.title} — ${file.subtitle}`}
            >
              <FileCode2 size={12} style={{ flexShrink: 0 }} />
              <span>{file.name}</span>
              {files.length > 1 && (
                <button
                  type="button"
                  className="file-tab-close"
                  title={`Close ${file.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(file.id);
                  }}
                >
                  <X size={11} />
                </button>
              )}
            </div>
          );
        })}

        {creating && (
          <form onSubmit={handleCreate} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, paddingLeft: 6 }}>
            <input
              className="text-input"
              placeholder="demo.mc"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              autoFocus
              style={{ width: 95, padding: '2px 7px', fontSize: 11 }}
            />
            <button className="btn btn-primary btn-sm" type="submit" style={{ padding: '2px 7px' }}>
              Add
            </button>
            <button
              className="btn btn-ghost btn-sm"
              type="button"
              onClick={() => setCreating(false)}
              style={{ padding: '2px 5px' }}
            >
              <X size={11} />
            </button>
          </form>
        )}
      </div>

      <div className="file-tabs-actions">
        <span
          style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}
          title="Text Editor Metrics (Lab Module III)"
        >
          {stats.lines}L · {stats.words}W
        </span>
        <button
          className="btn btn-ghost btn-sm"
          title="Decrease Editor Font Size"
          onClick={() => onChangeFontSize(-1)}
          disabled={fontSize <= 11}
          style={{ padding: '2px 5px', fontFamily: 'var(--font-mono)', fontSize: 10.5 }}
        >
          A-
        </button>
        <button
          className="btn btn-ghost btn-sm"
          title="Increase Editor Font Size"
          onClick={() => onChangeFontSize(1)}
          disabled={fontSize >= 18}
          style={{ padding: '2px 5px', fontFamily: 'var(--font-mono)', fontSize: 10.5 }}
        >
          A+
        </button>
        {canReset && (
          <button
            className="btn btn-ghost btn-sm"
            title="Reset Example to Original Code"
            onClick={onResetFile}
            style={{ padding: '3px 5px' }}
          >
            <RotateCcw size={11.5} />
          </button>
        )}
        <button
          className="btn btn-ghost btn-sm"
          title="New .mc File"
          onClick={() => setCreating((v) => !v)}
          style={{ padding: '3px 6px' }}
        >
          <FilePlus2 size={13} />
        </button>
        <button
          className="btn btn-ghost btn-sm"
          title="Upload .mc File"
          onClick={() => uploadRef.current?.click()}
          style={{ padding: '3px 6px' }}
        >
          <Upload size={12} />
        </button>
        <button
          className="btn btn-ghost btn-sm"
          title="Download Active File"
          onClick={handleDownload}
          style={{ padding: '3px 6px' }}
        >
          <Download size={12} />
        </button>
        <input
          ref={uploadRef}
          type="file"
          accept=".mc,.c,.txt"
          style={{ display: 'none' }}
          onChange={handleUpload}
        />
      </div>
    </div>
  );
};
