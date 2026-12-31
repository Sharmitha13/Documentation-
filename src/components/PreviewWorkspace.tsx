import { useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Download,
  Edit3,
  RefreshCw,
  Check,
  AlertCircle,
  Loader2,
  BookOpen,
  FileText,
  Layers,
  Plus,
  Trash2,
  ArrowLeft,
  Square,
  Play,
} from 'lucide-react';
import {
  DocSection,
  SavedDocument,
  SectionId,
} from '../types/documentation.ts';
import {
  analyzeProjectNLP,
  buildMarkdownDocument,
  buildPlainTextDocument,
  checkCompleteness,
  countWords,
  slugify,
} from '../lib/nlp.ts';

interface PreviewWorkspaceProps {
  document: SavedDocument;
  isGeneratingAll: boolean;
  regeneratingSectionId: SectionId | null;
  generationError: string;
  onStopGeneration: () => void;
  onGenerateMissing: () => void;
  onRegenerateSection: (sectionId: SectionId, customInstruction?: string) => void;
  onUpdateSectionContent: (sectionId: SectionId, content: string) => void;
  onUpdateReferences: (refs: string[]) => void;
  onBackToForm: () => void;
}

export function PreviewWorkspace({
  document: activeDoc,
  isGeneratingAll,
  regeneratingSectionId,
  generationError,
  onStopGeneration,
  onGenerateMissing,
  onRegenerateSection,
  onUpdateSectionContent,
  onUpdateReferences,
  onBackToForm,
}: PreviewWorkspaceProps) {
  const [editingId, setEditingId] = useState<SectionId | null>(null);
  const [draftText, setDraftText] = useState('');
  const [refineOpenId, setRefineOpenId] = useState<SectionId | null>(null);
  const [refineNote, setRefineNote] = useState('');
  const [inspectorTab, setInspectorTab] = useState<'quality' | 'diagrams' | 'refs' | 'nlp'>('quality');
  const [viewMode, setViewMode] = useState<'sections' | 'raw_md'>('sections');
  const [newRef, setNewRef] = useState('');
  const [exportingFormat, setExportingFormat] = useState<'pdf' | 'md' | 'txt' | null>(null);
  const [exportError, setExportError] = useState('');

  const orderedSections = useMemo(
    () => [...activeDoc.sections].sort((a, b) => a.order - b.order),
    [activeDoc.sections]
  );

  const completeness = useMemo(
    () => checkCompleteness(activeDoc.input, orderedSections),
    [activeDoc.input, orderedSections]
  );

  const nlp = useMemo(() => analyzeProjectNLP(activeDoc.input), [activeDoc.input]);

  const progressPct = Math.round(
    (completeness.sectionCountCompleted / Math.max(1, completeness.sectionCountTotal)) * 100
  );

  const pendingOrErrorCount = orderedSections.filter(
    (s) => s.status !== 'completed'
  ).length;

  const fullMarkdown = useMemo(
    () => buildMarkdownDocument(activeDoc.input, orderedSections, activeDoc.referencesList),
    [activeDoc.input, orderedSections, activeDoc.referencesList]
  );

  const handleStartEdit = (sec: DocSection) => {
    setEditingId(sec.id);
    setDraftText(sec.content);
  };

  const handleSaveEdit = (secId: SectionId) => {
    onUpdateSectionContent(secId, draftText);
    setEditingId(null);
    setDraftText('');
  };

  const handleAddReference = () => {
    const cleaned = newRef.trim();
    if (!cleaned) return;
    onUpdateReferences([...activeDoc.referencesList, cleaned]);
    setNewRef('');
  };

  const handleRemoveReference = (index: number) => {
    onUpdateReferences(activeDoc.referencesList.filter((_, i) => i !== index));
  };

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = window.document.createElement('a');
    a.href = url;
    a.download = filename;
    window.document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExport = async (format: 'pdf' | 'md' | 'txt') => {
    setExportError('');
    setExportingFormat(format);
    const safeName =
      (activeDoc.input.projectTitle || 'project-documentation')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'project-documentation';

    try {
      if (format === 'pdf') {
        const res = await fetch('/api/export/pdf', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            input: activeDoc.input,
            sections: orderedSections,
            referencesList: activeDoc.referencesList,
          }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || 'PDF export failed.');
        }
        const blob = await res.blob();
        triggerDownload(blob, `${safeName}.pdf`);
      } else if (format === 'md') {
        const blob = new Blob([fullMarkdown], { type: 'text/markdown;charset=utf-8' });
        triggerDownload(blob, `${safeName}.md`);
      } else {
        const txt = buildPlainTextDocument(
          activeDoc.input,
          orderedSections,
          activeDoc.referencesList
        );
        const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
        triggerDownload(blob, `${safeName}.txt`);
      }
    } catch (err: unknown) {
      setExportError(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setExportingFormat(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <button
            type="button"
            onClick={onBackToForm}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline mb-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Edit Project Inputs
          </button>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white truncate">
            {activeDoc.input.projectTitle || 'Untitled Documentation'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {completeness.sectionCountCompleted} / {completeness.sectionCountTotal} sections ready
            {' · '}
            {completeness.totalDocWords.toLocaleString()} words
            {' · '}
            ~{completeness.estimatedPages} pages (A4 est.)
            {' · '}
            Input completeness {completeness.completionPercent}%
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isGeneratingAll ? (
            <button
              type="button"
              onClick={onStopGeneration}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 hover:bg-red-100 dark:hover:bg-red-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Square className="w-3.5 h-3.5" />
              Stop Generation
            </button>
          ) : pendingOrErrorCount > 0 ? (
            <button
              type="button"
              onClick={onGenerateMissing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Generate Remaining ({pendingOrErrorCount})
            </button>
          ) : null}

          <button
            type="button"
            disabled={exportingFormat !== null}
            onClick={() => handleExport('pdf')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {exportingFormat === 'pdf' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            Export PDF
          </button>
          <button
            type="button"
            disabled={exportingFormat !== null}
            onClick={() => handleExport('md')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Markdown (.md)
          </button>
          <button
            type="button"
            disabled={exportingFormat !== null}
            onClick={() => handleExport('txt')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Text (.txt)
          </button>
        </div>
      </div>

      {/* Progress Strip */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-5 py-3.5">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="font-medium text-slate-700 dark:text-slate-300">
            {isGeneratingAll
              ? 'Generating documentation section by section...'
              : progressPct === 100
              ? 'All 18 documentation sections generated'
              : 'Generation progress'}
          </span>
          <span className="font-mono font-semibold tabular-nums text-blue-700 dark:text-blue-400">
            {progressPct}%
          </span>
        </div>
        <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-600 to-violet-600 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {(generationError || exportError) && (
        <div
          role="alert"
          className="flex items-start gap-2.5 px-4 py-3 text-sm text-red-800 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{generationError || exportError}</span>
        </div>
      )}

      {/* Main 3-Column / Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Table of Contents + Inspector Sidebar */}
        <aside className="xl:col-span-3 space-y-5 xl:sticky xl:top-20">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                Table of Contents
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                18
              </span>
            </div>
            <nav className="space-y-0.5 max-h-[380px] overflow-y-auto pr-1">
              {orderedSections.map((s) => (
                <a
                  key={s.id}
                  href={`#sec-${slugify(s.title)}`}
                  onClick={() => setViewMode('sections')}
                  className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-md text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <span className="truncate">
                    <span className="font-mono tabular-nums text-slate-400 mr-1.5">
                      {String(s.order).padStart(2, '0')}
                    </span>
                    {s.title}
                  </span>
                  <span className="shrink-0 text-[11px] font-mono tabular-nums">
                    {s.status === 'generating' || regeneratingSectionId === s.id ? (
                      <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
                    ) : s.status === 'completed' ? (
                      <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    ) : s.status === 'error' ? (
                      <AlertCircle className="w-3 h-3 text-red-500" />
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </span>
                </a>
              ))}
            </nav>
          </div>

          {/* Quality / Diagrams / References / NLP Inspector */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(
                [
                  { id: 'quality', label: 'Audit' },
                  { id: 'diagrams', label: 'Diagrams' },
                  { id: 'refs', label: 'Refs' },
                  { id: 'nlp', label: 'NLP' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setInspectorTab(t.id)}
                  className={`flex-1 py-1.5 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                    inspectorTab === t.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {inspectorTab === 'quality' && (
              <div className="space-y-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Input Fields Supplied</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                    {completeness.requiredProvided} / {completeness.requiredTotal}
                  </span>
                </div>
                {completeness.recommendations.length > 0 ? (
                  <ul className="space-y-2 text-slate-600 dark:text-slate-300 leading-relaxed list-disc pl-4">
                    {completeness.recommendations.map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-emerald-700 dark:text-emerald-400">
                    All core inputs and generated sections are populated. Verify citations before final submission.
                  </p>
                )}
              </div>
            )}

            {inspectorTab === 'diagrams' && (
              <div className="space-y-3 text-xs max-h-80 overflow-y-auto pr-1">
                {activeDoc.diagramSuggestions.map((fig) => (
                  <div key={fig.id} className="pb-3 border-b border-slate-100 dark:border-slate-800 last:border-0 last:pb-0">
                    <div className="font-semibold text-slate-900 dark:text-white flex items-start gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 mt-0.5 shrink-0" />
                      <span>{fig.title}</span>
                    </div>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">
                      {fig.diagramType} · {fig.sectionTitle}
                    </p>
                    <p className="text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                      {fig.purpose}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Tools: {fig.suggestedTools}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {inspectorTab === 'refs' && (
              <div className="space-y-3 text-xs">
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newRef}
                    onChange={(e) => setNewRef(e.target.value)}
                    placeholder="Add verified citation..."
                    className="flex-1 min-w-0 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddReference();
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleAddReference}
                    aria-label="Add reference"
                    className="p-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                {activeDoc.referencesList.length === 0 ? (
                  <p className="text-slate-400 leading-relaxed">
                    No citations added yet. Add verified papers or official docs here.
                  </p>
                ) : (
                  <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {activeDoc.referencesList.map((ref, idx) => (
                      <li key={idx} className="flex items-start justify-between gap-2 text-slate-600 dark:text-slate-300">
                        <span className="leading-relaxed">
                          <span className="font-mono text-slate-400 mr-1">{idx + 1}.</span>
                          {ref}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveReference(idx)}
                          aria-label="Remove reference"
                          className="text-slate-400 hover:text-red-500 shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {inspectorTab === 'nlp' && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2 font-mono tabular-nums">
                  <div className="text-slate-500">Tokens: <strong className="text-slate-900 dark:text-white">{nlp.rawTokenCount}</strong></div>
                  <div className="text-slate-500">Filtered: <strong className="text-slate-900 dark:text-white">{nlp.filteredTokenCount}</strong></div>
                  <div className="text-slate-500">Unique: <strong className="text-slate-900 dark:text-white">{nlp.uniqueTerms}</strong></div>
                  <div className="text-slate-500">Sentences: <strong className="text-slate-900 dark:text-white">{nlp.sentenceCount}</strong></div>
                </div>
                <div>
                  <div className="font-medium text-slate-700 dark:text-slate-300 mb-1">Top Keywords</div>
                  <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                    {nlp.topKeywords.map((k) => `${k.term} (${k.count})`).join(' · ') || 'None'}
                  </p>
                </div>
                <div>
                  <div className="font-medium text-slate-700 dark:text-slate-300 mb-1">Extractive Summary</div>
                  <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                    {nlp.extractiveSummary}
                  </p>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Document Preview & Editor Column */}
        <div className="xl:col-span-9 space-y-4">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('sections')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  viewMode === 'sections'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Section Preview &amp; Editor
              </button>
              <button
                type="button"
                onClick={() => setViewMode('raw_md')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  viewMode === 'raw_md'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Full Markdown Source
              </button>
            </div>
          </div>

          {viewMode === 'raw_md' ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-600" />
                  Combined Markdown Document
                </h2>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {countWords(fullMarkdown)} words
                </span>
              </div>
              <pre className="font-mono text-xs leading-relaxed p-4 rounded-lg bg-slate-950 text-slate-100 overflow-x-auto whitespace-pre-wrap max-h-[75vh]">
                {fullMarkdown}
              </pre>
            </div>
          ) : (
            <div className="space-y-5">
              {orderedSections.map((sec) => {
                const isEditing = editingId === sec.id;
                const isRegenerating =
                  regeneratingSectionId === sec.id || sec.status === 'generating';
                const isRefineOpen = refineOpenId === sec.id;

                return (
                  <article
                    key={sec.id}
                    id={`sec-${slugify(sec.title)}`}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 scroll-mt-20"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-200 dark:border-slate-800">
                      <div>
                        <p className="text-xs font-medium text-violet-700 dark:text-violet-400 font-mono tabular-nums">
                          Section {String(sec.order).padStart(2, '0')}
                        </p>
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                          {sec.title}
                        </h2>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <span className="text-xs font-mono tabular-nums text-slate-400 mr-1">
                          {sec.wordCount || countWords(sec.content)}w
                        </span>
                        {!isEditing && (
                          <button
                            type="button"
                            onClick={() => handleStartEdit(sec)}
                            disabled={isRegenerating}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Edit
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setRefineOpenId(isRefineOpen ? null : sec.id)
                          }
                          disabled={isRegenerating || isGeneratingAll}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-md transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          {isRegenerating ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <RefreshCw className="w-3.5 h-3.5" />
                          )}
                          {sec.content ? 'Regenerate' : 'Generate'}
                        </button>
                      </div>
                    </div>

                    {isRefineOpen && (
                      <div className="mb-4 p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5">
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                          Optional refinement instruction for {sec.title}
                        </label>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={refineNote}
                            onChange={(e) => setRefineNote(e.target.value)}
                            placeholder="e.g., Make more concise, add numbered bullet steps..."
                            className="flex-1 px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                          />
                          <div className="flex gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                onRegenerateSection(sec.id, refineNote);
                                setRefineOpenId(null);
                                setRefineNote('');
                              }}
                              className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer"
                            >
                              Run
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRefineOpenId(null);
                                setRefineNote('');
                              }}
                              className="px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {sec.status === 'error' && sec.error && (
                      <div className="mb-4 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg">
                        {sec.error}
                      </div>
                    )}

                    {isEditing ? (
                      <div className="space-y-3">
                        <textarea
                          rows={12}
                          value={draftText}
                          onChange={(e) => setDraftText(e.target.value)}
                          className="w-full p-3.5 font-mono text-xs leading-relaxed bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(sec.id)}
                            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer"
                          >
                            Save Changes
                          </button>
                        </div>
                      </div>
                    ) : isRegenerating ? (
                      <div className="py-8 flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
                        <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                        <span>Drafting {sec.title} from your supplied project details...</span>
                      </div>
                    ) : sec.content.trim() ? (
                      <div className="doc-prose">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {sec.content}
                        </ReactMarkdown>
                      </div>
                    ) : (
                      <p className="text-sm text-slate-400 dark:text-slate-500 py-4">
                        Not generated yet. Click Generate above or run Generate Remaining from the toolbar.
                      </p>
                    )}

                    {sec.missingNotes && sec.missingNotes.length > 0 && sec.content.trim() && (
                      <p className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-amber-700 dark:text-amber-400">
                        Unsupplied source fields flagged for review: {sec.missingNotes.join(', ')}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
