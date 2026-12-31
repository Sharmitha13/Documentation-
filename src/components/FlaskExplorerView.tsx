import { useMemo, useState } from 'react';
import JSZip from 'jszip';
import { Check, Copy, Download, FileCode2, FolderTree } from 'lucide-react';
import { FLASK_BACKEND_FILES } from '../data/flaskBackendFiles.ts';
import { FLASK_FRONTEND_FILES } from '../data/flaskFrontendFiles.ts';

export function FlaskExplorerView() {
  const allFiles = useMemo(
    () => [...FLASK_BACKEND_FILES, ...FLASK_FRONTEND_FILES],
    []
  );
  const [selectedPath, setSelectedPath] = useState(allFiles[1]?.path ?? allFiles[0].path);
  const [copied, setCopied] = useState(false);
  const [zipping, setZipping] = useState(false);

  const activeFile = allFiles.find((f) => f.path === selectedPath) ?? allFiles[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadZip = async () => {
    setZipping(true);
    try {
      const zip = new JSZip();
      for (const file of allFiles) {
        zip.file(file.path, file.content);
      }
      // Ensure the output folder exists in the ZIP archive
      zip.file('AI_Project_Documentation_Assistant/generated_documents/.gitkeep', '');
      zip.file('AI_Project_Documentation_Assistant/static/images/.gitkeep', '');

      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'AI_Project_Documentation_Assistant_Flask.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setZipping(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Python &amp; Flask Project Blueprint
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Complete modular Flask + NLTK + Hugging Face Transformers + Bootstrap 5 + ReportLab codebase ready to run on Windows.
          </p>
        </div>
        <button
          type="button"
          disabled={zipping}
          onClick={handleDownloadZip}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          {zipping ? 'Bundling ZIP...' : 'Download Complete ZIP'}
        </button>
      </div>

      {/* Windows Quick Setup */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">
          Windows Installation &amp; Execution Commands
        </h2>
        <pre className="font-mono text-xs bg-slate-950 text-slate-100 rounded-lg p-4 overflow-x-auto leading-relaxed">
{`cd AI_Project_Documentation_Assistant
python -m venv venv
venv\\Scripts\\activate
pip install -r requirements.txt
python app.py`}
        </pre>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-2.5">
          Optional: set <code className="font-mono">DISABLE_HF_MODEL=1</code> in a <code className="font-mono">.env</code> file to skip downloading <code className="font-mono">google/flan-t5-base</code> and test immediately using the built-in fact-grounded synthesizer.
        </p>
      </div>

      {/* Interactive File Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white mb-3">
            <FolderTree className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>Project Files ({allFiles.length})</span>
          </div>
          <div className="space-y-1 max-h-[520px] overflow-y-auto pr-1">
            {allFiles.map((file) => {
              const shortPath = file.path.replace('AI_Project_Documentation_Assistant/', '');
              const active = file.path === selectedPath;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full text-left px-2.5 py-2 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {shortPath}
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-semibold font-mono text-slate-900 dark:text-white truncate">
                <FileCode2 className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
                <span className="truncate">{activeFile.path}</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {activeFile.description}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <pre className="p-5 font-mono text-xs leading-relaxed bg-slate-950 text-slate-100 overflow-x-auto max-h-[560px]">
            {activeFile.content}
          </pre>
        </div>
      </div>
    </div>
  );
}
