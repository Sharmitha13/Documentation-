import {
  CompletenessFieldStatus,
  CompletenessReport,
  DiagramSuggestion,
  DocSection,
  KeywordItem,
  NLPAnalysis,
  ProjectInput,
} from '../types/documentation.ts';
import { INPUT_FIELD_LABELS, REQUIRED_PROJECT_FIELDS } from './templates.ts';

// Comprehensive English stop-word set matching standard NLTK corpora
const STOP_WORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and',
  'any', 'are', 'aren', 'as', 'at', 'be', 'because', 'been', 'before', 'being',
  'below', 'between', 'both', 'but', 'by', 'can', 'could', 'did', 'do', 'does',
  'doing', 'down', 'during', 'each', 'few', 'for', 'from', 'further', 'had',
  'has', 'have', 'having', 'he', 'her', 'here', 'hers', 'herself', 'him',
  'himself', 'his', 'how', 'i', 'if', 'in', 'into', 'is', 'it', 'its', 'itself',
  'just', 'me', 'more', 'most', 'my', 'myself', 'no', 'nor', 'not', 'now', 'of',
  'off', 'on', 'once', 'only', 'or', 'other', 'our', 'ours', 'ourselves', 'out',
  'over', 'own', 'same', 'she', 'should', 'so', 'some', 'such', 'than', 'that',
  'the', 'their', 'theirs', 'them', 'themselves', 'then', 'there', 'these',
  'they', 'this', 'those', 'through', 'to', 'too', 'under', 'until', 'up',
  'very', 'was', 'we', 'were', 'what', 'when', 'where', 'which', 'while', 'who',
  'whom', 'why', 'will', 'with', 'would', 'you', 'your', 'yours', 'yourself',
  'also', 'using', 'used', 'based', 'without', 'within', 'across', 'upon',
]);

