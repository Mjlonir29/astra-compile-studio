import React, { useMemo, useRef, useState } from 'react';
import { Download, FileCode2, FilePlus2, FolderOpen, Trash2, Upload } from 'lucide-react';
import { ExampleFile } from '../compiler/examples';

interface FileExplorerProps {
  files: ExampleFile[];
  activeId: string;
  activeCode: string;
  onSelect: (id: string) => void;
  onCreate: (name: string) => void;
  onDelete: (id: string) => void;
  onImport: (name: string, content: string) => void;
}

export const FileExplorer: React.FC<FileExplorerProps> = ({
  files,
  activeId,
  activeCode,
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
    <aside className="sidebar">
      <div className="panel-header">
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <FolderOpen size={12} />
          Files
        </span>
        <div style={{ display: 'flex', gap: 2 }}>
          <button
            className="btn btn-ghost btn-sm"
            title="New .mc File"
            onClick={() => setCreating((v) => !v)}
            style={{ padding: '2px 5px' }}
          >
            <FilePlus2 size={12} />
          </button>
          <button
            className="btn btn-ghost btn-sm"
            title="Upload .mc File"
            onClick={() => uploadRef.current?.click()}
            style={{ padding: '2px 5px' }}
          >
            <Upload size={12} />
          </button>
          <button
            className="btn btn-ghost btn-sm"
            title="Download Active File"
            onClick={handleDownload}
            style={{ padding: '2px 5px' }}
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

      {creating && (
        <form
          onSubmit={handleCreate}
          style={{ padding: 8, borderBottom: '1px solid var(--border-subtle)', display: 'flex', gap: 4 }}
        >
          <input
            className="text-input"
            placeholder="demo.mc"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            autoFocus
            style={{ flex: 1, minWidth: 0 }}
          />
          <button className="btn btn-primary btn-sm" type="submit">
            Add
          </button>
        </form>
      )}

      <div className="file-list">
        {files.map((file) => (
          <div
            key={file.id}
            className={`file-item ${file.id === activeId ? 'active' : ''}`}
            onClick={() => onSelect(file.id)}
            title={file.subtitle}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 7, overflow: 'hidden' }}>
              <FileCode2 size={12} style={{ flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {file.name}
              </span>
            </span>
            {files.length > 1 && (
              <Trash2
                size={11}
                style={{ opacity: 0.45, flexShrink: 0 }}
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(file.id);
                }}
              />
            )}
          </div>
        ))}
      </div>

      <div className="editor-stats-line" title="Text Editor Metrics (Lab Module III)">
        <span>{stats.lines} Ln</span>
        <span>{stats.words} Words</span>
        <span>{stats.chars} Ch</span>
      </div>
    </aside>
  );
};
