import {
  DocumentTemplate,
  ProjectInput,
  SectionDefinition,
  DocSection,
} from '../types/documentation.ts';

export const ORDERED_SECTIONS: SectionDefinition[] = [
  {
    id: 'title_page',
    order: 1,
    title: 'Title Page',
    shortDescription: 'Formal project cover details, domain, author, mentor, and institution metadata.',
    primarySourceFields: ['projectTitle', 'projectDomain', 'authorName', 'mentorName', 'organizationName', 'academicYear'],
  },
  {
    id: 'abstract',
    order: 2,
    title: 'Abstract',
    shortDescription: 'Concise executive summary covering problem, approach, stack, and expected outcomes.',
    primarySourceFields: ['projectTitle', 'projectOverview', 'problemStatement', 'proposedSystem', 'expectedOutcomes'],
  },
  {
    id: 'introduction',
    order: 3,
    title: 'Introduction',
    shortDescription: 'Domain context, project motivation, scope, and high-level overview.',
    primarySourceFields: ['projectTitle', 'projectDomain', 'projectOverview'],
  },
  {
    id: 'problem_statement',
    order: 4,
    title: 'Problem Statement',
    shortDescription: 'Clear articulation of the core challenge and operational pain points.',
    primarySourceFields: ['problemStatement', 'existingSystem'],
  },
  {
    id: 'existing_system',
    order: 5,
    title: 'Existing System',
    shortDescription: 'Baseline workflows, current alternatives, and their practical drawbacks.',
    primarySourceFields: ['existingSystem'],
  },
  {
    id: 'proposed_system',
    order: 6,
    title: 'Proposed System',
    shortDescription: 'Design philosophy, core capabilities, and improvements over existing approaches.',
    primarySourceFields: ['proposedSystem', 'projectOverview'],
  },
  {
    id: 'objectives',
    order: 7,
    title: 'Objectives',
    shortDescription: 'Measurable engineering, functional, and research goals of the project.',
    primarySourceFields: ['projectObjectives', 'expectedOutcomes'],
  },
  {
    id: 'system_requirements',
    order: 8,
    title: 'System Requirements',
    shortDescription: 'Software, language, framework, and hardware requirement specifications.',
    primarySourceFields: ['technologiesUsed', 'programmingLanguages', 'implementationDetails'],
  },
  {
    id: 'methodology',
    order: 9,
    title: 'Methodology',
    shortDescription: 'Step-by-step engineering workflow, data pipeline, or development lifecycle.',
    primarySourceFields: ['methodology', 'proposedSystem'],
  },
  {
    id: 'system_architecture',
    order: 10,
    title: 'System Architecture',
    shortDescription: 'Layered component interaction, data flow, and architectural blueprint.',
    primarySourceFields: ['proposedSystem', 'technologiesUsed', 'methodology'],
  },
  {
    id: 'module_description',
    order: 11,
    title: 'Module Description',
    shortDescription: 'Breakdown of logical subsystems, responsibilities, inputs, and outputs.',
    primarySourceFields: ['proposedSystem', 'implementationDetails', 'methodology'],
  },
  {
    id: 'implementation_details',
    order: 12,
    title: 'Implementation Details',
    shortDescription: 'Technical realization using the supplied languages, frameworks, and tools.',
    primarySourceFields: ['implementationDetails', 'technologiesUsed', 'programmingLanguages'],
  },
  {
    id: 'results_and_discussion',
    order: 13,
    title: 'Results and Discussion',
    shortDescription: 'Evaluation framing grounded in expected outcomes without fabricating test metrics.',
    primarySourceFields: ['expectedOutcomes', 'implementationDetails'],
  },
  {
    id: 'advantages',
    order: 14,
    title: 'Advantages',
    shortDescription: 'Operational, technical, and usability benefits supported by the proposed design.',
    primarySourceFields: ['proposedSystem', 'existingSystem', 'expectedOutcomes'],
  },
  {
    id: 'limitations',
    order: 15,
    title: 'Limitations',
    shortDescription: 'Realistic technical constraints, scope boundaries, and unverified assumptions.',
    primarySourceFields: ['existingSystem', 'implementationDetails', 'methodology'],
  },
  {
    id: 'conclusion',
    order: 16,
    title: 'Conclusion',
    shortDescription: 'Synthesis of project goals, technical approach, and documented deliverables.',
    primarySourceFields: ['projectTitle', 'projectObjectives', 'expectedOutcomes'],
  },
  {
    id: 'future_enhancements',
    order: 17,
    title: 'Future Enhancements',
    shortDescription: 'Practical roadmap for extending functionality, scalability, and validation.',
    primarySourceFields: ['proposedSystem', 'expectedOutcomes', 'technologiesUsed'],
  },
  {
    id: 'references',
    order: 18,
    title: 'References',
    shortDescription: 'User-supplied bibliography entries and verified documentation placeholders.',
    primarySourceFields: ['referencesText', 'technologiesUsed'],
  },
];

