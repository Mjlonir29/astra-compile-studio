import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import { EditorState, Compartment } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { HighlightStyle, StreamLanguage, syntaxHighlighting } from '@codemirror/language';
import { lintGutter, setDiagnostics, Diagnostic } from '@codemirror/lint';
import { searchKeymap, highlightSelectionMatches } from '@codemirror/search';
import { tags as t } from '@lezer/highlight';
import { CompilerDiagnostic } from '../compiler/types';

export interface CodeEditorHandle {
  jumpTo: (line: number, col?: number) => void;
}

interface CodeEditorProps {
  value: string;
  onChange: (val: string) => void;
  diagnostics: CompilerDiagnostic[];
  theme?: 'aurora' | 'daylight';
  fontSize?: number;
  onRun?: () => void;
}

const miniCLanguage = StreamLanguage.define({
  token(stream) {
    if (stream.eatSpace()) return null;
    if (stream.match(/^\/\/.*/)) return 'comment';
    if (stream.match(/^\/\*/)) {
      while (!stream.eol()) {
        if (stream.match('*/')) break;
        stream.next();
      }
      return 'comment';
    }
    if (stream.sol() && stream.match(/^#\w+/)) return 'meta';
    if (stream.match(/^"(?:[^"\\]|\\.)*"/)) return 'string';
    if (stream.match(/^\d+\.\d+/)) return 'number';
    if (stream.match(/^\d+/)) return 'number';
    if (stream.match(/^(struct|if|else|while|for|return|print|input)\b/)) return 'keyword';
    if (stream.match(/^(int|float|bool|string|void)\b/)) return 'typeName';
    if (stream.match(/^(true|false)\b/)) return 'bool';
    if (stream.match(/^(==|!=|<=|>=|&&|\|\||[=+\-*/%<>!.])/)) return 'operator';
    if (stream.match(/^[A-Za-z_][A-Za-z0-9_]*/)) return 'variableName';
    stream.next();
    return null;
  },
});

const darkHighlight = HighlightStyle.define([
  { tag: t.keyword, color: '#fb7185', fontWeight: '600' },
  { tag: t.typeName, color: '#22c55e', fontWeight: '600' },
  { tag: t.variableName, color: '#f1f5f9' },
  { tag: t.number, color: '#f59e0b' },
  { tag: t.bool, color: '#ef4444', fontWeight: '600' },
  { tag: t.string, color: '#4ade80' },
  { tag: t.comment, color: '#6c8276', fontStyle: 'italic' },
  { tag: t.meta, color: '#f43f5e', fontWeight: '600' },
  { tag: t.operator, color: '#86efac' },
]);

const lightHighlight = HighlightStyle.define([
  { tag: t.keyword, color: '#dc2626', fontWeight: '600' },
  { tag: t.typeName, color: '#16a34a', fontWeight: '600' },
  { tag: t.variableName, color: '#0b1912' },
  { tag: t.number, color: '#d97706', fontWeight: '500' },
  { tag: t.bool, color: '#e11d48', fontWeight: '600' },
  { tag: t.string, color: '#15803d' },
  { tag: t.comment, color: '#647c6e', fontStyle: 'italic' },
  { tag: t.meta, color: '#be123c', fontWeight: '600' },
  { tag: t.operator, color: '#16a34a' },
]);

const darkTheme = EditorView.theme(
  {
    '&': { backgroundColor: '#060c09', color: '#f8fafc', height: '100%' },
    '.cm-content': { caretColor: '#22c55e', padding: '10px 0', fontFamily: "'JetBrains Mono', ui-monospace, monospace" },
    '.cm-gutters': { backgroundColor: '#060c09', color: '#52685b', borderRight: '1px solid rgba(134, 239, 172, 0.1)' },
    '.cm-activeLineGutter': { backgroundColor: 'rgba(34, 197, 94, 0.1)', color: '#22c55e' },
    '.cm-activeLine': { backgroundColor: 'rgba(34, 197, 94, 0.05)' },
    '&.cm-focused .cm-selectionBackground, ::selection': { backgroundColor: 'rgba(239, 68, 68, 0.24)' },
  },
  { dark: true }
);

const lightTheme = EditorView.theme(
  {
    '&': { backgroundColor: '#f6faf7', color: '#0b1912', height: '100%' },
    '.cm-content': { caretColor: '#16a34a', padding: '10px 0', fontFamily: "'JetBrains Mono', ui-monospace, monospace" },
    '.cm-gutters': { backgroundColor: '#edf5ef', color: '#647c6e', borderRight: '1px solid rgba(15, 45, 28, 0.08)' },
    '.cm-activeLineGutter': { backgroundColor: 'rgba(22, 163, 74, 0.1)', color: '#16a34a' },
    '.cm-activeLine': { backgroundColor: 'rgba(22, 163, 74, 0.05)' },
    '&.cm-focused .cm-selectionBackground, ::selection': { backgroundColor: 'rgba(220, 38, 38, 0.16)' },
  },
  { dark: false }
);

export const CodeEditor = forwardRef<CodeEditorHandle, CodeEditorProps>(
  ({ value, onChange, diagnostics, theme = 'aurora', fontSize = 13, onRun }, ref) => {
    const hostRef = useRef<HTMLDivElement>(null);
    const viewRef = useRef<EditorView | null>(null);
    const onChangeRef = useRef(onChange);
    const onRunRef = useRef(onRun);
    onChangeRef.current = onChange;
    onRunRef.current = onRun;

    const runCompartment = useRef(new Compartment()).current;
    const themeCompartment = useRef(new Compartment()).current;
    const fontCompartment = useRef(new Compartment()).current;

    useEffect(() => {
      if (!hostRef.current) return;

      const state = EditorState.create({
        doc: value,
        extensions: [
          lineNumbers(),
          highlightActiveLineGutter(),
          highlightActiveLine(),
          history(),
          highlightSelectionMatches(),
          lintGutter(),
          miniCLanguage,
          fontCompartment.of(
            EditorView.theme({
              '.cm-content': { fontSize: `${fontSize}px` },
              '.cm-gutters': { fontSize: `${Math.max(11, fontSize - 1)}px` },
            })
          ),
          themeCompartment.of(
            theme === 'daylight'
              ? [lightTheme, syntaxHighlighting(lightHighlight)]
              : [darkTheme, syntaxHighlighting(darkHighlight)]
          ),
          runCompartment.of(
            keymap.of([
              {
                key: 'Ctrl-Enter',
                mac: 'Cmd-Enter',
                run: () => {
                  onRunRef.current?.();
                  return true;
                },
              },
            ])
          ),
          keymap.of([...defaultKeymap, ...historyKeymap, ...searchKeymap, indentWithTab]),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              onChangeRef.current(update.state.doc.toString());
            }
          }),
        ],
      });

      const view = new EditorView({ state, parent: hostRef.current });
      viewRef.current = view;

      return () => {
        view.destroy();
        viewRef.current = null;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
      const view = viewRef.current;
      if (!view) return;
      view.dispatch({
        effects: themeCompartment.reconfigure(
          theme === 'daylight'
            ? [lightTheme, syntaxHighlighting(lightHighlight)]
            : [darkTheme, syntaxHighlighting(darkHighlight)]
        ),
      });
    }, [theme, themeCompartment]);

    useEffect(() => {
      const view = viewRef.current;
      if (!view) return;
      view.dispatch({
        effects: fontCompartment.reconfigure(
          EditorView.theme({
            '.cm-content': { fontSize: `${fontSize}px` },
            '.cm-gutters': { fontSize: `${Math.max(11, fontSize - 1)}px` },
          })
        ),
      });
    }, [fontSize, fontCompartment]);

    useEffect(() => {
      const view = viewRef.current;
      if (!view) return;
      const cur = view.state.doc.toString();
      if (cur !== value) {
        view.dispatch({
          changes: { from: 0, to: cur.length, insert: value },
        });
      }
    }, [value]);

    useEffect(() => {
      const view = viewRef.current;
      if (!view) return;
      const doc = view.state.doc;
      const cmDiags: Diagnostic[] = diagnostics.map((d) => {
        const lineNum = Math.min(Math.max(1, d.line), doc.lines);
        const lineObj = doc.line(lineNum);
        const from = Math.min(lineObj.from + Math.max(0, d.col - 1), lineObj.to);
        const to = d.endCol
          ? Math.min(lineObj.from + Math.max(d.col, d.endCol - 1), lineObj.to)
          : Math.min(from + 1, lineObj.to);
        return {
          from,
          to: Math.max(from, to),
          severity: d.severity === 'error' ? 'error' : d.severity === 'warning' ? 'warning' : 'info',
          message: `[${d.phase.toUpperCase()}] ${d.message}`,
        };
      });
      view.dispatch(setDiagnostics(view.state, cmDiags));
    }, [diagnostics]);

    useImperativeHandle(ref, () => ({
      jumpTo(line: number, col = 1) {
        const view = viewRef.current;
        if (!view) return;
        const lineNum = Math.min(Math.max(1, line), view.state.doc.lines);
        const lineObj = view.state.doc.line(lineNum);
        const pos = Math.min(lineObj.from + Math.max(0, col - 1), lineObj.to);
        view.dispatch({
          selection: { anchor: pos },
          effects: EditorView.scrollIntoView(pos, { y: 'center' }),
        });
        view.focus();
      },
    }));

    return <div ref={hostRef} className="codemirror-host" />;
  }
);