export function preprocessText(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function tokenizeWords(text: string): string[] {
  const cleaned = text.toLowerCase().replace(/[^a-z0-9\s\-+.#/]/g, ' ');
  return cleaned
    .split(/\s+/)
    .map((tok) => tok.replace(/^[-./]+|[-./]+$/g, ''))
    .filter((tok) => tok.length >= 2);
}

export function segmentSentences(text: string): string[] {
  const cleaned = preprocessText(text).replace(/\n+/g, '. ');
  return cleaned
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12 && /[a-zA-Z]/.test(s));
}

export function removeStopWords(tokens: string[]): string[] {
  return tokens.filter((tok) => !STOP_WORDS.has(tok) && !/^\d+$/.test(tok));
}

export function extractKeywords(tokens: string[], topN = 12): KeywordItem[] {
  const filtered = removeStopWords(tokens);
  const counts = new Map<string, number>();

  for (const term of filtered) {
    if (term.length < 3) continue;
    counts.set(term, (counts.get(term) ?? 0) + 1);
  }

  // Include high-signal bigrams that appear more than once
  for (let i = 0; i < filtered.length - 1; i++) {
    const a = filtered[i];
    const b = filtered[i + 1];
    if (a.length >= 3 && b.length >= 3 && a !== b) {
      const bigram = `${a} ${b}`;
      counts.set(bigram, (counts.get(bigram) ?? 0) + 0.6);
    }
  }

  const maxCount = Math.max(1, ...Array.from(counts.values()));
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .map(([term, rawCount]) => ({
      term,
      count: Math.round(rawCount),
      score: Number((rawCount / maxCount).toFixed(2)),
    }));
}

export function summarizeExtractive(text: string, maxSentences = 3): string {
  const sentences = segmentSentences(text);
  if (sentences.length <= maxSentences) {
    return sentences.join(' ');
  }

  const tokens = tokenizeWords(text);
  const filtered = removeStopWords(tokens);
  const freq = new Map<string, number>();
  for (const t of filtered) {
    freq.set(t, (freq.get(t) ?? 0) + 1);
  }

  const scored = sentences.map((sentence, index) => {
    const sTokens = removeStopWords(tokenizeWords(sentence));
    const uniqueTokens = new Set(sTokens);
    let score = 0;
    uniqueTokens.forEach((tok) => {
      score += freq.get(tok) ?? 0;
    });
    // Normalize slightly for length & reward early context sentences mildly
    const norm = Math.sqrt(Math.max(1, sTokens.length));
    const positionBoost = index === 0 ? 1.15 : 1.0;
    return {
      sentence,
      index,
      score: (score / norm) * positionBoost,
    };
  });

  const top = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, maxSentences)
    .sort((a, b) => a.index - b.index);

  return top.map((item) => item.sentence).join(' ');
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function combineInputText(input: ProjectInput): string {
  return [
    input.projectTitle,
    input.projectDomain,
    input.projectOverview,
    input.problemStatement,
    input.existingSystem,
    input.proposedSystem,
    input.projectObjectives,
    input.methodology,
    input.implementationDetails,
    input.expectedOutcomes,
  ]
    .map((val) => (val ?? '').trim())
    .filter(Boolean)
    .join('\n\n');
}

export function analyzeProjectNLP(input: ProjectInput): NLPAnalysis {
  const combined = combineInputText(input);
  const cleanedText = preprocessText(combined);
  const rawTokens = tokenizeWords(cleanedText);
  const filteredTokens = removeStopWords(rawTokens);
  const sentences = segmentSentences(cleanedText);
  const uniqueSet = new Set(filteredTokens);
  const keywords = extractKeywords(rawTokens, 12);
  const summarySource = [
    input.projectOverview,
    input.problemStatement,
    input.proposedSystem,
    input.expectedOutcomes,
  ]
    .filter(Boolean)
    .join(' ');
  const extractiveSummary = summarySource
    ? summarizeExtractive(summarySource, 3)
    : 'Enter project overview, problem statement, or proposed system details to compute an extractive summary.';

  const wordCount = countWords(cleanedText);
  const estimatedReadingMinutes = Math.max(1, Math.ceil(wordCount / 220));

  return {
    cleanedText,
    rawTokenCount: rawTokens.length,
    filteredTokenCount: filteredTokens.length,
    stopWordsRemoved: Math.max(0, rawTokens.length - filteredTokens.length),
    uniqueTerms: uniqueSet.size,
    sentenceCount: sentences.length,
    wordCount,
    estimatedReadingMinutes,
    sampleTokens: filteredTokens.slice(0, 18),
    topKeywords: keywords,
    extractiveSummary,
  };
}

export function checkCompleteness(
  input: ProjectInput,
  sections: DocSection[]
): CompletenessReport {
  const fields: CompletenessFieldStatus[] = REQUIRED_PROJECT_FIELDS.map((field) => {
    const val = (input[field] ?? '').trim();
    return {
      field,
      label: INPUT_FIELD_LABELS[field],
      provided: val.length > 0,
      wordCount: countWords(val),
    };
  });

  const requiredProvided = fields.filter((f) => f.provided).length;
  const requiredTotal = fields.length;
  const completionPercent = Math.round((requiredProvided / requiredTotal) * 100);
  const missingLabels = fields.filter((f) => !f.provided).map((f) => f.label);

  const sectionCountCompleted = sections.filter((s) => s.status === 'completed').length;
  const totalDocWords = sections.reduce((sum, s) => sum + (s.wordCount || countWords(s.content)), 0);
  const estimatedPages = Math.max(1, Math.ceil(totalDocWords / 360));

  const recommendations: string[] = [];
  if (missingLabels.length > 0) {
    recommendations.push(
      `Add missing input fields (${missingLabels.slice(0, 4).join(', ')}${missingLabels.length > 4 ? ` +${missingLabels.length - 4} more` : ''}) so sections rely on real facts instead of placeholders.`
    );
  }
  if (!input.referencesText?.trim()) {
    recommendations.push('Supply real papers, books, or official docs in References to avoid empty citation placeholders.');
  }
  const thinFields = fields.filter((f) => f.provided && f.wordCount < 10 && f.field !== 'projectTitle' && f.field !== 'projectDomain' && f.field !== 'programmingLanguages');
  if (thinFields.length > 0) {
    recommendations.push(
      `Expand brief entries (${thinFields.slice(0, 3).map((f) => f.label).join(', ')}) with concrete technical specifics for deeper chapters.`
    );
  }
  if (sectionCountCompleted > 0 && sectionCountCompleted < sections.length) {
    recommendations.push(
      `${sections.length - sectionCountCompleted} section(s) are still pending or errored. Regenerate them from the workspace outline.`
    );
  }

  return {
    requiredProvided,
    requiredTotal,
    completionPercent,
    fields,
    missingLabels,
    sectionCountCompleted,
    sectionCountTotal: sections.length,
    totalDocWords,
    estimatedPages,
    recommendations,
  };
}

export function buildDiagramSuggestions(input: ProjectInput): DiagramSuggestion[] {
  const title = input.projectTitle.trim() || 'the project';
  const techs = input.technologiesUsed.trim() || 'core application components';
  return [
    {
      id: 'fig_architecture',
      title: `High-Level System Architecture of ${title}`,
      sectionTitle: 'System Architecture',
      diagramType: 'Layered Block Diagram',
      purpose: 'Show how presentation, processing, AI/analytics, and export or storage layers interact end to end.',
      suggestedTools: 'Draw.io, Lucidchart, or Mermaid',
      keyElements: ['User Interface Layer', 'Backend Controller / API', techs, 'Data Preprocessing / Storage'],
    },
    {
      id: 'fig_dataflow',
      title: 'End-to-End Data Flow Diagram (DFD Level 0 & Level 1)',
      sectionTitle: 'Methodology',
      diagramType: 'Data Flow Diagram',
      purpose: 'Trace how raw user inputs are validated, transformed, analyzed, and converted into final outputs.',
      suggestedTools: 'Draw.io, Whimsical, or PlantUML',
      keyElements: ['External User Input', 'Validation & Cleaning', 'Core Processing Module', 'Generated Output / Reports'],
    },
    {
      id: 'fig_usecase',
      title: 'Primary User Workflow & Use Case Diagram',
      sectionTitle: 'Proposed System',
      diagramType: 'UML Use Case Diagram',
      purpose: 'Clarify system actors and the distinct functional capabilities available to each user role.',
      suggestedTools: 'StarUML, Mermaid, or Draw.io',
      keyElements: ['Primary User Actor', 'Input / Configuration', 'Core Processing Trigger', 'Preview & Export Actions'],
    },
    {
      id: 'fig_module_seq',
      title: 'Request-Response Sequence Diagram',
      sectionTitle: 'Implementation Details',
      diagramType: 'UML Sequence Diagram',
      purpose: 'Illustrate step-by-step communication between frontend controls, backend endpoints, and helper modules.',
      suggestedTools: 'Mermaid Sequence or PlantUML',
      keyElements: ['Browser Client', 'API Endpoint', 'Core Processing Engine', 'Artifact Exporter'],
    },
    {
      id: 'fig_comparison',
      title: 'Existing vs. Proposed Workflow Comparison',
      sectionTitle: 'Existing System',
      diagramType: 'Side-by-Side Swimlane',
      purpose: 'Visually contrast manual steps in the existing workflow against automated steps in the proposed solution.',
      suggestedTools: 'Figma, Canva, or Draw.io',
      keyElements: ['Manual Bottlenecks', 'Automated Pipeline Steps', 'Error Reduction Points', 'Output Turnaround'],
    },
  ];
}

export function buildMarkdownDocument(
  input: ProjectInput,
  sections: DocSection[],
  referencesList: string[]
): string {
  const ordered = [...sections].sort((a, b) => a.order - b.order);
  const title = input.projectTitle.trim() || 'Untitled Project Documentation';

  const tocLines = ordered.map(
    (s) => `${s.order}. [${s.title}](#${slugify(s.title)})`
  );

  const lines: string[] = [
    `# ${title}`,
    '',
    '---',
    '',
    '## Table of Contents',
    '',
    ...tocLines,
    '',
    '---',
    '',
  ];

  for (const section of ordered) {
    lines.push(`## ${section.order}. ${section.title}`);
    lines.push('');
    if (section.id === 'references' && !section.content.trim()) {
      if (referencesList.length > 0) {
        referencesList.forEach((ref, idx) => {
          lines.push(`${idx + 1}. ${ref}`);
        });
      } else {
        lines.push('No references were supplied by the user. Add verified citations before final submission.');
      }
    } else if (section.content.trim()) {
      lines.push(section.content.trim());
    } else {
      lines.push('*This section has not yet been generated.*');
    }
    lines.push('');
    lines.push('---');
    lines.push('');
  }

  return lines.join('\n');
}

export function buildPlainTextDocument(
  input: ProjectInput,
  sections: DocSection[],
  referencesList: string[]
): string {
  const md = buildMarkdownDocument(input, sections, referencesList);
  return md
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/`{1,3}([\s\S]*?)`{1,3}/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^---$/gm, '----------------------------------------------------------------')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}