export const DOCUMENT_TEMPLATES: DocumentTemplate[] = [
  {
    id: 'academic_internship',
    name: 'AI & Data Science Internship Report',
    description: 'Structured 18-section report tailored for industrial internship evaluations and university submissions.',
    audience: 'Internship students & faculty evaluators',
    toneGuidance: 'Formal, clear, evidence-grounded technical prose suited for internship review at organizations such as Data Alcott Systems.',
    recommendedSections: ORDERED_SECTIONS.map((s) => s.id),
  },
  {
    id: 'engineering_srs',
    name: 'Software Engineering Project Report',
    description: 'Balanced architecture, requirements, module breakdown, and implementation narrative.',
    audience: 'Capstone engineering teams & mentors',
    toneGuidance: 'Crisp, structured software engineering specification style prioritizing clarity, interfaces, and modular boundaries.',
    recommendedSections: ORDERED_SECTIONS.map((s) => s.id),
  },
  {
    id: 'research_paper',
    name: 'Applied Research Technical Draft',
    description: 'Academic exposition emphasizing problem formulation, methodology, discussion, and future work.',
    audience: 'Graduate researchers & technical reviewers',
    toneGuidance: 'Analytical, cautious academic voice distinguishing documented inputs from unverified empirical claims.',
    recommendedSections: ORDERED_SECTIONS.map((s) => s.id),
  },
];

export const EMPTY_PROJECT_INPUT: ProjectInput = {
  projectTitle: '',
  projectDomain: '',
  projectOverview: '',
  problemStatement: '',
  existingSystem: '',
  proposedSystem: '',
  technologiesUsed: '',
  programmingLanguages: '',
  projectObjectives: '',
  methodology: '',
  implementationDetails: '',
  expectedOutcomes: '',
  authorName: '',
  mentorName: '',
  organizationName: 'Data Alcott Systems',
  academicYear: '2026',
  referencesText: '',
};

