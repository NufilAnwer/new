import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { EditorState, Compartment } from '@codemirror/state';
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
  highlightActiveLineGutter,
  drawSelection,
  rectangularSelection,
} from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab, redo, undo } from '@codemirror/commands';
import {
  bracketMatching,
  foldGutter,
  foldKeymap,
  HighlightStyle,
  indentUnit,
  syntaxHighlighting,
} from '@codemirror/language';
import { json } from '@codemirror/lang-json';
import { searchKeymap, highlightSelectionMatches } from '@codemirror/search';
import { tags } from '@lezer/highlight';
import type { IndentOption } from '@jsondesk/json-core';
import type { ThemeMode } from '../state/AppContext';

export interface CodeMirrorEditorHandle {
  undo: () => void;
  redo: () => void;
  focus: () => void;
}

interface CodeMirrorJsonEditorProps {
  value: string;
  onChange: (nextValue: string) => void;
  theme: ThemeMode;
  fontSize: number;
  indent: IndentOption;
  wordWrap: boolean;
}

function createEditorTheme(theme: ThemeMode, fontSize: number) {
  const isDark = theme === 'dark';
  return EditorView.theme(
    {
      '&': {
        backgroundColor: isDark ? '#0d1320' : '#ffffff',
        color: isDark ? '#e2e8f0' : '#0f172a',
        fontSize: `${fontSize}px`,
        height: '100%',
      },
      '.cm-content': {
        caretColor: isDark ? '#38bdf8' : '#0284c7',
        padding: '12px 0',
      },
      '.cm-gutters': {
        backgroundColor: isDark ? '#0f1522' : '#f8fafc',
        color: isDark ? '#64748b' : '#94a3b8',
        borderRight: `1px solid ${isDark ? '#1e293b' : '#e2e8f0'}`,
      },
      '.cm-activeLine': {
        backgroundColor: isDark ? 'rgba(56, 189, 248, 0.06)' : 'rgba(2, 132, 199, 0.05)',
      },
      '.cm-activeLineGutter': {
        backgroundColor: isDark ? 'rgba(56, 189, 248, 0.1)' : 'rgba(2, 132, 199, 0.08)',
        color: isDark ? '#e2e8f0' : '#0f172a',
      },
      '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': {
        backgroundColor: isDark ? 'rgba(14, 165, 233, 0.28)' : 'rgba(2, 132, 199, 0.2)',
      },
      '.cm-matchingBracket': {
        backgroundColor: isDark ? 'rgba(16, 185, 129, 0.25)' : 'rgba(5, 150, 105, 0.2)',
        outline: `1px solid ${isDark ? '#10b981' : '#059669'}`,
      },
    },
    { dark: isDark },
  );
}

function createHighlightStyle(theme: ThemeMode) {
  const isDark = theme === 'dark';
  return HighlightStyle.define([
    { tag: tags.propertyName, color: isDark ? '#7dd3fc' : '#0369a1' },
    { tag: tags.string, color: isDark ? '#86efac' : '#15803d' },
    { tag: tags.number, color: isDark ? '#fcd34d' : '#b45309' },
    { tag: tags.bool, color: isDark ? '#c4b5fd' : '#6d28d9', fontWeight: '600' },
    { tag: tags.null, color: isDark ? '#94a3b8' : '#64748b', fontStyle: 'italic' },
    { tag: tags.punctuation, color: isDark ? '#94a3b8' : '#475569' },
  ]);
}

export const CodeMirrorJsonEditor = forwardRef<CodeMirrorEditorHandle, CodeMirrorJsonEditorProps>(
  function CodeMirrorJsonEditor({ value, onChange, theme, fontSize, indent, wordWrap }, ref) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const viewRef = useRef<EditorView | null>(null);
    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;

    const themeCompartment = useRef(new Compartment()).current;
    const highlightCompartment = useRef(new Compartment()).current;
    const indentCompartment = useRef(new Compartment()).current;
    const wrapCompartment = useRef(new Compartment()).current;

    useImperativeHandle(ref, () => ({
      undo: () => {
        if (viewRef.current) {
          undo(viewRef.current);
          viewRef.current.focus();
        }
      },
      redo: () => {
        if (viewRef.current) {
          redo(viewRef.current);
          viewRef.current.focus();
        }
      },
      focus: () => {
        viewRef.current?.focus();
      },
    }));

    useEffect(() => {
      if (!containerRef.current) return;

      const indentStr = indent === '\t' ? '\t' : ' '.repeat(indent);

      const state = EditorState.create({
        doc: value,
        extensions: [
          lineNumbers(),
          foldGutter(),
          highlightActiveLineGutter(),
          highlightActiveLine(),
          history(),
          drawSelection(),
          rectangularSelection(),
          bracketMatching(),
          highlightSelectionMatches(),
          json(),
          keymap.of([
            ...defaultKeymap,
            ...historyKeymap,
            ...foldKeymap,
            ...searchKeymap,
            indentWithTab,
          ]),
          themeCompartment.of(createEditorTheme(theme, fontSize)),
          highlightCompartment.of(syntaxHighlighting(createHighlightStyle(theme))),
          indentCompartment.of(indentUnit.of(indentStr)),
          wrapCompartment.of(wordWrap ? EditorView.lineWrapping : []),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              onChangeRef.current(update.state.doc.toString());
            }
          }),
          EditorView.contentAttributes.of({
            'aria-label': 'JSON document editor',
            spellcheck: 'false',
          }),
        ],
      });

      const view = new EditorView({
        state,
        parent: containerRef.current,
      });

      viewRef.current = view;

      return () => {
        view.destroy();
        viewRef.current = null;
      };
      // Mount once; updates are applied via compartments & doc sync below
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Sync external value changes (Format, Minify, Open File, Clear, Workspace Open)
    useEffect(() => {
      const view = viewRef.current;
      if (!view) return;
      const currentDoc = view.state.doc.toString();
      if (currentDoc !== value) {
        view.dispatch({
          changes: { from: 0, to: currentDoc.length, insert: value },
        });
      }
    }, [value]);

    // Update theme & font size dynamically
    useEffect(() => {
      const view = viewRef.current;
      if (!view) return;
      view.dispatch({
        effects: [
          themeCompartment.reconfigure(createEditorTheme(theme, fontSize)),
          highlightCompartment.reconfigure(syntaxHighlighting(createHighlightStyle(theme))),
        ],
      });
    }, [theme, fontSize, themeCompartment, highlightCompartment]);

    // Update indentation dynamically
    useEffect(() => {
      const view = viewRef.current;
      if (!view) return;
      const indentStr = indent === '\t' ? '\t' : ' '.repeat(indent);
      view.dispatch({
        effects: indentCompartment.reconfigure(indentUnit.of(indentStr)),
      });
    }, [indent, indentCompartment]);

    // Update line wrap dynamically
    useEffect(() => {
      const view = viewRef.current;
      if (!view) return;
      view.dispatch({
        effects: wrapCompartment.reconfigure(wordWrap ? EditorView.lineWrapping : []),
      });
    }, [wordWrap, wrapCompartment]);

    return <div ref={containerRef} className="cm-host" data-testid="codemirror-editor" />;
  },
);
