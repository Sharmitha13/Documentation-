import { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  FilePlus2,
  FileText,
  Code2,
  Info,
  Sun,
  Moon,
  Menu,
  X,
  Home,
} from 'lucide-react';
import {
  AppRoute,
  ProjectInput,
  SavedDocument,
  SectionId,
} from './types/documentation.ts';
import {
  DOCUMENT_TEMPLATES,
  EMPTY_PROJECT_INPUT,
  ORDERED_SECTIONS,
  SAMPLE_PROJECT_INPUT,
  createEmptySections,
} from './lib/templates.ts';
import { buildDiagramSuggestions, countWords } from './lib/nlp.ts';
import { LandingView } from './components/LandingView.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { GeneratorView } from './components/GeneratorView.tsx';
import { PreviewWorkspace } from './components/PreviewWorkspace.tsx';
import { FlaskExplorerView } from './components/FlaskExplorerView.tsx';
import { AboutView } from './components/AboutView.tsx';

const STORAGE_DOCS_KEY = 'docalcott_saved_documents_v1';
const STORAGE_THEME_KEY = 'docalcott_theme_v1';

function loadSavedDocs(): SavedDocument[] {
  try {
    const raw = localStorage.getItem(STORAGE_DOCS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>('landing');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [savedDocs, setSavedDocs] = useState<SavedDocument[]>(loadSavedDocs);
  const [activeDocId, setActiveDocId] = useState<string | null>(null);

  const [draftInput, setDraftInput] = useState<ProjectInput>(EMPTY_PROJECT_INPUT);
  const [templateId, setTemplateId] = useState<string>(DOCUMENT_TEMPLATES[0].id);

  const [isGeneratingAll, setIsGeneratingAll] = useState(false);
  const [regeneratingSectionId, setRegeneratingSectionId] = useState<SectionId | null>(null);
  const [generationError, setGenerationError] = useState('');
  const abortFlagRef = useRef(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(STORAGE_THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DOCS_KEY, JSON.stringify(savedDocs));
    } catch {
      // ignore storage errors
    }
  }, [savedDocs]);

  const activeDoc =
    savedDocs.find((d) => d.id === activeDocId) ?? savedDocs[0] ?? null;

  const upsertDocument = (doc: SavedDocument) => {
    setSavedDocs((prev) => {
      const exists = prev.some((d) => d.id === doc.id);
      if (exists) {
        return prev.map((d) => (d.id === doc.id ? doc : d));
      }
      return [doc, ...prev];
    });
  };

  const navigate = (next: AppRoute) => {
    setRoute(next);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartSample = () => {
    setDraftInput({ ...SAMPLE_PROJECT_INPUT });
    navigate('generate');
  };

  const generateSingleSectionRequest = async (
    input: ProjectInput,
    tplId: string,
    sectionId: SectionId,
    customInstruction?: string
  ) => {
    const res = await fetch('/api/generate-section', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        input,
        sectionId,
        templateId: tplId,
        customInstruction,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Failed to generate section "${sectionId}".`);
    }
    return data as {
      sectionId: SectionId;
      content: string;
      wordCount: number;
      missingNotes: string[];
      updatedAt: string;
    };
  };

  const runSequentialGeneration = async (
    doc: SavedDocument,
    targetSectionIds: SectionId[]
  ) => {
    abortFlagRef.current = false;
    setIsGeneratingAll(true);
    setGenerationError('');

    let currentDoc = doc;

    for (const secId of targetSectionIds) {
      if (abortFlagRef.current) break;

      currentDoc = {
        ...currentDoc,
        updatedAt: new Date().toISOString(),
        sections: currentDoc.sections.map((s) =>
          s.id === secId ? { ...s, status: 'generating', error: undefined } : s
        ),
      };
      upsertDocument(currentDoc);

      try {
        const result = await generateSingleSectionRequest(
          currentDoc.input,
          currentDoc.templateId,
          secId
        );
        currentDoc = {
          ...currentDoc,
          updatedAt: new Date().toISOString(),
          sections: currentDoc.sections.map((s) =>
            s.id === secId
              ? {
                  ...s,
                  status: 'completed',
                  content: result.content,
                  wordCount: result.wordCount,
                  missingNotes: result.missingNotes,
                  updatedAt: result.updatedAt,
                  error: undefined,
                }
              : s
          ),
        };
        upsertDocument(currentDoc);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Generation error.';
        currentDoc = {
          ...currentDoc,
          updatedAt: new Date().toISOString(),
          sections: currentDoc.sections.map((s) =>
            s.id === secId ? { ...s, status: 'error', error: message } : s
          ),
        };
        upsertDocument(currentDoc);
        setGenerationError(message);

        // Stop early on authorization or missing key failures so we don't spam 18 failing requests
        if (
          message.includes('GEMINI_API_KEY') ||
          message.includes('Settings > Secrets') ||
          message.includes('authorized')
        ) {
          break;
        }
      }
    }

    setIsGeneratingAll(false);
  };

  const handleGenerateAll = async () => {
    const referencesList = (draftInput.referencesText || '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    const now = new Date().toISOString();
    const newDoc: SavedDocument = {
      id: `doc_${Date.now()}`,
      templateId,
      input: { ...draftInput },
      sections: createEmptySections(),
      referencesList,
      diagramSuggestions: buildDiagramSuggestions(draftInput),
      createdAt: now,
      updatedAt: now,
    };

    upsertDocument(newDoc);
    setActiveDocId(newDoc.id);
    navigate('preview');

    await runSequentialGeneration(
      newDoc,
      ORDERED_SECTIONS.map((s) => s.id)
    );
  };

  const handleGenerateMissing = async () => {
    if (!activeDoc || isGeneratingAll) return;
    const targets = activeDoc.sections
      .filter((s) => s.status !== 'completed')
      .sort((a, b) => a.order - b.order)
      .map((s) => s.id);
    if (targets.length === 0) return;
    await runSequentialGeneration(activeDoc, targets);
  };

  const handleRegenerateSection = async (
    sectionId: SectionId,
    customInstruction?: string
  ) => {
    if (!activeDoc) return;
    setRegeneratingSectionId(sectionId);
    setGenerationError('');

    try {
      const result = await generateSingleSectionRequest(
        activeDoc.input,
        activeDoc.templateId,
        sectionId,
        customInstruction
      );
      const updated: SavedDocument = {
        ...activeDoc,
        updatedAt: new Date().toISOString(),
        sections: activeDoc.sections.map((s) =>
          s.id === sectionId
            ? {
                ...s,
                status: 'completed',
                content: result.content,
                wordCount: result.wordCount,
                missingNotes: result.missingNotes,
                updatedAt: result.updatedAt,
                error: undefined,
              }
            : s
        ),
      };
      upsertDocument(updated);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Regeneration failed.';
      setGenerationError(message);
    } finally {
      setRegeneratingSectionId(null);
    }
  };

  const handleUpdateSectionContent = (sectionId: SectionId, content: string) => {
    if (!activeDoc) return;
    const updated: SavedDocument = {
      ...activeDoc,
      updatedAt: new Date().toISOString(),
      sections: activeDoc.sections.map((s) =>
        s.id === sectionId
          ? {
              ...s,
              content,
              wordCount: countWords(content),
              status: content.trim() ? 'completed' : 'pending',
              isEdited: true,
              updatedAt: new Date().toISOString(),
            }
          : s
      ),
    };
    upsertDocument(updated);
  };

  const handleUpdateReferences = (refs: string[]) => {
    if (!activeDoc) return;
    const updated: SavedDocument = {
      ...activeDoc,
      referencesList: refs,
      input: {
        ...activeDoc.input,
        referencesText: refs.join('\n'),
      },
      updatedAt: new Date().toISOString(),
    };
    upsertDocument(updated);
  };

  const handleOpenDocument = (doc: SavedDocument) => {
    setActiveDocId(doc.id);
    setDraftInput({ ...doc.input });
    setTemplateId(doc.templateId);
    setGenerationError('');
    navigate('preview');
  };

  const handleDeleteDocument = (id: string) => {
    setSavedDocs((prev) => prev.filter((d) => d.id !== id));
    if (activeDocId === id) {
      setActiveDocId(null);
    }
  };

  if (route === 'landing') {
    return (
      <LandingView
        onNavigate={navigate}
        onStartSample={handleStartSample}
      />
    );
  }

  const navItems: Array<{ id: AppRoute; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'generate', label: 'New Document', icon: FilePlus2 },
    { id: 'preview', label: 'Preview & Export', icon: FileText },
    { id: 'flask', label: 'Flask Blueprint', icon: Code2 },
    { id: 'about', label: 'About', icon: Info },
  ];

  const routeLabel = navItems.find((i) => i.id === route)?.label ?? 'Workspace';

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Workspace Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            DocAlcott
          </button>
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1">
          <button
            type="button"
            onClick={() => setDarkMode((prev) => !prev)}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            {darkMode ? <Sun className="w-4 h-4 shrink-0" /> : <Moon className="w-4 h-4 shrink-0" />}
            <span>{darkMode ? 'Light Theme' : 'Dark Theme'}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4 shrink-0" />
            <span>Landing Page</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 px-5 lg:px-8 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 dark:text-slate-300"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-500 dark:text-slate-400 truncate">
              <span>Workspace</span>
              <span className="mx-2">/</span>
              <span className="font-medium text-slate-900 dark:text-white">{routeLabel}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('generate')}
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            New Report
          </button>
        </header>

        <main className="flex-1 px-5 py-6 lg:px-8 lg:py-8 max-w-7xl w-full mx-auto">
          {route === 'dashboard' && (
            <DashboardView
              documents={savedDocs}
              onOpenDocument={handleOpenDocument}
              onDeleteDocument={handleDeleteDocument}
              onNavigate={navigate}
              onStartSample={handleStartSample}
            />
          )}

          {route === 'generate' && (
            <GeneratorView
              input={draftInput}
              templateId={templateId}
              isGenerating={isGeneratingAll}
              onChangeInput={setDraftInput}
              onChangeTemplate={setTemplateId}
              onLoadSample={() => setDraftInput({ ...SAMPLE_PROJECT_INPUT })}
              onClearForm={() => setDraftInput({ ...EMPTY_PROJECT_INPUT })}
              onGenerateAll={handleGenerateAll}
            />
          )}

          {route === 'preview' && (
            activeDoc ? (
              <PreviewWorkspace
                document={activeDoc}
                isGeneratingAll={isGeneratingAll}
                regeneratingSectionId={regeneratingSectionId}
                generationError={generationError}
                onStopGeneration={() => {
                  abortFlagRef.current = true;
                }}
                onGenerateMissing={handleGenerateMissing}
                onRegenerateSection={handleRegenerateSection}
                onUpdateSectionContent={handleUpdateSectionContent}
                onUpdateReferences={handleUpdateReferences}
                onBackToForm={() => {
                  setDraftInput({ ...activeDoc.input });
                  setTemplateId(activeDoc.templateId);
                  navigate('generate');
                }}
              />
            ) : (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center">
                <FileText className="w-10 h-10 text-slate-400 mx-auto mb-3" />
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  No active document to preview
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-5">
                  Create a new project documentation draft or load the sample project to begin.
                </p>
                <div className="flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('generate')}
                    className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                  >
                    New Document
                  </button>
                  <button
                    type="button"
                    onClick={handleStartSample}
                    className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                  >
                    Load Sample Project
                  </button>
                </div>
              </div>
            )
          )}

          {route === 'flask' && <FlaskExplorerView />}
          {route === 'about' && <AboutView onNavigate={navigate} />}
        </main>
      </div>
    </div>
  );
}
