import { useMemo, useState } from 'react';
import { ArrowRight, RotateCcw, Sparkles, AlertCircle } from 'lucide-react';
import { ProjectInput } from '../types/documentation.ts';
import {
  DOCUMENT_TEMPLATES,
  REQUIRED_PROJECT_FIELDS,
} from '../lib/templates.ts';
import { analyzeProjectNLP, checkCompleteness } from '../lib/nlp.ts';

interface GeneratorViewProps {
  input: ProjectInput;
  templateId: string;
  isGenerating: boolean;
  onChangeInput: (next: ProjectInput) => void;
  onChangeTemplate: (id: string) => void;
  onLoadSample: () => void;
  onClearForm: () => void;
  onGenerateAll: () => void;
}

export function GeneratorView({
  input,
  templateId,
  isGenerating,
  onChangeInput,
  onChangeTemplate,
  onLoadSample,
  onClearForm,
  onGenerateAll,
}: GeneratorViewProps) {
  const [validationError, setValidationError] = useState('');

  const nlp = useMemo(() => analyzeProjectNLP(input), [input]);
  const completeness = useMemo(() => checkCompleteness(input, []), [input]);

  const updateField = (key: keyof ProjectInput, value: string) => {
    setValidationError('');
    onChangeInput({ ...input, [key]: value });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.projectTitle.trim()) {
      setValidationError('Project Title is required before generating documentation.');
      return;
    }
    setValidationError('');
    onGenerateAll();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Project Specification Input
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Provide your project details below. Any field left blank will be openly marked rather than fabricated.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-950/70 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Load Sample Project
          </button>
          <button
            type="button"
            onClick={onClearForm}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Clear
          </button>
        </div>
      </div>

      {validationError && (
        <div
          role="alert"
          className="flex items-center gap-2.5 px-4 py-3 text-sm text-red-800 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Form Column */}
        <form onSubmit={handleSubmit} className="xl:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
          {/* Template Selection */}
          <div>
            <label htmlFor="templateSelect" className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
              Documentation Template
            </label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {DOCUMENT_TEMPLATES.map((tpl) => {
                const active = templateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => onChangeTemplate(tpl.id)}
                    className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 dark:border-blue-500'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className={`text-sm font-semibold ${active ? 'text-blue-700 dark:text-blue-300' : 'text-slate-900 dark:text-white'}`}>
                      {tpl.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                      {tpl.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <hr className="border-slate-200 dark:border-slate-800" />

          {/* Core 12 Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="md:col-span-1">
              <label htmlFor="projectTitle" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Project Title <span className="text-red-600">*</span>
              </label>
              <input
                id="projectTitle"
                type="text"
                value={input.projectTitle}
                onChange={(e) => updateField('projectTitle', e.target.value)}
                placeholder="e.g., Smart Campus Energy Monitoring System"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
            </div>

            <div className="md:col-span-1">
              <label htmlFor="projectDomain" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Project Domain
              </label>
              <input
                id="projectDomain"
                type="text"
                value={input.projectDomain}
                onChange={(e) => updateField('projectDomain', e.target.value)}
                placeholder="e.g., AI, NLP, IoT Analytics, Web Engineering"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="projectOverview" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Project Overview
              </label>
              <textarea
                id="projectOverview"
                rows={3}
                value={input.projectOverview}
                onChange={(e) => updateField('projectOverview', e.target.value)}
                placeholder="Summarize what the application does, who uses it, and its primary workflow."
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 resize-y"
              />
            </div>

            <div>
              <label htmlFor="problemStatement" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Problem Statement
              </label>
              <textarea
                id="problemStatement"
                rows={3}
                value={input.problemStatement}
                onChange={(e) => updateField('problemStatement', e.target.value)}
                placeholder="Describe the core challenge or operational pain point being solved."
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 resize-y"
              />
            </div>

            <div>
              <label htmlFor="existingSystem" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Existing System
              </label>
              <textarea
                id="existingSystem"
                rows={3}
                value={input.existingSystem}
                onChange={(e) => updateField('existingSystem', e.target.value)}
                placeholder="Explain current manual workflows or baseline tools and their drawbacks."
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 resize-y"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="proposedSystem" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Proposed System
              </label>
              <textarea
                id="proposedSystem"
                rows={3}
                value={input.proposedSystem}
                onChange={(e) => updateField('proposedSystem', e.target.value)}
                placeholder="Detail your solution architecture, key features, and improvements over the existing approach."
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 resize-y"
              />
            </div>

            <div>
              <label htmlFor="technologiesUsed" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Technologies Used
              </label>
              <input
                id="technologiesUsed"
                type="text"
                value={input.technologiesUsed}
                onChange={(e) => updateField('technologiesUsed', e.target.value)}
                placeholder="e.g., Flask, Bootstrap 5, NLTK, ReportLab, Pandas"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
            </div>

            <div>
              <label htmlFor="programmingLanguages" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Programming Languages
              </label>
              <input
                id="programmingLanguages"
                type="text"
                value={input.programmingLanguages}
                onChange={(e) => updateField('programmingLanguages', e.target.value)}
                placeholder="e.g., Python, JavaScript, HTML5, CSS3"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
            </div>

            <div>
              <label htmlFor="projectObjectives" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Project Objectives
              </label>
              <textarea
                id="projectObjectives"
                rows={3}
                value={input.projectObjectives}
                onChange={(e) => updateField('projectObjectives', e.target.value)}
                placeholder="List measurable functional and technical objectives."
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 resize-y"
              />
            </div>

            <div>
              <label htmlFor="methodology" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Methodology
              </label>
              <textarea
                id="methodology"
                rows={3}
                value={input.methodology}
                onChange={(e) => updateField('methodology', e.target.value)}
                placeholder="Outline development stages, preprocessing pipeline, or modeling workflow."
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 resize-y"
              />
            </div>

            <div>
              <label htmlFor="implementationDetails" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Implementation Details
              </label>
              <textarea
                id="implementationDetails"
                rows={3}
                value={input.implementationDetails}
                onChange={(e) => updateField('implementationDetails', e.target.value)}
                placeholder="Describe backend modules, UI structure, and integration flow."
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 resize-y"
              />
            </div>

            <div>
              <label htmlFor="expectedOutcomes" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Expected Outcomes
              </label>
              <textarea
                id="expectedOutcomes"
                rows={3}
                value={input.expectedOutcomes}
                onChange={(e) => updateField('expectedOutcomes', e.target.value)}
                placeholder="State qualitative or operational outcomes you aim to achieve."
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 resize-y"
              />
            </div>
          </div>

          <hr className="border-slate-200 dark:border-slate-800" />

          {/* Optional Cover Page & Bibliography Metadata */}
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
              Cover Page &amp; References (Optional)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label htmlFor="authorName" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Author Name
                </label>
                <input
                  id="authorName"
                  type="text"
                  value={input.authorName ?? ''}
                  onChange={(e) => updateField('authorName', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>
              <div>
                <label htmlFor="mentorName" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Mentor / Guide
                </label>
                <input
                  id="mentorName"
                  type="text"
                  value={input.mentorName ?? ''}
                  onChange={(e) => updateField('mentorName', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>
              <div>
                <label htmlFor="organizationName" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Organization
                </label>
                <input
                  id="organizationName"
                  type="text"
                  value={input.organizationName ?? ''}
                  onChange={(e) => updateField('organizationName', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>
              <div>
                <label htmlFor="academicYear" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Academic Year
                </label>
                <input
                  id="academicYear"
                  type="text"
                  value={input.academicYear ?? ''}
                  onChange={(e) => updateField('academicYear', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-4">
                <label htmlFor="referencesText" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Verified References (one citation per line)
                </label>
                <textarea
                  id="referencesText"
                  rows={2}
                  value={input.referencesText ?? ''}
                  onChange={(e) => updateField('referencesText', e.target.value)}
                  placeholder="Paste real papers, books, or official framework docs you want included in Section 18."
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 resize-y"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {completeness.requiredProvided} of {REQUIRED_PROJECT_FIELDS.length} core fields supplied ({completeness.completionPercent}%)
            </p>
            <button
              type="submit"
              disabled={isGenerating}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isGenerating ? 'Generating...' : 'Generate 18 Sections'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>

        {/* Live NLP & Completeness Side Panel */}
        <aside className="xl:col-span-4 space-y-5 xl:sticky xl:top-20">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-baseline justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Input Completeness
              </h2>
              <span className="text-sm font-bold font-mono tabular-nums text-blue-700 dark:text-blue-400">
                {completeness.completionPercent}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-600 to-violet-600 transition-all duration-300"
                style={{ width: `${completeness.completionPercent}%` }}
              />
            </div>
            {completeness.missingLabels.length > 0 ? (
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Missing: {completeness.missingLabels.join(', ')}. These will be clearly marked as not provided in generated chapters.
              </p>
            ) : (
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                All 12 core project specification fields are populated.
              </p>
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Live NLP Text Analysis
            </h2>
            <div className="grid grid-cols-2 gap-3 text-xs border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <div className="text-slate-500 dark:text-slate-400">Raw Tokens</div>
                <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                  {nlp.rawTokenCount}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Stop-words Removed</div>
                <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                  {nlp.stopWordsRemoved}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Unique Terms</div>
                <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                  {nlp.uniqueTerms}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Sentences</div>
                <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                  {nlp.sentenceCount}
                </div>
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Extracted Keywords (unigrams &amp; bigrams)
              </div>
              {nlp.topKeywords.length > 0 ? (
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {nlp.topKeywords.map((k) => `${k.term} (${k.count})`).join(' · ')}
                </p>
              ) : (
                <p className="text-xs text-slate-400">
                  Keywords appear as you type project details.
                </p>
              )}
            </div>

            <div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                Extractive Summary
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {nlp.extractiveSummary}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
