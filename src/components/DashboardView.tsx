import { useMemo, useState } from 'react';
import { FilePlus2, FolderOpen, Search, Trash2, Code2, Sparkles } from 'lucide-react';
import { AppRoute, SavedDocument } from '../types/documentation.ts';
import { countWords } from '../lib/nlp.ts';
import { ORDERED_SECTIONS } from '../lib/templates.ts';

interface DashboardViewProps {
  documents: SavedDocument[];
  onOpenDocument: (doc: SavedDocument) => void;
  onDeleteDocument: (id: string) => void;
  onNavigate: (route: AppRoute) => void;
  onStartSample: () => void;
}

export function DashboardView({
  documents,
  onOpenDocument,
  onDeleteDocument,
  onNavigate,
  onStartSample,
}: DashboardViewProps) {
  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'complete' | 'in_progress'>('all');

  const stats = useMemo(() => {
    const totalWords = documents.reduce(
      (sum, doc) => sum + doc.sections.reduce((s, sec) => s + (sec.wordCount || countWords(sec.content)), 0),
      0
    );
    const completedDocs = documents.filter(
      (doc) => doc.sections.filter((s) => s.status === 'completed').length === ORDERED_SECTIONS.length
    ).length;
    return {
      totalDocs: documents.length,
      completedDocs,
      totalWords,
    };
  }, [documents]);

  const filteredDocs = useMemo(() => {
    return documents.filter((doc) => {
      const doneCount = doc.sections.filter((s) => s.status === 'completed').length;
      const isComplete = doneCount === ORDERED_SECTIONS.length;
      if (filterMode === 'complete' && !isComplete) return false;
      if (filterMode === 'in_progress' && isComplete) return false;

      const q = query.trim().toLowerCase();
      if (!q) return true;
      return (
        doc.input.projectTitle.toLowerCase().includes(q) ||
        doc.input.projectDomain.toLowerCase().includes(q) ||
        (doc.input.technologiesUsed || '').toLowerCase().includes(q)
      );
    });
  }, [documents, query, filterMode]);

  return (
    <div className="space-y-8">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Documentation Dashboard
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Manage locally saved project reports, track section completion, and export polished deliverables.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onStartSample}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            Load Sample
          </button>
          <button
            type="button"
            onClick={() => onNavigate('generate')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FilePlus2 className="w-4 h-4" />
            New Document
          </button>
        </div>
      </div>

      {/* Flat Metric Strip (tabular numerals, single elevation) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
        <div className="px-6 py-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Saved Projects</div>
          <div className="text-3xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            {stats.totalDocs}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Stored locally in browser</div>
        </div>
        <div className="px-6 py-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Fully Drafted (18/18)</div>
          <div className="text-3xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            {stats.completedDocs}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Ready for PDF / MD export</div>
        </div>
        <div className="px-6 py-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Words Written</div>
          <div className="text-3xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            {stats.totalWords.toLocaleString()}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Across all saved drafts</div>
        </div>
      </div>

      {/* Recent Documents Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start">
            {[
              { id: 'all', label: 'All Drafts' },
              { id: 'complete', label: 'Completed' },
              { id: 'in_progress', label: 'In Progress' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id as 'all' | 'complete' | 'in_progress')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filterMode === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, domain, or stack..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
          </div>
        </div>

        {filteredDocs.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <FolderOpen className="w-9 h-9 text-slate-400 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              {documents.length === 0 ? 'No saved documentation yet' : 'No matching documents'}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              {documents.length === 0
                ? 'Start a new 12-field project specification or load the Smart Campus Energy sample project to test the full 18-section workflow.'
                : 'Try adjusting your search query or switching the filter tab.'}
            </p>
            {documents.length === 0 && (
              <div className="mt-5 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('generate')}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
                >
                  Create First Report
                </button>
                <button
                  type="button"
                  onClick={onStartSample}
                  className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                >
                  Load Sample Project
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-6">Project</th>
                  <th className="py-3 px-4">Sections</th>
                  <th className="py-3 px-4 text-right">Words</th>
                  <th className="py-3 px-4">Updated</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {filteredDocs.map((doc) => {
                  const completed = doc.sections.filter((s) => s.status === 'completed').length;
                  const words = doc.sections.reduce(
                    (sum, s) => sum + (s.wordCount || countWords(s.content)),
                    0
                  );
                  return (
                    <tr
                      key={doc.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-6">
                        <div className="font-medium text-slate-900 dark:text-white">
                          {doc.input.projectTitle || 'Untitled Project'}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {doc.input.projectDomain || 'Domain not specified'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                        {completed} / {ORDERED_SECTIONS.length}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                        {words.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {new Date(doc.updatedAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenDocument(doc)}
                            className="px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-md transition-colors cursor-pointer"
                          >
                            Open
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${doc.input.projectTitle}`}
                            onClick={() => onDeleteDocument(doc.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-md transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Deliverable Companion Row */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <Code2 className="w-5 h-5 text-violet-600 dark:text-violet-400 mt-0.5 shrink-0" />
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Python Flask &amp; ReportLab Deliverable Included
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Inspect every requested file (<code className="font-mono text-xs">app.py</code>,{' '}
              <code className="font-mono text-xs">nlp/text_processor.py</code>,{' '}
              <code className="font-mono text-xs">models/generator.py</code>,{' '}
              <code className="font-mono text-xs">utils/pdf_export.py</code>) and download the ready-to-run ZIP for Windows.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('flask')}
          className="px-4 py-2 text-sm font-medium text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800 hover:bg-violet-50 dark:hover:bg-violet-950/50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Open Flask Blueprint
        </button>
      </div>
    </div>
  );
}
