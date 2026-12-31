export interface ProjectInput {
  projectTitle: string;
  projectDomain: string;
  projectOverview: string;
  problemStatement: string;
  existingSystem: string;
  proposedSystem: string;
  technologiesUsed: string;
  programmingLanguages: string;
  projectObjectives: string;
  methodology: string;
  implementationDetails: string;
  expectedOutcomes: string;
  authorName?: string;
  mentorName?: string;
  organizationName?: string;
  academicYear?: string;
  referencesText?: string;
}

export type SectionId =
  | 'title_page'
  | 'abstract'
  | 'introduction'
  | 'problem_statement'
  | 'existing_system'
  | 'proposed_system'
  | 'objectives'
  | 'system_requirements'
  | 'methodology'
  | 'system_architecture'
  | 'module_description'
  | 'implementation_details'
  | 'results_and_discussion'
  | 'advantages'
  | 'limitations'
  | 'conclusion'
  | 'future_enhancements'
  | 'references';

export interface SectionDefinition {
  id: SectionId;
  order: number;
  title: string;
  shortDescription: string;
  primarySourceFields: Array<keyof ProjectInput>;
}

export type SectionStatus = 'pending' | 'generating' | 'completed' | 'error';

export interface DocSection {
  id: SectionId;
  order: number;
  title: string;
  content: string;
  status: SectionStatus;
  error?: string;
  wordCount: number;
  missingNotes: string[];
  updatedAt?: string;
  isEdited?: boolean;
}

export interface DocumentTemplate {
  id: string;
  name: string;
  description: string;
  audience: string;
  toneGuidance: string;
  recommendedSections: SectionId[];
}

export interface KeywordItem {
  term: string;
  count: number;
  score: number;
}

export interface NLPAnalysis {
  cleanedText: string;
  rawTokenCount: number;
  filteredTokenCount: number;
  stopWordsRemoved: number;
  uniqueTerms: number;
  sentenceCount: number;
  wordCount: number;
  estimatedReadingMinutes: number;
  sampleTokens: string[];
  topKeywords: KeywordItem[];
  extractiveSummary: string;
}

export interface CompletenessFieldStatus {
  field: keyof ProjectInput;
  label: string;
  provided: boolean;
  wordCount: number;
}

export interface CompletenessReport {
  requiredProvided: number;
  requiredTotal: number;
  completionPercent: number;
  fields: CompletenessFieldStatus[];
  missingLabels: string[];
  sectionCountCompleted: number;
  sectionCountTotal: number;
  totalDocWords: number;
  estimatedPages: number;
  recommendations: string[];
}

export interface DiagramSuggestion {
  id: string;
  title: string;
  sectionTitle: string;
  diagramType: string;
  purpose: string;
  suggestedTools: string;
  keyElements: string[];
}

export interface SavedDocument {
  id: string;
  templateId: string;
  input: ProjectInput;
  sections: DocSection[];
  referencesList: string[];
  diagramSuggestions: DiagramSuggestion[];
  createdAt: string;
  updatedAt: string;
  nlpSummary?: NLPAnalysis;
}

export type AppRoute =
  | 'landing'
  | 'dashboard'
  | 'generate'
  | 'preview'
  | 'flask'
  | 'about';

export interface FlaskFileEntry {
  path: string;
  language: string;
  description: string;
  content: string;
}
