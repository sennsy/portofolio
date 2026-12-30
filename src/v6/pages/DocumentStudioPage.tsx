import Link from '@tiptap/extension-link';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import TextAlign from '@tiptap/extension-text-align';
import Underline from '@tiptap/extension-underline';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Download,
  FileText,
  FolderOpen,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Printer,
  Redo2,
  Strikethrough,
  Table2,
  Trash2,
  Underline as UnderlineIcon,
  Undo2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { PrivacyNote } from '../components/shared/PrivacyNote';
import { DOCUMENT_TEMPLATES } from '../features/document/docTemplates';
import { exportTipTapToDocx } from '../features/document/exportDocx';
import { downloadBlob, stripExtension } from '../lib/fileUtils';

interface DocumentStudioPageProps {
  onOpenTool: (toolId: string) => void;
}

export function DocumentStudioPage({ onOpenTool }: DocumentStudioPageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [docTitle, setDocTitle] = useState('Untitled Document');
  const [activeTemplate, setActiveTemplate] = useState('general');
  const [counts, setCounts] = useState({ words: 0, chars: 0 });
  const [statusMsg, setStatusMsg] = useState('');
  const [linkPromptOpen, setLinkPromptOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');

  useEffect(() => {
    onOpenTool('document-studio');
  }, [onOpenTool]);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        link: false,
        underline: false,
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: { rel: 'noopener noreferrer', target: '_blank' },
      }),
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: DOCUMENT_TEMPLATES[0].html,
    editorProps: {
      attributes: {
        class: 'v6-prose',
      },
    },
    onUpdate: ({ editor: ed }) => {
      const text = ed.getText();
      const words = text.trim() ? text.trim().split(/\s+/).length : 0;
      setCounts({ words, chars: text.length });
    },
    onCreate: ({ editor: ed }) => {
      const text = ed.getText();
      const words = text.trim() ? text.trim().split(/\s+/).length : 0;
      setCounts({ words, chars: text.length });
    },
  });

  const applyTemplate = (id: string) => {
    const tpl = DOCUMENT_TEMPLATES.find((t) => t.id === id);
    if (!tpl || !editor) return;
    editor.commands.setContent(tpl.html);
    setActiveTemplate(id);
    setDocTitle(tpl.name);
    setStatusMsg(`Loaded ${tpl.name} template.`);
  };

  const handleImportFile = async (file: File) => {
    if (!editor) return;
    setStatusMsg('');
    const lower = file.name.toLowerCase();
    try {
      if (lower.endsWith('.docx')) {
        const mammoth = await import('mammoth');
        const buf = await file.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer: buf });
        editor.commands.setContent(result.value || '<p></p>');
        setDocTitle(stripExtension(file.name));
        setStatusMsg(`Imported ${file.name} locally with Mammoth.`);
      } else if (lower.endsWith('.txt') || lower.endsWith('.md')) {
        const text = await file.text();
        const html = text
          .split(/\r?\n\r?\n/)
          .map((block) => `<p>${block.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\r?\n/g, '<br>')}</p>`)
          .join('');
        editor.commands.setContent(html || '<p></p>');
        setDocTitle(stripExtension(file.name));
        setStatusMsg(`Imported ${file.name}.`);
      } else {
        setStatusMsg('Supported imports: .docx and .txt files.');
      }
    } catch (e) {
      setStatusMsg(e instanceof Error ? e.message : 'Could not import file.');
    }
  };

  const handleExportTxt = () => {
    if (!editor) return;
    const blob = new Blob([editor.getText()], { type: 'text/plain;charset=utf-8' });
    downloadBlob(blob, `${docTitle.toLowerCase().replace(/[^a-z0-9]+/gi, '-') || 'document'}.txt`);
  };

  const handleExportDocx = async () => {
    if (!editor) return;
    try {
      setStatusMsg('Generating DOCX locally…');
      const blob = await exportTipTapToDocx(editor.getJSON());
      downloadBlob(blob, `${docTitle.toLowerCase().replace(/[^a-z0-9]+/gi, '-') || 'document'}.docx`);
      setStatusMsg('DOCX downloaded.');
    } catch (e) {
      setStatusMsg(e instanceof Error ? e.message : 'DOCX export failed.');
    }
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const applyLink = () => {
    if (!editor) return;
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
    } else {
      const href = /^https?:\/\//i.test(trimmed) || trimmed.startsWith('mailto:') ? trimmed : `https://${trimmed}`;
      editor.chain().focus().extendMarkRange('link').setLink({ href }).run();
    }
    setLinkPromptOpen(false);
    setLinkUrl('');
  };

  if (!editor) return null;

  const btn = (active: boolean) =>
    `rounded p-1.5 transition-colors ${
      active
        ? 'bg-[var(--v6-ink)] text-[var(--v6-bg)]'
        : 'text-[var(--v6-ink-muted)] hover:bg-[var(--v6-surface-subtle)] hover:text-[var(--v6-ink)]'
    }`;

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <div className="v6-no-print flex flex-col justify-between gap-4 border-b border-[var(--v6-border)] pb-5 md:flex-row md:items-end">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--v6-ink-subtle)]">
            Document Studio · TipTap
          </p>
          <input
            type="text"
            value={docTitle}
            onChange={(e) => setDocTitle(e.target.value)}
            aria-label="Document title"
            className="mt-1 bg-transparent font-serif text-3xl font-normal tracking-tight text-[var(--v6-ink)] focus:outline-none"
          />
        </div>
        <PrivacyNote text="Documents stay local until you export them." />
      </div>

      {/* Templates & file IO row */}
      <div className="v6-no-print mt-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--v6-border)] pb-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {DOCUMENT_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => applyTemplate(tpl.id)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                activeTemplate === tpl.id
                  ? 'bg-[var(--v6-surface-subtle)] text-[var(--v6-ink)] ring-1 ring-[var(--v6-border-strong)]'
                  : 'text-[var(--v6-ink-muted)] hover:text-[var(--v6-ink)]'
              }`}
            >
              {tpl.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--v6-border)] px-2.5 py-1.5 text-xs text-[var(--v6-ink-muted)] hover:text-[var(--v6-ink)]"
          >
            <FolderOpen className="h-3.5 w-3.5" /> Import DOCX/TXT
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".docx,.txt,.md"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleImportFile(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={handleExportTxt}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--v6-border)] px-2.5 py-1.5 text-xs text-[var(--v6-ink)] hover:bg-[var(--v6-surface-subtle)]"
          >
            <FileText className="h-3.5 w-3.5" /> TXT
          </button>
          <button
            type="button"
            onClick={() => void handleExportDocx()}
            className="inline-flex items-center gap-1 rounded-md bg-[var(--v6-ink)] px-2.5 py-1.5 text-xs font-medium text-[var(--v6-bg)] hover:opacity-85"
          >
            <Download className="h-3.5 w-3.5" /> DOCX
          </button>
          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-1 rounded-md bg-[var(--v6-accent)] px-2.5 py-1.5 text-xs font-medium text-white hover:opacity-90"
          >
            <Printer className="h-3.5 w-3.5" /> PDF
          </button>
        </div>
      </div>

      {/* Formatting Toolbar */}
      <div className="v6-no-print sticky top-16 z-20 mt-4 flex flex-wrap items-center gap-0.5 rounded-lg border border-[var(--v6-border)] bg-[var(--v6-surface)] px-2 py-1.5">
        <button type="button" onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()} aria-label="Undo" className={`${btn(false)} disabled:opacity-35`}><Undo2 className="h-3.5 w-3.5" /></button>
        <button type="button" onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()} aria-label="Redo" className={`${btn(false)} disabled:opacity-35`}><Redo2 className="h-3.5 w-3.5" /></button>

        <span className="mx-1 h-4 w-px bg-[var(--v6-border)]" />

        <button type="button" onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} aria-label="Heading 1" className={btn(editor.isActive('heading', { level: 1 }))}><Heading1 className="h-3.5 w-3.5" /></button>
        <button type="button" onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} aria-label="Heading 2" className={btn(editor.isActive('heading', { level: 2 }))}><Heading2 className="h-3.5 w-3.5" /></button>
        <button type="button" onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} aria-label="Heading 3" className={btn(editor.isActive('heading', { level: 3 }))}><Heading3 className="h-3.5 w-3.5" /></button>

        <span className="mx-1 h-4 w-px bg-[var(--v6-border)]" />

        <button type="button" onClick={() => editor.chain().focus().toggleBold().run()} aria-label="Bold" className={btn(editor.isActive('bold'))}><Bold className="h-3.5 w-3.5" /></button>
        <button type="button" onClick={() => editor.chain().focus().toggleItalic().run()} aria-label="Italic" className={btn(editor.isActive('italic'))}><Italic className="h-3.5 w-3.5" /></button>
        <button type="button" onClick={() => editor.chain().focus().toggleUnderline().run()} aria-label="Underline" className={btn(editor.isActive('underline'))}><UnderlineIcon className="h-3.5 w-3.5" /></button>
        <button type="button" onClick={() => editor.chain().focus().toggleStrike().run()} aria-label="Strikethrough" className={btn(editor.isActive('strike'))}><Strikethrough className="h-3.5 w-3.5" /></button>

        <span className="mx-1 h-4 w-px bg-[var(--v6-border)]" />

        <button type="button" onClick={() => editor.chain().focus().setTextAlign('left').run()} aria-label="Align left" className={btn(editor.isActive({ textAlign: 'left' }))}><AlignLeft className="h-3.5 w-3.5" /></button>
        <button type="button" onClick={() => editor.chain().focus().setTextAlign('center').run()} aria-label="Align center" className={btn(editor.isActive({ textAlign: 'center' }))}><AlignCenter className="h-3.5 w-3.5" /></button>
        <button type="button" onClick={() => editor.chain().focus().setTextAlign('right').run()} aria-label="Align right" className={btn(editor.isActive({ textAlign: 'right' }))}><AlignRight className="h-3.5 w-3.5" /></button>
        <button type="button" onClick={() => editor.chain().focus().setTextAlign('justify').run()} aria-label="Justify" className={btn(editor.isActive({ textAlign: 'justify' }))}><AlignJustify className="h-3.5 w-3.5" /></button>

        <span className="mx-1 h-4 w-px bg-[var(--v6-border)]" />

        <button type="button" onClick={() => editor.chain().focus().toggleBulletList().run()} aria-label="Bullet list" className={btn(editor.isActive('bulletList'))}><List className="h-3.5 w-3.5" /></button>
        <button type="button" onClick={() => editor.chain().focus().toggleOrderedList().run()} aria-label="Numbered list" className={btn(editor.isActive('orderedList'))}><ListOrdered className="h-3.5 w-3.5" /></button>

        <span className="mx-1 h-4 w-px bg-[var(--v6-border)]" />

        <button
          type="button"
          onClick={() => {
            setLinkUrl(editor.getAttributes('link').href || '');
            setLinkPromptOpen((prev) => !prev);
          }}
          aria-label="Insert hyperlink"
          className={btn(editor.isActive('link'))}
        >
          <Link2 className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
          aria-label="Insert table"
          className={btn(false)}
        >
          <Table2 className="h-3.5 w-3.5" />
        </button>

        {editor.isActive('table') && (
          <>
            <button type="button" onClick={() => editor.chain().focus().addRowAfter().run()} className="rounded px-2 py-1 text-[11px] text-[var(--v6-ink-muted)] hover:bg-[var(--v6-surface-subtle)]">+Row</button>
            <button type="button" onClick={() => editor.chain().focus().addColumnAfter().run()} className="rounded px-2 py-1 text-[11px] text-[var(--v6-ink-muted)] hover:bg-[var(--v6-surface-subtle)]">+Col</button>
            <button type="button" onClick={() => editor.chain().focus().deleteTable().run()} aria-label="Delete table" className="rounded p-1 text-[var(--v6-accent)] hover:bg-[var(--v6-accent-soft)]"><Trash2 className="h-3.5 w-3.5" /></button>
          </>
        )}

        <div className="ml-auto hidden items-center gap-3 pr-2 font-mono text-[11px] tabular-nums text-[var(--v6-ink-subtle)] sm:flex">
          <span>{counts.words} words</span>
          <span>{counts.chars} chars</span>
        </div>
      </div>

      {linkPromptOpen && (
        <div className="v6-no-print mt-2 flex flex-wrap items-center gap-2 rounded-md border border-[var(--v6-border)] bg-[var(--v6-surface)] px-3 py-2 text-xs">
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://example.com"
            className="min-w-[220px] flex-1 rounded border border-[var(--v6-border)] bg-[var(--v6-bg)] px-2.5 py-1 text-xs text-[var(--v6-ink)]"
            onKeyDown={(e) => {
              if (e.key === 'Enter') applyLink();
            }}
          />
          <button type="button" onClick={applyLink} className="rounded bg-[var(--v6-ink)] px-3 py-1 font-medium text-[var(--v6-bg)]">Apply</button>
          <button type="button" onClick={() => setLinkPromptOpen(false)} className="text-[var(--v6-ink-muted)]">Cancel</button>
        </div>
      )}

      {statusMsg && (
        <p className="v6-no-print mt-3 text-xs text-[var(--v6-ink-muted)]">{statusMsg}</p>
      )}

      {/* A4 paper sheet */}
      <div className="v6-print-sheet mx-auto mt-6 max-w-[816px] rounded-md border border-[var(--v6-border)] bg-white px-8 py-12 shadow-sm sm:px-14 sm:py-16">
        <EditorContent editor={editor} />
      </div>

      <div className="v6-no-print mt-4 flex justify-between font-mono text-[11px] tabular-nums text-[var(--v6-ink-subtle)] sm:hidden">
        <span>{counts.words} words</span>
        <span>{counts.chars} characters</span>
      </div>
    </div>
  );
}
