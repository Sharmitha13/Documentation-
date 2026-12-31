import { Code2, FileText } from 'lucide-react';
import { AppRoute } from '../types/documentation.ts';

interface AboutViewProps {
  onNavigate: (route: AppRoute) => void;
}

export function AboutView({ onNavigate }: AboutViewProps) {
  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <p className="text-sm font-medium text-blue-700 dark:text-blue-400 mb-1.5">
          Data Alcott Systems · AI &amp; Data Science Internship Project
        </p>
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          About AI Project Documentation Assistant
        </h1>
        <p className="text-sm lg:text-base text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">
          This application helps students, researchers, and software developers transform structured
          project specifications into cohesive 18-section documentation without writing repetitive
          boilerplate from scratch—and without inventing unverified metrics, technologies, or citations.
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          Core Architecture
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-white mb-1">
              Live Interactive Workspace
            </h3>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Runs in this browser with an Express backend handling section-by-section Generative AI
              drafting, live NLP keyword extraction and extractive summarization, local browser
              draft persistence, Markdown editing, and PDFKit binary PDF generation.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-white mb-1">
              Downloadable Python / Flask Codebase
            </h3>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Includes the full modular folder structure using Flask, Bootstrap 5, NLTK,
              Hugging Face Transformers (<code className="font-mono text-xs">google/flan-t5-base</code>),
              Markdown, JSON template dictionaries, and ReportLab PDF export—ready for local Windows runs.
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          Verification &amp; Testing Guide
        </h2>
        <ol className="list-decimal pl-5 space-y-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <li>Open <strong>New Document</strong> and click <strong>Load Sample Project</strong> to populate all 12 specification fields.</li>
          <li>Observe the live NLP panel updating token counts, stop-word removal, bigram keywords, and extractive summary.</li>
          <li>Click <strong>Generate 18 Sections</strong> to draft each chapter sequentially with real-time progress tracking.</li>
          <li>In the preview workspace, click <strong>Edit</strong> on any chapter to customize text, or <strong>Regenerate</strong> with a refinement note.</li>
          <li>Check the <strong>Audit</strong>, <strong>Diagrams</strong>, <strong>Refs</strong>, and <strong>NLP</strong> inspector tabs for completeness checks and visual figure prompts.</li>
          <li>Download your final report in <strong>PDF</strong>, <strong>Markdown (.md)</strong>, or <strong>Text (.txt)</strong>.</li>
        </ol>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => onNavigate('generate')}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
        >
          <FileText className="w-4 h-4" />
          Start Documentation
        </button>
        <button
          type="button"
          onClick={() => onNavigate('flask')}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
        >
          <Code2 className="w-4 h-4" />
          Browse Flask Source Code
        </button>
      </div>
    </div>
  );
}