export const SAMPLE_PROJECT_INPUT: ProjectInput = {
  projectTitle: 'Smart Campus Energy Monitoring and Anomaly Detection System',
  projectDomain: 'Artificial Intelligence, IoT Analytics & Sustainable Systems',
  projectOverview:
    'A web-based monitoring and analytical platform that ingests hourly electricity consumption logs from university building meters, cleans missing sensor readings, visualizes usage trends by department, and flags abnormal load spikes using unsupervised machine learning.',
  problemStatement:
    'Campus facility teams currently review monthly utility bills weeks after consumption occurs. Because abnormal overnight HVAC loads, faulty meters, and peak-hour surges go unnoticed until billing cycles close, operational teams lack timely insights to curb avoidable energy waste.',
  existingSystem:
    'Facility managers export spreadsheet CSV files from isolated meter dashboards and manually inspect totals once a month. This workflow is time-consuming, prone to formula errors, lacks cross-building comparison, and provides no automated anomaly flagging.',
  proposedSystem:
    'An integrated analytics dashboard backed by a Python REST service that validates uploaded CSV/API meter streams, computes baseline consumption profiles per building, executes Isolation Forest anomaly detection, and presents prioritized alert lists alongside daily and weekly load charts.',
  technologiesUsed:
    'Flask, Bootstrap 5, Pandas, Scikit-learn, Plotly.js, NumPy, CSV/JSON local storage',
  programmingLanguages: 'Python, JavaScript, HTML5, CSS3',
  projectObjectives:
    '1. Automate ingestion and cleaning of multi-building electricity meter logs.\n2. Identify abnormal power spikes relative to historical weekday/weekend baselines.\n3. Deliver an accessible web dashboard for facility supervisors without requiring SQL expertise.\n4. Export structured monthly anomaly summaries for energy audit reviews.',
  methodology:
    'Follows an iterative data science lifecycle: (a) Data collection and schema validation, (b) Preprocessing including timestamp alignment, deduplication, and linear interpolation of short gaps, (c) Feature engineering for hour-of-day, day-of-week, and rolling 7-day averages, (d) Isolation Forest model training per building profile, (e) Dashboard visualization and alert threshold tuning with supervisor feedback.',
  implementationDetails:
    'Backend routes built with Flask handle CSV ingestion, preprocessing through Pandas DataFrames, and Isolation Forest scoring via Scikit-learn. Processed summaries are cached as JSON artifacts inside a local folder. The responsive frontend renders interactive load curves and flagged anomaly tables using Bootstrap 5 and Plotly.js, with CSV and printable summary exports.',
  expectedOutcomes:
    'Faster identification of unusual electricity spikes compared to manual monthly bill reviews, unified visibility across campus buildings in a single browser interface, and reproducible anomaly audit reports generated directly from meter logs.',
  authorName: 'Ananya Deshmukh',
  mentorName: 'Karthik Ramanathan (Senior Data Scientist)',
  organizationName: 'Data Alcott Systems',
  academicYear: '2026',
  referencesText:
    'Liu, F. T., Ting, K. M., & Zhou, Z.-H. (2008). Isolation Forest. Eighth IEEE International Conference on Data Mining.\nPedregosa, F., et al. (2011). Scikit-learn: Machine Learning in Python. Journal of Machine Learning Research.\nMcKinney, W. (2010). Data Structures for Statistical Computing in Python. SciPy Proceedings.',
};

export const INPUT_FIELD_LABELS: Record<keyof ProjectInput, string> = {
  projectTitle: 'Project Title',
  projectDomain: 'Project Domain',
  projectOverview: 'Project Overview',
  problemStatement: 'Problem Statement',
  existingSystem: 'Existing System',
  proposedSystem: 'Proposed System',
  technologiesUsed: 'Technologies Used',
  programmingLanguages: 'Programming Languages',
  projectObjectives: 'Project Objectives',
  methodology: 'Methodology',
  implementationDetails: 'Implementation Details',
  expectedOutcomes: 'Expected Outcomes',
  authorName: 'Author Name',
  mentorName: 'Mentor / Guide',
  organizationName: 'Organization / Institution',
  academicYear: 'Academic Year',
  referencesText: 'References',
};

export const REQUIRED_PROJECT_FIELDS: Array<keyof ProjectInput> = [
  'projectTitle',
  'projectDomain',
  'projectOverview',
  'problemStatement',
  'existingSystem',
  'proposedSystem',
  'technologiesUsed',
  'programmingLanguages',
  'projectObjectives',
  'methodology',
  'implementationDetails',
  'expectedOutcomes',
];

export function createEmptySections(): DocSection[] {
  return ORDERED_SECTIONS.map((def) => ({
    id: def.id,
    order: def.order,
    title: def.title,
    content: '',
    status: 'pending',
    wordCount: 0,
    missingNotes: [],
  }));
}

export function getTemplateById(id: string): DocumentTemplate {
  return DOCUMENT_TEMPLATES.find((t) => t.id === id) ?? DOCUMENT_TEMPLATES[0];
}
