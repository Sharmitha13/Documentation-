import { FlaskFileEntry } from '../types/documentation.ts';

export const FLASK_FRONTEND_FILES: FlaskFileEntry[] = [
  {
    path: 'AI_Project_Documentation_Assistant/templates/index.html',
    language: 'html',
    description: 'Bootstrap 5 responsive landing page with light/dark theme switcher.',
    content: `<!doctype html>
<html lang="en" data-bs-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>AI Project Documentation Assistant</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
  <link href="{{ url_for('static', filename='css/style.css') }}" rel="stylesheet">
</head>
<body>
  <nav class="navbar navbar-expand-lg border-bottom px-4 py-3">
    <a class="navbar-brand fw-bold" href="{{ url_for('index') }}">DocAlcott AI</a>
    <div class="ms-auto d-flex align-items-center gap-3">
      <a class="nav-link" href="{{ url_for('dashboard') }}">Dashboard</a>
      <a class="nav-link" href="{{ url_for('generate_form') }}">Generate</a>
      <a class="nav-link" href="{{ url_for('about') }}">About</a>
      <button id="themeToggle" class="btn btn-outline-secondary btn-sm">Toggle Theme</button>
      <a class="btn btn-primary btn-sm px-3" href="{{ url_for('generate_form') }}">Start Project</a>
    </div>
  </nav>

  <main class="container py-5">
    <div class="row align-items-center g-5 py-4">
      <div class="col-lg-7">
        <p class="text-primary fw-semibold small mb-2">Data Alcott Systems · AI &amp; Data Science Internship</p>
        <h1 class="display-5 fw-bold mb-3">Generate structured {{ section_count }}-section project documentation.</h1>
        <p class="lead text-secondary mb-4">
          Combine NLTK natural language processing with Hugging Face Transformers to transform concise
          project notes into polished Markdown, TXT, and ReportLab PDF reports without inventing results.
        </p>
        <div class="d-flex gap-3">
          <a href="{{ url_for('generate_form') }}" class="btn btn-primary btn-lg px-4">Create Documentation</a>
          <a href="{{ url_for('generate_form', sample=1) }}" class="btn btn-outline-secondary btn-lg px-4">Try Sample Project</a>
        </div>
      </div>
      <div class="col-lg-5">
        <div class="card p-4 border rounded-3">
          <h5 class="fw-semibold mb-3">Included Workflow</h5>
          <ul class="list-unstyled mb-0 small text-secondary lh-lg">
            <li>01. 12-field guided project specification form</li>
            <li>02. NLTK tokenization, keywords &amp; extractive summary</li>
            <li>03. Section-by-section Flan-T5 / fallback drafting</li>
            <li>04. Inline editing &amp; per-section regeneration</li>
            <li>05. Automatic Table of Contents &amp; completeness audit</li>
            <li>06. Export to PDF (ReportLab), Markdown &amp; TXT</li>
          </ul>
        </div>
      </div>
    </div>
  </main>

  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
  <script src="{{ url_for('static', filename='js/script.js') }}"></script>
</body>
</html>
`,
  },
  {
    path: 'AI_Project_Documentation_Assistant/templates/dashboard.html',
    language: 'html',
    description: 'Dashboard displaying local generated documents, active model status, and quick actions.',
    content: `<!doctype html>
<html lang="en" data-bs-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Dashboard — AI Project Documentation Assistant</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
  <link href="{{ url_for('static', filename='css/style.css') }}" rel="stylesheet">
</head>
<body>
  <div class="d-flex min-vh-100">
    <aside class="sidebar border-end p-3">
      <div class="fw-bold mb-4 px-2">DocAlcott AI</div>
      <nav class="nav flex-column gap-1">
        <a class="nav-link active" href="{{ url_for('dashboard') }}">Dashboard</a>
        <a class="nav-link" href="{{ url_for('generate_form') }}">New Document</a>
        <a class="nav-link" href="{{ url_for('preview') }}">Preview Latest</a>
        <a class="nav-link" href="{{ url_for('about') }}">About Project</a>
      </nav>
    </aside>
    <main class="flex-grow-1 p-4 p-lg-5">
      <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 class="fw-bold mb-1">Documentation Dashboard</h2>
          <p class="text-secondary small mb-0">{{ model_status.message }}</p>
        </div>
        <div class="d-flex gap-2">
          <button id="themeToggle" class="btn btn-outline-secondary btn-sm">Theme</button>
          <a href="{{ url_for('generate_form') }}" class="btn btn-primary btn-sm px-3">New Documentation</a>
        </div>
      </div>

      <div class="row g-3 mb-4">
        <div class="col-md-4"><div class="card p-3 border"><div class="small text-secondary">Standard Sections</div><div class="h3 fw-bold mb-0">{{ section_count }}</div></div></div>
        <div class="col-md-4"><div class="card p-3 border"><div class="small text-secondary">Saved Reports</div><div class="h3 fw-bold mb-0">{{ recent_docs|length }}</div></div></div>
        <div class="col-md-4"><div class="card p-3 border"><div class="small text-secondary">Available Templates</div><div class="h3 fw-bold mb-0">{{ templates|length }}</div></div></div>
      </div>

      <div class="card p-4 border">
        <h5 class="fw-semibold mb-3">Recent Local Documents</h5>
        {% if recent_docs %}
        <div class="table-responsive">
          <table class="table align-middle mb-0">
            <thead><tr><th>Project Title</th><th>Domain</th><th class="text-end">Words</th><th>Updated</th><th></th></tr></thead>
            <tbody>
              {% for d in recent_docs %}
              <tr>
                <td class="fw-medium">{{ d.title }}</td>
                <td class="text-secondary small">{{ d.domain }}</td>
                <td class="text-end font-monospace small">{{ d.word_count }}</td>
                <td class="text-secondary small">{{ d.updated_at }}</td>
                <td class="text-end"><a class="btn btn-sm btn-outline-primary" href="{{ url_for('preview', doc_id=d.id) }}">Open</a></td>
              </tr>
              {% endfor %}
            </tbody>
          </table>
        </div>
        {% else %}
        <p class="text-secondary mb-3">No documents saved locally yet. Create your first project report or load the built-in sample.</p>
        <a href="{{ url_for('generate_form', sample=1) }}" class="btn btn-outline-primary btn-sm">Load Sample Project</a>
        {% endif %}
      </div>
    </main>
  </div>
  <script src="{{ url_for('static', filename='js/script.js') }}"></script>
</body>
</html>
`,
  },
  {
    path: 'AI_Project_Documentation_Assistant/templates/generate.html',
    language: 'html',
    description: '12-field project input form with template selector, sample loader, and generation progress bar.',
    content: `<!doctype html>
<html lang="en" data-bs-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Generate Documentation — DocAlcott AI</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
  <link href="{{ url_for('static', filename='css/style.css') }}" rel="stylesheet">
</head>
<body>
  <div class="container py-4">
    <div class="d-flex justify-content-between align-items-center mb-4">
      <div>
        <a href="{{ url_for('dashboard') }}" class="text-decoration-none small">&larr; Back to Dashboard</a>
        <h2 class="fw-bold mt-1 mb-0">Project Specification Input</h2>
      </div>
      <div class="d-flex gap-2">
        <a href="{{ url_for('generate_form', sample=1) }}" class="btn btn-outline-primary btn-sm">Load Sample Project</a>
        <button id="themeToggle" class="btn btn-outline-secondary btn-sm">Theme</button>
      </div>
    </div>

    {% with messages = get_flashed_messages(with_categories=true) %}
      {% for cat, msg in messages %}
        <div class="alert alert-{{ cat }}">{{ msg }}</div>
      {% endfor %}
    {% endwith %}

    <form id="generateForm" method="POST" action="{{ url_for('generate_document') }}" class="card p-4 border">
      <div class="row g-3">
        <div class="col-md-6">
          <label class="form-label fw-medium">Project Title *</label>
          <input name="project_title" class="form-control" required value="{{ data.get('project_title', '') }}">
        </div>
        <div class="col-md-6">
          <label class="form-label fw-medium">Project Domain</label>
          <input name="project_domain" class="form-control" value="{{ data.get('project_domain', '') }}">
        </div>
        <div class="col-md-6">
          <label class="form-label fw-medium">Documentation Template</label>
          <select name="template_id" class="form-select">
            {% for tpl in templates %}
            <option value="{{ tpl.id }}">{{ tpl.name }}</option>
            {% endfor %}
          </select>
        </div>
        <div class="col-md-6">
          <label class="form-label fw-medium">Organization / Institution</label>
          <input name="organization_name" class="form-control" value="{{ data.get('organization_name', 'Data Alcott Systems') }}">
        </div>
        <div class="col-12">
          <label class="form-label fw-medium">Project Overview</label>
          <textarea name="project_overview" rows="3" class="form-control">{{ data.get('project_overview', '') }}</textarea>
        </div>
        <div class="col-md-6">
          <label class="form-label fw-medium">Problem Statement</label>
          <textarea name="problem_statement" rows="3" class="form-control">{{ data.get('problem_statement', '') }}</textarea>
        </div>
        <div class="col-md-6">
          <label class="form-label fw-medium">Existing System</label>
          <textarea name="existing_system" rows="3" class="form-control">{{ data.get('existing_system', '') }}</textarea>
        </div>
        <div class="col-12">
          <label class="form-label fw-medium">Proposed System</label>
          <textarea name="proposed_system" rows="3" class="form-control">{{ data.get('proposed_system', '') }}</textarea>
        </div>
        <div class="col-md-6">
          <label class="form-label fw-medium">Technologies Used</label>
          <input name="technologies_used" class="form-control" value="{{ data.get('technologies_used', '') }}">
        </div>
        <div class="col-md-6">
          <label class="form-label fw-medium">Programming Languages</label>
          <input name="programming_languages" class="form-control" value="{{ data.get('programming_languages', '') }}">
        </div>
        <div class="col-md-6">
          <label class="form-label fw-medium">Project Objectives</label>
          <textarea name="project_objectives" rows="3" class="form-control">{{ data.get('project_objectives', '') }}</textarea>
        </div>
        <div class="col-md-6">
          <label class="form-label fw-medium">Methodology</label>
          <textarea name="methodology" rows="3" class="form-control">{{ data.get('methodology', '') }}</textarea>
        </div>
        <div class="col-md-6">
          <label class="form-label fw-medium">Implementation Details</label>
          <textarea name="implementation_details" rows="3" class="form-control">{{ data.get('implementation_details', '') }}</textarea>
        </div>
        <div class="col-md-6">
          <label class="form-label fw-medium">Expected Outcomes</label>
          <textarea name="expected_outcomes" rows="3" class="form-control">{{ data.get('expected_outcomes', '') }}</textarea>
        </div>
        <div class="col-md-4">
          <label class="form-label fw-medium">Author Name</label>
          <input name="author_name" class="form-control" value="{{ data.get('author_name', '') }}">
        </div>
        <div class="col-md-4">
          <label class="form-label fw-medium">Mentor / Guide</label>
          <input name="mentor_name" class="form-control" value="{{ data.get('mentor_name', '') }}">
        </div>
        <div class="col-md-4">
          <label class="form-label fw-medium">Academic Year</label>
          <input name="academic_year" class="form-control" value="{{ data.get('academic_year', '2026') }}">
        </div>
        <div class="col-12">
          <label class="form-label fw-medium">References (one per line)</label>
          <textarea name="references_text" rows="2" class="form-control">{{ data.get('references_text', '') }}</textarea>
        </div>
      </div>

      <div id="loadingBanner" class="alert alert-info mt-4 d-none">
        Generating 18 structured documentation sections using NLTK + AI pipeline. Please wait...
      </div>

      <div class="mt-4 d-flex justify-content-end">
        <button type="submit" class="btn btn-primary btn-lg px-4">Generate 18 Sections</button>
      </div>
    </form>
  </div>
  <script src="{{ url_for('static', filename='js/script.js') }}"></script>
</body>
</html>
`,
  },
  {
    path: 'AI_Project_Documentation_Assistant/templates/preview.html',
    language: 'html',
    description: 'Documentation preview with TOC, completeness summary, inline edit, section regeneration, and PDF/MD/TXT export.',
    content: `<!doctype html>
<html lang="en" data-bs-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{{ doc.project.project_title }} — Preview</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
  <link href="{{ url_for('static', filename='css/style.css') }}" rel="stylesheet">
</head>
<body>
  <header class="border-bottom px-4 py-3 d-flex flex-wrap justify-content-between align-items-center gap-3">
    <div>
      <a href="{{ url_for('dashboard') }}" class="text-decoration-none small">&larr; Dashboard</a>
      <h5 class="fw-bold mb-0">{{ doc.project.project_title }}</h5>
    </div>
    <div class="d-flex flex-wrap gap-2">
      <a class="btn btn-primary btn-sm" href="{{ url_for('export_pdf', doc_id=doc.id) }}">Export PDF</a>
      <a class="btn btn-outline-secondary btn-sm" href="{{ url_for('export_markdown', doc_id=doc.id) }}">Markdown (.md)</a>
      <a class="btn btn-outline-secondary btn-sm" href="{{ url_for('export_txt', doc_id=doc.id) }}">Text (.txt)</a>
      <button id="themeToggle" class="btn btn-outline-secondary btn-sm">Theme</button>
    </div>
  </header>

  <div class="container-fluid">
    <div class="row">
      <aside class="col-lg-3 border-end p-3">
        <div class="small fw-semibold text-secondary mb-2">Table of Contents</div>
        <div class="list-group list-group-flush small">
          {% for s in doc.sections %}
          <a href="#section-{{ s.id }}" class="list-group-item list-group-item-action px-2 py-1 border-0">
            {{ '%02d'|format(s.order) }}. {{ s.title }}
          </a>
          {% endfor %}
        </div>
        <hr>
        <div class="small text-secondary">
          <div><strong>Input completeness:</strong> {{ doc.completeness.percent }}%</div>
          <div><strong>Total words:</strong> <span id="totalWords">{{ doc.word_count }}</span></div>
        </div>
      </aside>

      <main class="col-lg-9 p-4 p-lg-5" data-doc-id="{{ doc.id }}">
        {% if doc.model_status and not doc.model_status.ready %}
          <div class="alert alert-warning small">{{ doc.model_status.message }}</div>
        {% endif %}

        {% for s in doc.sections %}
        <section id="section-{{ s.id }}" class="card p-4 border mb-4">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <h4 class="fw-bold mb-0">{{ s.order }}. {{ s.title }}</h4>
            <div class="d-flex gap-2">
              <button class="btn btn-sm btn-outline-primary regenerate-btn" data-section="{{ s.id }}">Regenerate</button>
              <button class="btn btn-sm btn-outline-secondary save-btn" data-section="{{ s.id }}">Save Edit</button>
            </div>
          </div>
          <textarea class="form-control font-monospace small section-editor" data-section="{{ s.id }}" rows="7">{{ s.content }}</textarea>
        </section>
        {% endfor %}
      </main>
    </div>
  </div>
  <script src="{{ url_for('static', filename='js/script.js') }}"></script>
</body>
</html>
`,
  },
  {
    path: 'AI_Project_Documentation_Assistant/templates/about.html',
    language: 'html',
    description: 'About page covering project architecture, NLP steps, Generative AI pipeline, and Data Alcott Systems context.',
    content: `<!doctype html>
<html lang="en" data-bs-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>About — AI Project Documentation Assistant</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
  <link href="{{ url_for('static', filename='css/style.css') }}" rel="stylesheet">
</head>
<body>
  <div class="container py-5" style="max-width: 820px;">
    <a href="{{ url_for('dashboard') }}" class="text-decoration-none small">&larr; Back to Dashboard</a>
    <h1 class="fw-bold mt-2 mb-3">About AI Project Documentation Assistant</h1>
    <p class="lead text-secondary">
      Built as an AI &amp; Data Science internship project at Data Alcott Systems to help students
      and developers produce structured, factual, export-ready documentation.
    </p>
    <hr class="my-4">
    <h5 class="fw-semibold">Architecture &amp; Stack</h5>
    <ul class="text-secondary lh-lg">
      <li><strong>Backend:</strong> Python 3 &amp; Flask (no database required; local JSON artifacts)</li>
      <li><strong>NLP Pipeline:</strong> NLTK tokenization, stop-word filtering, keyword scoring, extractive summarization</li>
      <li><strong>Generative AI:</strong> Hugging Face Transformers (<code>google/flan-t5-base</code>) with fact-grounded fallback</li>
      <li><strong>PDF Export:</strong> ReportLab with cover page, Table of Contents, running headers, and page numbers</li>
    </ul>
    <p class="small text-secondary mt-4">Model Status: {{ model_status.message }}</p>
  </div>
</body>
</html>
`,
  },
  {
    path: 'AI_Project_Documentation_Assistant/static/css/style.css',
    language: 'css',
    description: 'Clean custom styling for Flask templates supporting blue/purple accents and light/dark modes.',
    content: `:root {
  --accent-blue: #1d4ed8;
  --accent-purple: #6d28d9;
}

.sidebar {
  width: 240px;
  flex-shrink: 0;
}

.nav-link.active {
  background-color: rgba(29, 78, 216, 0.1);
  color: var(--accent-blue);
  border-radius: 6px;
  font-weight: 600;
}

.card {
  border-radius: 12px;
}

.section-editor {
  line-height: 1.55;
  resize: vertical;
}
`,
  },
  {
    path: 'AI_Project_Documentation_Assistant/static/js/script.js',
    language: 'javascript',
    description: 'Theme toggle, loading banner, inline save, and AJAX section-wise regeneration handlers.',
    content: `document.addEventListener("DOMContentLoaded", () => {
  const html = document.documentElement;
  const savedTheme = localStorage.getItem("docalcott_theme") || "light";
  html.setAttribute("data-bs-theme", savedTheme);

  const toggle = document.getElementById("themeToggle");
  if (toggle) {
    toggle.addEventListener("click", () => {
      const next = html.getAttribute("data-bs-theme") === "dark" ? "light" : "dark";
      html.setAttribute("data-bs-theme", next);
      localStorage.setItem("docalcott_theme", next);
    });
  }

  const form = document.getElementById("generateForm");
  if (form) {
    form.addEventListener("submit", () => {
      const banner = document.getElementById("loadingBanner");
      if (banner) banner.classList.remove("d-none");
    });
  }

  const main = document.querySelector("main[data-doc-id]");
  const docId = main ? main.getAttribute("data-doc-id") : "latest";

  document.querySelectorAll(".save-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const sectionId = btn.getAttribute("data-section");
      const editor = document.querySelector(\`.section-editor[data-section="\${sectionId}"]\`);
      btn.disabled = true;
      btn.textContent = "Saving...";
      const res = await fetch("/save-section", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doc_id: docId, section_id: sectionId, content: editor.value }),
      });
      const data = await res.json();
      if (data.total_words !== undefined) {
        const counter = document.getElementById("totalWords");
        if (counter) counter.textContent = data.total_words;
      }
      btn.textContent = "Saved";
      setTimeout(() => {
        btn.textContent = "Save Edit";
        btn.disabled = false;
      }, 1200);
    });
  });

  document.querySelectorAll(".regenerate-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const sectionId = btn.getAttribute("data-section");
      const editor = document.querySelector(\`.section-editor[data-section="\${sectionId}"]\`);
      btn.disabled = true;
      btn.textContent = "Generating...";
      try {
        const res = await fetch("/regenerate-section", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ doc_id: docId, section_id: sectionId }),
        });
        const data = await res.json();
        if (data.content) {
          editor.value = data.content;
          const counter = document.getElementById("totalWords");
          if (counter && data.total_words !== undefined) counter.textContent = data.total_words;
        }
      } finally {
        btn.textContent = "Regenerate";
        btn.disabled = false;
      }
    });
  });
});
`,
  },
  {
    path: 'AI_Project_Documentation_Assistant/README.md',
    language: 'markdown',
    description: 'Complete Windows setup, installation, execution, testing guide, and project overview.',
    content: `# AI Project Documentation Assistant

An intelligent Flask web application built as an AI & Data Science internship project at **Data Alcott Systems** that automates structured 18-section project documentation using NLTK, Hugging Face Transformers, Markdown, and ReportLab.

## Folder Structure

\`\`\`text
AI_Project_Documentation_Assistant/
├── app.py
├── requirements.txt
├── README.md
├── models/
│   └── generator.py
├── nlp/
│   └── text_processor.py
├── templates/
│   ├── index.html
│   ├── dashboard.html
│   ├── generate.html
│   ├── preview.html
│   └── about.html
├── static/
│   ├── css/style.css
│   └── js/script.js
├── utils/
│   ├── document_builder.py
│   ├── pdf_export.py
│   └── template_manager.py
└── generated_documents/
\`\`\`

## Windows Installation & Setup

\`\`\`bash
python -m venv venv
venv\\Scripts\\activate
pip install -r requirements.txt
python app.py
\`\`\`

Open \`http://127.0.0.1:5000\` in your browser.

## Environment Variables (Optional)

- \`HF_MODEL_NAME\`: Hugging Face Seq2Seq model ID (default: \`google/flan-t5-base\`).
- \`DISABLE_HF_MODEL\`: Set to \`1\` to skip downloading the model and run in deterministic fact-grounded fallback mode immediately.
- \`FLASK_SECRET_KEY\`: Session secret key for local runs.

## Routes

- \`/\` — Landing page
- \`/dashboard\` — Local documents dashboard
- \`/generate\` — 12-field project input form (\`?sample=1\` loads sample project)
- \`/generate-document\` — Generates all 18 sections via NLTK + AI pipeline
- \`/preview\` — Preview, edit, regenerate sections, Table of Contents
- \`/export/pdf\` — ReportLab PDF download
- \`/export/markdown\` — Markdown (.md) download
- \`/export/txt\` — Plain text (.txt) download
- \`/about\` — Architecture and internship overview

## Testing Checklist

1. Click **Try Sample Project** on \`/\` to populate all 12 fields.
2. Submit **Generate 18 Sections** and verify the preview displays all 18 ordered chapters.
3. Edit any section text, click **Save Edit**, refresh the page, and confirm persistence.
4. Click **Regenerate** on an individual section to confirm AJAX updates.
5. Export **PDF**, **Markdown (.md)**, and **Text (.txt)** and inspect formatting.
`,
  },
];
