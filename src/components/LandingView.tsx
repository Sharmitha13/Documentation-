import { useState } from 'react';
import { ArrowRight, BookOpen, Code2, FileText, Layers } from 'lucide-react';
import { AppRoute } from '../types/documentation.ts';
import { DOCUMENT_TEMPLATES, ORDERED_SECTIONS } from '../lib/templates.ts';

interface LandingViewProps {
  onNavigate: (route: AppRoute) => void;
  onStartSample: () => void;
}

const HERO_IMG = '/src/assets/images/hero_doc_workspace_1798732022088.jpg';
const ARCH_IMG = '/src/assets/images/about_architecture_visual_1798732022473.jpg';
const TEMPLATE_IMG = '/src/assets/images/template_showcase_desk_1798732023226.jpg';

export function LandingView({ onNavigate, onStartSample }: LandingViewProps) {
  const [heroError, setHeroError] = useState(false);
  const [archError, setArchError] = useState(false);
  const [tplError, setTplError] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Strictly 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            DocAlcott
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#workflow" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Workflow
            </a>
            <a href="#templates" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Templates
            </a>
            <button
              type="button"
              onClick={() => onNavigate('flask')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Flask Code
            </button>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              About
            </button>
          </nav>

          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open Studio
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-medium text-blue-700 dark:text-blue-400 mb-3">
              AI &amp; Data Science Internship · Data Alcott Systems
            </p>
            <h1 className="text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.12] mb-5">
              Turn project specs into complete technical documentation.
            </h1>
            <p className="text-base lg:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl mb-8">
              An AI-powered documentation workspace combining NLP keyword extraction, structured
              18-section generation, inline Markdown editing, honest missing-input flagging, and
              formatted PDF export.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('generate')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Create Documentation
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onStartSample}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Load Sample Project
              </button>
            </div>
            <p className="mt-6 text-xs text-slate-500 dark:text-slate-400">
              No database required · Exports PDF, Markdown (.md), and TXT · Includes downloadable Flask source
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[300px] lg:min-h-[390px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-900">
              {!heroError ? (
                <img
                  src={HERO_IMG}
                  alt="Modern engineering desk with structured bound project reports and laptop layout"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-blue-50 to-violet-50 dark:from-slate-900 dark:to-slate-800">
                  <FileText className="w-10 h-10 text-blue-600 mb-3" />
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    18-Section Structured Documentation Workspace
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Full-width 4-column summary strip */}
        <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 border-t border-b border-slate-200 dark:border-slate-800 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
          {[
            { label: 'Ordered Sections', value: `${ORDERED_SECTIONS.length}`, note: 'Title page to References' },
            { label: 'Input Fields', value: '12', note: 'Guided academic & tech form' },
            { label: 'Export Formats', value: '3', note: 'PDF, Markdown, Plain Text' },
            { label: 'Flask Blueprint', value: '15 files', note: 'Ready for Windows local run' },
          ].map((item) => (
            <div key={item.label} className="px-6 py-5">
              <div className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {item.value}
              </div>
              <div className="text-sm font-medium text-slate-700 dark:text-slate-300 mt-0.5">
                {item.label}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {item.note}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Workflow Section */}
      <section id="workflow" className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5">
            <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 aspect-[4/3]">
              {!archError ? (
                <img
                  src={ARCH_IMG}
                  alt="Modular layered documentation processing architecture rendering"
                  referrerPolicy="no-referrer"
                  onError={() => setArchError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Layers className="w-10 h-10 text-violet-600" />
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7">
            <h2 className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-4">
              Built for accuracy, not invented metrics.
            </h2>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed mb-8 max-w-2xl">
              Every generated section is anchored strictly to the information you enter. Unsupplied
              inputs, test results, and references are flagged openly so evaluators and students
              can verify every claim prior to submission.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-1.5">
                  01. Live NLP Preprocessing
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Tokenization, stop-word removal, unigram/bigram keyword scoring, and extractive
                  summarization run directly on your project inputs.
                </p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-1.5">
                  02. Section-by-Section Drafting
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Draft all 18 sections sequentially with live status updates and regenerate any
                  individual chapter with custom refinement notes.
                </p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-1.5">
                  03. Inline Markdown Editing
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Inspect rendered academic typography alongside raw Markdown editors, automatic
                  Table of Contents links, and diagram suggestions.
                </p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-1.5">
                  04. Python &amp; Flask Codebase
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Browse and download the matching modular Flask, NLTK, Hugging Face Transformers,
                  and ReportLab project bundle as a ready-to-run ZIP.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Templates & Deliverable Section */}
      <section id="templates" className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50">
        <div className="max-w-7xl mx-auto px-6 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-7">
              <h2 className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-3">
                Structured templates for every submission
              </h2>
              <p className="text-sm lg:text-base text-slate-600 dark:text-slate-400 mb-8 max-w-xl">
                Choose a tone and reporting frame designed for internship evaluations, engineering
                capstones, or applied research drafts.
              </p>

              <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
                {DOCUMENT_TEMPLATES.map((tpl, idx) => (
                  <div key={tpl.id} className="py-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                        0{idx + 1}. {tpl.name}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-lg">
                        {tpl.description}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-500 mt-2">
                        {tpl.audience} · {tpl.recommendedSections.length} sections
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('generate')}
                      className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Use template
                    </button>
                  </div>
                ))}
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('flask')}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Code2 className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                  Inspect Python Flask Project
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  Read Architecture Guide
                </button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 aspect-[4/3]">
                {!tplError ? (
                  <img
                    src={TEMPLATE_IMG}
                    alt="Minimalist flat-lay of printed engineering report pages and bound thesis notebook"
                    referrerPolicy="no-referrer"
                    onError={() => setTplError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <FileText className="w-10 h-10 text-blue-600" />
                  </div>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 leading-relaxed">
                PDF exports render with A4 margins, dedicated cover page, automatic Table of
                Contents, section separators, and running page numbers.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span>AI Project Documentation Assistant · Data Alcott Systems Internship</span>
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => onNavigate('dashboard')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
              Dashboard
            </button>
            <button type="button" onClick={() => onNavigate('flask')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
              Flask Bundle
            </button>
            <button type="button" onClick={() => onNavigate('about')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
              About
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
