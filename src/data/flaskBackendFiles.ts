import { FlaskFileEntry } from '../types/documentation.ts';

export const FLASK_BACKEND_FILES: FlaskFileEntry[] = [
  {
    path: 'AI_Project_Documentation_Assistant/requirements.txt',
    language: 'text',
    description: 'Python dependencies for Flask, NLTK NLP pipeline, Hugging Face Transformers, and ReportLab PDF export.',
    content: `Flask>=3.0.0
nltk>=3.8.1
transformers>=4.40.0
torch>=2.2.0
sentencepiece>=0.2.0
reportlab>=4.1.0
markdown>=3.6
python-dotenv>=1.0.1
`,
  },
  {
    path: 'AI_Project_Documentation_Assistant/app.py',
    language: 'python',
    description: 'Main Flask application exposing landing, dashboard, generation, preview, PDF/MD/TXT export, and about routes.',
    content: `"""
AI Project Documentation Assistant - Flask Application
Internship Project | Data Alcott Systems
"""

import json
import os
from datetime import datetime
from pathlib import Path
from flask import (
    Flask,
    render_template,
    request,
    redirect,
    url_for,
    flash,
    send_file,
    jsonify,
    session,
)
from dotenv import load_dotenv

from nlp.text_processor import TextProcessor
from models.generator import DocumentationGenerator
from utils.template_manager import (
    ORDERED_SECTIONS,
    DOCUMENT_TEMPLATES,
    SAMPLE_PROJECT,
    get_template,
)
from utils.document_builder import (
    build_markdown_document,
    build_plain_text_document,
    check_completeness,
    suggest_diagrams,
)
from utils.pdf_export import generate_pdf_report

load_dotenv()

app = Flask(__name__)
app.secret_key = os.getenv("FLASK_SECRET_KEY", "dev-local-secret-change-in-production")

BASE_DIR = Path(__file__).resolve().parent
OUTPUT_DIR = BASE_DIR / "generated_documents"
OUTPUT_DIR.mkdir(exist_ok=True)

# Initialize modular NLP and AI components once at startup
text_processor = TextProcessor()
doc_generator = DocumentationGenerator(
    model_name=os.getenv("HF_MODEL_NAME", "google/flan-t5-base")
)

REQUIRED_FIELDS = [
    "project_title",
    "project_domain",
    "project_overview",
    "problem_statement",
    "existing_system",
    "proposed_system",
    "technologies_used",
    "programming_languages",
    "project_objectives",
    "methodology",
    "implementation_details",
    "expected_outcomes",
]


def _extract_project_data(form):
    return {
        "project_title": form.get("project_title", "").strip(),
        "project_domain": form.get("project_domain", "").strip(),
        "project_overview": form.get("project_overview", "").strip(),
        "problem_statement": form.get("problem_statement", "").strip(),
        "existing_system": form.get("existing_system", "").strip(),
        "proposed_system": form.get("proposed_system", "").strip(),
        "technologies_used": form.get("technologies_used", "").strip(),
        "programming_languages": form.get("programming_languages", "").strip(),
        "project_objectives": form.get("project_objectives", "").strip(),
        "methodology": form.get("methodology", "").strip(),
        "implementation_details": form.get("implementation_details", "").strip(),
        "expected_outcomes": form.get("expected_outcomes", "").strip(),
        "author_name": form.get("author_name", "").strip(),
        "mentor_name": form.get("mentor_name", "").strip(),
        "organization_name": form.get("organization_name", "Data Alcott Systems").strip(),
        "academic_year": form.get("academic_year", str(datetime.now().year)).strip(),
        "references_text": form.get("references_text", "").strip(),
        "template_id": form.get("template_id", "academic_internship").strip(),
    }


def _load_saved_doc(doc_id="latest"):
    path = OUTPUT_DIR / f"{doc_id}.json"
    if not path.exists():
        return None
    with path.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def _save_doc(doc_record, doc_id="latest"):
    path = OUTPUT_DIR / f"{doc_id}.json"
    with path.open("w", encoding="utf-8") as fh:
        json.dump(doc_record, fh, indent=2, ensure_ascii=False)


def _list_saved_docs():
    docs = []
    for p in sorted(OUTPUT_DIR.glob("*.json"), key=lambda x: x.stat().st_mtime, reverse=True):
        if p.name == "latest.json":
            continue
        try:
            with p.open("r", encoding="utf-8") as fh:
                data = json.load(fh)
            docs.append({
                "id": p.stem,
                "title": data["project"].get("project_title", "Untitled"),
                "domain": data["project"].get("project_domain", ""),
                "word_count": data.get("word_count", 0),
                "updated_at": data.get("updated_at", ""),
            })
        except (OSError, json.JSONDecodeError):
            continue
    return docs


@app.route("/")
def index():
    """Landing page."""
    return render_template(
        "index.html",
        section_count=len(ORDERED_SECTIONS),
        templates=DOCUMENT_TEMPLATES,
    )


@app.route("/dashboard")
def dashboard():
    """Dashboard overview showing recent local documents and model readiness."""
    recent_docs = _list_saved_docs()
    model_status = doc_generator.get_status()
    return render_template(
        "dashboard.html",
        recent_docs=recent_docs,
        model_status=model_status,
        section_count=len(ORDERED_SECTIONS),
        templates=DOCUMENT_TEMPLATES,
    )


@app.route("/generate", methods=["GET"])
def generate_form():
    """Project documentation input page."""
    load_sample = request.args.get("sample") == "1"
    initial_data = SAMPLE_PROJECT if load_sample else {}
    return render_template(
        "generate.html",
        templates=DOCUMENT_TEMPLATES,
        sections=ORDERED_SECTIONS,
        data=initial_data,
        model_status=doc_generator.get_status(),
    )


@app.route("/generate-document", methods=["POST"])
def generate_document():
    """Run NLP preprocessing and generate all 18 sections sequentially."""
    project = _extract_project_data(request.form)

    if not project["project_title"]:
        flash("Project Title is required before generating documentation.", "danger")
        return redirect(url_for("generate_form"))

    combined_text = " ".join(project[k] for k in REQUIRED_FIELDS if project.get(k))
    nlp_summary = text_processor.analyze(combined_text)
    template = get_template(project["template_id"])

    sections = []
    for section_def in ORDERED_SECTIONS:
        content, warning = doc_generator.generate_section(
            section_def=section_def,
            project=project,
            nlp_data=nlp_summary,
            template=template,
        )
        sections.append({
            "id": section_def["id"],
            "order": section_def["order"],
            "title": section_def["title"],
            "content": content,
            "word_count": len(content.split()),
            "warning": warning,
        })

    references_list = [
        line.strip()
        for line in project["references_text"].splitlines()
        if line.strip()
    ]
    completeness = check_completeness(project, REQUIRED_FIELDS, sections)
    diagrams = suggest_diagrams(project)
    total_words = sum(s["word_count"] for s in sections)

    doc_id = datetime.now().strftime("doc_%Y%m%d_%H%M%S")
    record = {
        "id": doc_id,
        "project": project,
        "template": template,
        "nlp": nlp_summary,
        "sections": sections,
        "references": references_list,
        "completeness": completeness,
        "diagrams": diagrams,
        "word_count": total_words,
        "model_status": doc_generator.get_status(),
        "updated_at": datetime.now().strftime("%Y-%m-%d %H:%M"),
    }

    _save_doc(record, doc_id)
    _save_doc(record, "latest")
    session["active_doc_id"] = doc_id

    return redirect(url_for("preview", doc_id=doc_id))


@app.route("/regenerate-section", methods=["POST"])
def regenerate_section():
    """AJAX endpoint to regenerate a single documentation section."""
    payload = request.get_json(force=True, silent=True) or {}
    doc_id = payload.get("doc_id") or session.get("active_doc_id", "latest")
    section_id = payload.get("section_id")
    custom_note = payload.get("custom_note", "").strip()

    record = _load_saved_doc(doc_id)
    if not record:
        return jsonify({"error": "No saved document found."}), 404

    section_def = next((s for s in ORDERED_SECTIONS if s["id"] == section_id), None)
    if not section_def:
        return jsonify({"error": "Invalid section ID."}), 400

    content, warning = doc_generator.generate_section(
        section_def=section_def,
        project=record["project"],
        nlp_data=record["nlp"],
        template=record["template"],
        custom_instruction=custom_note,
    )

    for s in record["sections"]:
        if s["id"] == section_id:
            s["content"] = content
            s["word_count"] = len(content.split())
            s["warning"] = warning
            break

    record["word_count"] = sum(s["word_count"] for s in record["sections"])
    record["updated_at"] = datetime.now().strftime("%Y-%m-%d %H:%M")
    _save_doc(record, doc_id)
    _save_doc(record, "latest")

    return jsonify({
        "section_id": section_id,
        "content": content,
        "word_count": len(content.split()),
        "total_words": record["word_count"],
        "warning": warning,
    })


@app.route("/save-section", methods=["POST"])
def save_section():
    """AJAX endpoint to save manual edits for a section."""
    payload = request.get_json(force=True, silent=True) or {}
    doc_id = payload.get("doc_id") or session.get("active_doc_id", "latest")
    section_id = payload.get("section_id")
    new_content = payload.get("content", "")

    record = _load_saved_doc(doc_id)
    if not record:
        return jsonify({"error": "Document not found."}), 404

    for s in record["sections"]:
        if s["id"] == section_id:
            s["content"] = new_content
            s["word_count"] = len(new_content.split())
            break

    record["word_count"] = sum(s["word_count"] for s in record["sections"])
    record["updated_at"] = datetime.now().strftime("%Y-%m-%d %H:%M")
    _save_doc(record, doc_id)
    _save_doc(record, "latest")

    return jsonify({"ok": True, "total_words": record["word_count"]})


@app.route("/preview")
def preview():
    """Documentation preview, editing, TOC, and export page."""
    doc_id = request.args.get("doc_id") or session.get("active_doc_id", "latest")
    record = _load_saved_doc(doc_id)
    if not record:
        flash("No generated document found yet. Submit project details first.", "info")
        return redirect(url_for("generate_form"))

    markdown_full = build_markdown_document(record)
    return render_template(
        "preview.html",
        doc=record,
        markdown_full=markdown_full,
    )


@app.route("/export/pdf")
def export_pdf():
    """Export current documentation as a ReportLab PDF."""
    doc_id = request.args.get("doc_id") or session.get("active_doc_id", "latest")
    record = _load_saved_doc(doc_id)
    if not record:
        flash("Generate a document before exporting PDF.", "warning")
        return redirect(url_for("generate_form"))

    safe_title = (
        record["project"]["project_title"].lower().replace(" ", "_")[:50] or "project_report"
    )
    pdf_path = OUTPUT_DIR / f"{safe_title}.pdf"
    generate_pdf_report(record, str(pdf_path))
    return send_file(pdf_path, as_attachment=True, download_name=f"{safe_title}.pdf")


@app.route("/export/markdown")
def export_markdown():
    """Export current documentation as a Markdown (.md) file."""
    doc_id = request.args.get("doc_id") or session.get("active_doc_id", "latest")
    record = _load_saved_doc(doc_id)
    if not record:
        flash("Generate a document before exporting Markdown.", "warning")
        return redirect(url_for("generate_form"))

    md_text = build_markdown_document(record)
    safe_title = (
        record["project"]["project_title"].lower().replace(" ", "_")[:50] or "project_report"
    )
    md_path = OUTPUT_DIR / f"{safe_title}.md"
    md_path.write_text(md_text, encoding="utf-8")
    return send_file(md_path, as_attachment=True, download_name=f"{safe_title}.md")


@app.route("/export/txt")
def export_txt():
    """Export current documentation as a plain text (.txt) file."""
    doc_id = request.args.get("doc_id") or session.get("active_doc_id", "latest")
    record = _load_saved_doc(doc_id)
    if not record:
        flash("Generate a document before exporting TXT.", "warning")
        return redirect(url_for("generate_form"))

    txt_text = build_plain_text_document(record)
    safe_title = (
        record["project"]["project_title"].lower().replace(" ", "_")[:50] or "project_report"
    )
    txt_path = OUTPUT_DIR / f"{safe_title}.txt"
    txt_path.write_text(txt_text, encoding="utf-8")
    return send_file(txt_path, as_attachment=True, download_name=f"{safe_title}.txt")


@app.route("/about")
def about():
    """About project & Data Alcott Systems internship documentation page."""
    return render_template("about.html", model_status=doc_generator.get_status())


if __name__ == "__main__":
    port = int(os.getenv("PORT", "5000"))
    app.run(host="127.0.0.1", port=port, debug=True)
`,
  },
  {
    path: 'AI_Project_Documentation_Assistant/nlp/text_processor.py',
    language: 'python',
    description: 'NLTK NLP pipeline for preprocessing, tokenization, stop-word removal, keyword extraction, and extractive summarization.',
    content: `"""
NLP Text Processing Module using NLTK
Handles preprocessing, tokenization, stop-word removal,
keyword extraction, sentence segmentation, and extractive summarization.
"""

import math
import re
from collections import Counter

try:
    import nltk
    from nltk.corpus import stopwords
    from nltk.tokenize import word_tokenize, sent_tokenize

    for resource, path in [
        ("punkt", "tokenizers/punkt"),
        ("punkt_tab", "tokenizers/punkt_tab"),
        ("stopwords", "corpora/stopwords"),
    ]:
        try:
            nltk.data.find(path)
        except LookupError:
            try:
                nltk.download(resource, quiet=True)
            except Exception:
                pass
    NLTK_AVAILABLE = True
except ImportError:
    NLTK_AVAILABLE = False

FALLBACK_STOPWORDS = {
    "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "has",
    "have", "in", "is", "it", "of", "on", "or", "that", "the", "this", "to",
    "was", "were", "will", "with", "using", "used", "based", "also", "can",
    "their", "into", "over", "such", "more", "than", "when", "where", "which",
}


class TextProcessor:
    """Reusable NLP utility class for project documentation inputs."""

    def __init__(self):
        if NLTK_AVAILABLE:
            try:
                self.stop_words = set(stopwords.words("english")) | FALLBACK_STOPWORDS
            except Exception:
                self.stop_words = FALLBACK_STOPWORDS
        else:
            self.stop_words = FALLBACK_STOPWORDS

    def preprocess(self, text: str) -> str:
        """Normalize whitespace and line breaks."""
        cleaned = re.sub(r"\\r\\n", "\\n", text or "")
        cleaned = re.sub(r"[^\\S\\n]+", " ", cleaned)
        cleaned = re.sub(r"\\n{3,}", "\\n\\n", cleaned)
        return cleaned.strip()

    def tokenize_sentences(self, text: str) -> list[str]:
        cleaned = self.preprocess(text)
        if not cleaned:
            return []
        if NLTK_AVAILABLE:
            try:
                return [s.strip() for s in sent_tokenize(cleaned) if len(s.strip()) >= 10]
            except Exception:
                pass
        return [
            s.strip()
            for s in re.split(r"(?<=[.!?])\\s+", cleaned.replace("\\n", " "))
            if len(s.strip()) >= 10
        ]

    def tokenize_words(self, text: str) -> list[str]:
        cleaned = self.preprocess(text).lower()
        if not cleaned:
            return []
        if NLTK_AVAILABLE:
            try:
                return [t for t in word_tokenize(cleaned) if re.match(r"^[a-z0-9\\-+.]{2,}$", t)]
            except Exception:
                pass
        return re.findall(r"[a-z0-9][a-z0-9\\-+.]{1,}", cleaned)

    def remove_stopwords(self, tokens: list[str]) -> list[str]:
        return [t for t in tokens if t not in self.stop_words and not t.isdigit()]

    def extract_keywords(self, tokens: list[str], top_n: int = 12) -> list[dict]:
        filtered = [t for t in self.remove_stopwords(tokens) if len(t) >= 3]
        counts = Counter(filtered)
        if not counts:
            return []
        max_freq = max(counts.values())
        return [
            {"term": term, "count": freq, "score": round(freq / max_freq, 2)}
            for term, freq in counts.most_common(top_n)
        ]

    def summarize_extractive(self, text: str, max_sentences: int = 3) -> str:
        sentences = self.tokenize_sentences(text)
        if len(sentences) <= max_sentences:
            return " ".join(sentences)

        tokens = self.remove_stopwords(self.tokenize_words(text))
        freq = Counter(tokens)
        scored = []
        for idx, sent in enumerate(sentences):
            sent_tokens = set(self.remove_stopwords(self.tokenize_words(sent)))
            score = sum(freq[t] for t in sent_tokens) / math.sqrt(max(1, len(sent_tokens)))
            if idx == 0:
                score *= 1.15
            scored.append((score, idx, sent))

        top = sorted(sorted(scored, key=lambda x: x[0], reverse=True)[:max_sentences], key=lambda x: x[1])
        return " ".join(item[2] for item in top)

    def analyze(self, text: str) -> dict:
        cleaned = self.preprocess(text)
        sentences = self.tokenize_sentences(cleaned)
        raw_tokens = self.tokenize_words(cleaned)
        filtered = self.remove_stopwords(raw_tokens)
        return {
            "cleaned_text": cleaned,
            "sentence_count": len(sentences),
            "word_count": len(cleaned.split()) if cleaned else 0,
            "raw_token_count": len(raw_tokens),
            "filtered_token_count": len(filtered),
            "stop_words_removed": max(0, len(raw_tokens) - len(filtered)),
            "unique_terms": len(set(filtered)),
            "keywords": self.extract_keywords(raw_tokens),
            "extractive_summary": self.summarize_extractive(cleaned, max_sentences=3),
            "nltk_active": NLTK_AVAILABLE,
        }
`,
  },
  {
    path: 'AI_Project_Documentation_Assistant/models/generator.py',
    language: 'python',
    description: 'Hugging Face Transformers section-by-section generator with explicit missing-info handling and deterministic fallback.',
    content: `"""
Generative AI Documentation Generator using Hugging Face Transformers
Supports Flan-T5 / BART text2text pipelines with safe fallback when a model
cannot be downloaded or loaded in offline/CPU environments.
"""

import os
from typing import Tuple

try:
    from transformers import AutoTokenizer, AutoModelForSeq2SeqLM, pipeline
    TRANSFORMERS_AVAILABLE = True
except ImportError:
    TRANSFORMERS_AVAILABLE = False


class DocumentationGenerator:
    """Section-by-section project documentation generator."""

    def __init__(self, model_name: str = "google/flan-t5-base"):
        self.model_name = model_name
        self.pipeline = None
        self.load_error = None
        self.mode = "fallback"

        if os.getenv("DISABLE_HF_MODEL", "0") == "1":
            self.load_error = "Model loading disabled via DISABLE_HF_MODEL=1; using structured template synthesizer."
            return

        if not TRANSFORMERS_AVAILABLE:
            self.load_error = (
                "transformers package is not installed. Run 'pip install transformers torch sentencepiece'."
            )
            return

        try:
            tokenizer = AutoTokenizer.from_pretrained(self.model_name)
            model = AutoModelForSeq2SeqLM.from_pretrained(self.model_name)
            self.pipeline = pipeline(
                "text2text-generation",
                model=model,
                tokenizer=tokenizer,
                max_new_tokens=320,
            )
            self.mode = "huggingface"
        except Exception as exc:
            self.load_error = f"Could not load Hugging Face model '{self.model_name}': {exc}"

    def get_status(self) -> dict:
        return {
            "mode": self.mode,
            "model_name": self.model_name,
            "ready": self.pipeline is not None,
            "message": (
                f"Active Hugging Face model: {self.model_name}"
                if self.pipeline
                else (self.load_error or "Running in structured deterministic fallback mode.")
            ),
        }

    def _build_prompt(self, section_def: dict, project: dict, nlp_data: dict, template: dict, custom_instruction: str) -> str:
        keywords = ", ".join(k["term"] for k in nlp_data.get("keywords", [])[:6])
        prompt_parts = [
            f"Write the '{section_def['title']}' section for an academic project report.",
            f"Template: {template['name']}. Tone: {template['tone_guidance']}",
            f"Project Title: {project.get('project_title') or '[Not Provided]'}",
            f"Domain: {project.get('project_domain') or '[Not Provided]'}",
            f"Overview: {project.get('project_overview') or '[Not Provided]'}",
            f"Problem: {project.get('problem_statement') or '[Not Provided]'}",
            f"Proposed System: {project.get('proposed_system') or '[Not Provided]'}",
            f"Technologies: {project.get('technologies_used') or '[Not Provided]'}",
            f"Languages: {project.get('programming_languages') or '[Not Provided]'}",
            f"Objectives: {project.get('project_objectives') or '[Not Provided]'}",
            f"Methodology: {project.get('methodology') or '[Not Provided]'}",
            f"Implementation: {project.get('implementation_details') or '[Not Provided]'}",
            f"Expected Outcomes: {project.get('expected_outcomes') or '[Not Provided]'}",
            f"Key terms: {keywords}",
            "Do NOT invent test metrics, citations, or unmentioned technologies.",
        ]
        if custom_instruction:
            prompt_parts.append(f"Additional note: {custom_instruction}")
        return "\\n".join(prompt_parts)

    def _deterministic_fallback(self, section_def: dict, project: dict, nlp_data: dict) -> str:
        """Fact-grounded structured synthesizer used whenever the HF model is unavailable."""
        sid = section_def["id"]
        val = lambda key: (project.get(key) or "").strip() or f"[Not Provided by User: {key.replace('_', ' ').title()}]"
        keywords = ", ".join(k["term"] for k in nlp_data.get("keywords", [])[:8]) or "[Not Provided]"

        mapping = {
            "title_page": (
                f"**{val('project_title')}**\\n\\n"
                f"- **Domain:** {val('project_domain')}\\n"
                f"- **Organization:** {val('organization_name')}\\n"
                f"- **Submitted By:** {val('author_name')}\\n"
                f"- **Mentor / Guide:** {val('mentor_name')}\\n"
                f"- **Academic Year:** {val('academic_year')}\\n"
            ),
            "abstract": (
                f"{val('project_overview')}\\n\\n"
                f"To address the challenge that {val('problem_statement')}, this project proposes: "
                f"{val('proposed_system')}. Expected outcomes include {val('expected_outcomes')}.\\n\\n"
                f"**Keywords:** {keywords}"
            ),
            "introduction": (
                f"This report documents **{val('project_title')}** within the domain of {val('project_domain')}.\\n\\n"
                f"{val('project_overview')}\\n\\n"
                f"The remaining sections cover problem analysis, existing vs. proposed workflows, "
                f"system requirements, methodology, architecture, implementation details, limitations, and future work."
            ),
            "problem_statement": f"{val('problem_statement')}",
            "existing_system": f"{val('existing_system')}",
            "proposed_system": f"{val('proposed_system')}",
            "objectives": f"{val('project_objectives')}",
            "system_requirements": (
                f"### Software Requirements\\n"
                f"- **Programming Languages:** {val('programming_languages')}\\n"
                f"- **Technologies & Frameworks:** {val('technologies_used')}\\n\\n"
                f"### Hardware Requirements\\n"
                f"- [Not Provided by User: Specify actual CPU, RAM, and disk baseline verified during testing.]"
            ),
            "methodology": f"{val('methodology')}",
            "system_architecture": (
                f"The architecture integrates the user-supplied technologies ({val('technologies_used')}) "
                f"to execute the proposed workflow:\\n\\n"
                f"\`\`\`text\\nUser Input -> Validation & Preprocessing -> Core Engine -> Preview / Export\\n\`\`\`\\n\\n"
                f"Reference design notes: {val('proposed_system')}"
            ),
            "module_description": (
                f"Core modules aligned with the documented methodology:\\n\\n"
                f"1. **Input & Validation Module:** Collects structured project inputs.\\n"
                f"2. **Processing Module:** Executes {val('methodology')}\\n"
                f"3. **Presentation & Output Module:** Delivers {val('expected_outcomes')}"
            ),
            "implementation_details": (
                f"{val('implementation_details')}\\n\\n"
                f"**Declared Stack:** {val('programming_languages')} | {val('technologies_used')}"
            ),
            "results_and_discussion": (
                f"Expected outcomes documented by the author: {val('expected_outcomes')}\\n\\n"
                f"> [Actual test results, quantitative evaluation metrics, and screenshots: Not Provided by User.]"
            ),
            "advantages": (
                f"Based on the proposed design relative to the existing workflow:\\n\\n"
                f"- Addresses limitations noted in the existing system: {val('existing_system')}\\n"
                f"- Supports the stated goal: {val('expected_outcomes')}"
            ),
            "limitations": (
                f"- Empirical test metrics and deployment benchmarks have not yet been supplied.\\n"
                f"- Output depth depends directly on the completeness of user-provided inputs.\\n"
                f"- [Add project-specific constraints observed during implementation.]"
            ),
            "conclusion": (
                f"**{val('project_title')}** documents a structured solution targeting {val('problem_statement')}. "
                f"The design aligns with the declared objectives ({val('project_objectives')}) and outlines clear steps "
                f"toward {val('expected_outcomes')}."
            ),
            "future_enhancements": (
                f"- Expand automated testing and capture reproducible benchmark metrics.\\n"
                f"- Evaluate scalability and usability with external stakeholders.\\n"
                f"- [Add domain-specific features planned beyond current scope.]"
            ),
            "references": (
                project.get("references_text", "").strip()
                or "[No verified references supplied by user. Add real papers, books, or official framework docs before submission.]"
            ),
        }
        return mapping.get(sid, val("project_overview"))

    def generate_section(
        self,
        section_def: dict,
        project: dict,
        nlp_data: dict,
        template: dict,
        custom_instruction: str = "",
    ) -> Tuple[str, str]:
        """Returns (generated_markdown, optional_warning)."""
        if self.pipeline is None:
            return (
                self._deterministic_fallback(section_def, project, nlp_data),
                self.load_error or "Fallback mode active.",
            )

        prompt = self._build_prompt(section_def, project, nlp_data, template, custom_instruction)
        try:
            output = self.pipeline(prompt, do_sample=False)[0]["generated_text"].strip()
            if len(output.split()) < 18:
                # Enrich short Seq2Seq output with structured facts without inventing claims
                base = self._deterministic_fallback(section_def, project, nlp_data)
                return f"{output}\\n\\n{base}", ""
            return output, ""
        except Exception as exc:
            return (
                self._deterministic_fallback(section_def, project, nlp_data),
                f"Inference fallback used for this section: {exc}",
            )
`,
  },
  {
    path: 'AI_Project_Documentation_Assistant/utils/template_manager.py',
    language: 'python',
    description: 'Dictionary-based template manager defining 18 ordered sections and sample internship project.',
    content: `"""
Template Manager (JSON/Dictionary-based; no database required).
"""

ORDERED_SECTIONS = [
    {"id": "title_page", "order": 1, "title": "Title Page"},
    {"id": "abstract", "order": 2, "title": "Abstract"},
    {"id": "introduction", "order": 3, "title": "Introduction"},
    {"id": "problem_statement", "order": 4, "title": "Problem Statement"},
    {"id": "existing_system", "order": 5, "title": "Existing System"},
    {"id": "proposed_system", "order": 6, "title": "Proposed System"},
    {"id": "objectives", "order": 7, "title": "Objectives"},
    {"id": "system_requirements", "order": 8, "title": "System Requirements"},
    {"id": "methodology", "order": 9, "title": "Methodology"},
    {"id": "system_architecture", "order": 10, "title": "System Architecture"},
    {"id": "module_description", "order": 11, "title": "Module Description"},
    {"id": "implementation_details", "order": 12, "title": "Implementation Details"},
    {"id": "results_and_discussion", "order": 13, "title": "Results and Discussion"},
    {"id": "advantages", "order": 14, "title": "Advantages"},
    {"id": "limitations", "order": 15, "title": "Limitations"},
    {"id": "conclusion", "order": 16, "title": "Conclusion"},
    {"id": "future_enhancements", "order": 17, "title": "Future Enhancements"},
    {"id": "references", "order": 18, "title": "References"},
]

DOCUMENT_TEMPLATES = [
    {
        "id": "academic_internship",
        "name": "AI & Data Science Internship Report",
        "description": "18-section structured report for internship reviews at Data Alcott Systems.",
        "tone_guidance": "Formal, evidence-grounded technical writing suitable for academic evaluation.",
    },
    {
        "id": "engineering_srs",
        "name": "Software Engineering Project Report",
        "description": "Focuses on system requirements, architecture, and modular breakdown.",
        "tone_guidance": "Clear, specification-oriented engineering prose.",
    },
    {
        "id": "research_draft",
        "name": "Applied Research Technical Draft",
        "description": "Academic style highlighting problem formulation and methodology.",
        "tone_guidance": "Analytical, cautious academic voice distinguishing inputs from unverified results.",
    },
]

SAMPLE_PROJECT = {
    "project_title": "Smart Campus Energy Monitoring and Anomaly Detection System",
    "project_domain": "Artificial Intelligence, IoT Analytics & Sustainable Systems",
    "project_overview": (
        "A web-based monitoring and analytical platform that ingests hourly electricity consumption "
        "logs from university building meters, cleans missing sensor readings, visualizes usage "
        "trends by department, and flags abnormal load spikes using unsupervised machine learning."
    ),
    "problem_statement": (
        "Campus facility teams review monthly utility bills weeks after consumption occurs, so "
        "abnormal overnight HVAC loads and peak surges go unnoticed until billing cycles close."
    ),
    "existing_system": (
        "Staff export CSV files from isolated meter dashboards and inspect totals manually once a month, "
        "which is slow, error-prone, and lacks automated anomaly alerts."
    ),
    "proposed_system": (
        "A Flask dashboard that validates CSV/API meter streams, builds baseline load profiles per "
        "building, applies Isolation Forest anomaly detection, and presents prioritized alert lists."
    ),
    "technologies_used": "Flask, Bootstrap 5, Pandas, Scikit-learn, Plotly.js, NumPy, JSON storage",
    "programming_languages": "Python, JavaScript, HTML5, CSS3",
    "project_objectives": (
        "1. Automate ingestion and cleaning of electricity meter logs.\\n"
        "2. Detect abnormal spikes relative to weekday/weekend baselines.\\n"
        "3. Provide an accessible dashboard with exportable audit summaries."
    ),
    "methodology": (
        "Data collection -> Schema validation -> Timestamp alignment & gap interpolation -> "
        "Rolling feature engineering -> Isolation Forest scoring -> Interactive dashboard review."
    ),
    "implementation_details": (
        "Flask routes orchestrate CSV upload, Pandas preprocessing, and Scikit-learn Isolation Forest "
        "scoring. Bootstrap 5 and Plotly.js render responsive charts and anomaly tables."
    ),
    "expected_outcomes": (
        "Faster identification of unusual electricity spikes, unified multi-building visibility, "
        "and reproducible audit exports generated from meter logs."
    ),
    "author_name": "Ananya Deshmukh",
    "mentor_name": "Karthik Ramanathan (Senior Data Scientist)",
    "organization_name": "Data Alcott Systems",
    "academic_year": "2026",
    "references_text": (
        "Liu, F. T., Ting, K. M., & Zhou, Z.-H. (2008). Isolation Forest. IEEE ICDM.\\n"
        "Pedregosa, F., et al. (2011). Scikit-learn: Machine Learning in Python. JMLR."
    ),
}


def get_template(template_id: str) -> dict:
    for tpl in DOCUMENT_TEMPLATES:
        if tpl["id"] == template_id:
            return tpl
    return DOCUMENT_TEMPLATES[0]
`,
  },
  {
    path: 'AI_Project_Documentation_Assistant/utils/document_builder.py',
    language: 'python',
    description: 'Markdown builder, plain-text converter, completeness checker, and diagram suggestion generator.',
    content: `"""
Document assembly, TOC generation, quality checker, and diagram suggestions.
"""

import re


def _slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9\\s-]", "", text.lower()).strip().replace(" ", "-")


def build_markdown_document(record: dict) -> str:
    title = record["project"].get("project_title", "Project Documentation")
    sections = sorted(record.get("sections", []), key=lambda s: s["order"])
    toc = [f"{s['order']}. [{s['title']}](#{_slugify(s['title'])})" for s in sections]

    lines = [
        f"# {title}",
        "",
        "---",
        "",
        "## Table of Contents",
        "",
        *toc,
        "",
        "---",
        "",
    ]

    for s in sections:
        lines.append(f"## {s['order']}. {s['title']}")
        lines.append("")
        lines.append(s.get("content", "").strip() or "*Pending generation.*")
        lines.append("")
        lines.append("---")
        lines.append("")

    return "\\n".join(lines)


def build_plain_text_document(record: dict) -> str:
    md = build_markdown_document(record)
    text = re.sub(r"^#{1,6}\\s*", "", md, flags=re.MULTILINE)
    text = re.sub(r"\\*\\*(.*?)\\*\\*", r"\\1", text)
    text = re.sub(r"\\*(.*?)\\*", r"\\1", text)
    text = re.sub(r"\\[([^\\]]+)\\]\\([^)]+\\)", r"\\1", text)
    text = re.sub(r"^---$", "-" * 60, text, flags=re.MULTILINE)
    return text.strip()


def check_completeness(project: dict, required_fields: list[str], sections: list[dict]) -> dict:
    provided = [f for f in required_fields if (project.get(f) or "").strip()]
    missing = [f.replace("_", " ").title() for f in required_fields if f not in provided]
    percent = round((len(provided) / len(required_fields)) * 100) if required_fields else 0
    return {
        "provided_count": len(provided),
        "total_count": len(required_fields),
        "percent": percent,
        "missing_fields": missing,
        "sections_completed": len([s for s in sections if (s.get("content") or "").strip()]),
        "sections_total": len(sections),
    }


def suggest_diagrams(project: dict) -> list[dict]:
    title = project.get("project_title", "the system")
    return [
        {
            "title": f"System Architecture Diagram of {title}",
            "section": "System Architecture",
            "type": "Layered Block Diagram",
            "tools": "Draw.io / Lucidchart / Mermaid",
        },
        {
            "title": "Data Flow Diagram (DFD Level 0 & 1)",
            "section": "Methodology",
            "type": "Data Flow Diagram",
            "tools": "Draw.io / PlantUML",
        },
        {
            "title": "User Workflow & Use Case Diagram",
            "section": "Proposed System",
            "type": "UML Use Case Diagram",
            "tools": "StarUML / Mermaid",
        },
        {
            "title": "Existing vs. Proposed Workflow Comparison",
            "section": "Existing System",
            "type": "Side-by-Side Swimlane",
            "tools": "Figma / Draw.io",
        },
    ]
`,
  },
  {
    path: 'AI_Project_Documentation_Assistant/utils/pdf_export.py',
    language: 'python',
    description: 'ReportLab PDF generator creating title page, table of contents, headers, footers, and formatted sections.',
    content: `"""
ReportLab PDF Export Module
Generates a structured academic report PDF with cover page,
table of contents, headers, footers, and clean section typography.
"""

from datetime import datetime
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    PageBreak,
    HRFlowable,
)


def _escape(text: str) -> str:
    return (
        (text or "")
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )


def generate_pdf_report(record: dict, output_path: str) -> str:
    project = record.get("project", {})
    title = project.get("project_title", "Project Documentation Report")
    sections = sorted(record.get("sections", []), key=lambda s: s["order"])

    doc = SimpleDocTemplate(
        output_path,
        pagesize=A4,
        rightMargin=0.8 * inch,
        leftMargin=0.8 * inch,
        topMargin=0.85 * inch,
        bottomMargin=0.75 * inch,
        title=title,
        author=project.get("author_name", "Project Author"),
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "CoverTitle",
        parent=styles["Title"],
        fontSize=24,
        leading=30,
        textColor=colors.HexColor("#0F172A"),
        spaceAfter=14,
    )
    h1_style = ParagraphStyle(
        "SectionTitle",
        parent=styles["Heading1"],
        fontSize=15,
        leading=20,
        textColor=colors.HexColor("#1D4ED8"),
        spaceBefore=6,
        spaceAfter=8,
    )
    body_style = ParagraphStyle(
        "BodyTextClean",
        parent=styles["BodyText"],
        fontSize=10.5,
        leading=15.5,
        textColor=colors.HexColor("#334155"),
        spaceAfter=6,
    )
    meta_style = ParagraphStyle(
        "MetaText",
        parent=styles["BodyText"],
        fontSize=10.5,
        leading=16,
        textColor=colors.HexColor("#475569"),
    )

    story = [
        Spacer(1, 1.4 * inch),
        Paragraph("PROJECT DOCUMENTATION REPORT", meta_style),
        Spacer(1, 0.25 * inch),
        Paragraph(_escape(title), title_style),
        Paragraph(_escape(project.get("project_domain", "")), meta_style),
        Spacer(1, 0.4 * inch),
        HRFlowable(width="100%", thickness=1, color=colors.HexColor("#CBD5E1")),
        Spacer(1, 0.4 * inch),
        Paragraph(f"<b>Organization:</b> {_escape(project.get('organization_name') or 'Not Provided')}", meta_style),
        Paragraph(f"<b>Submitted By:</b> {_escape(project.get('author_name') or 'Not Provided')}", meta_style),
        Paragraph(f"<b>Mentor / Guide:</b> {_escape(project.get('mentor_name') or 'Not Provided')}", meta_style),
        Paragraph(f"<b>Academic Year:</b> {_escape(project.get('academic_year') or str(datetime.now().year))}", meta_style),
        PageBreak(),
        Paragraph("Table of Contents", h1_style),
        HRFlowable(width="100%", thickness=0.75, color=colors.HexColor("#1D4ED8")),
        Spacer(1, 0.2 * inch),
    ]

    for s in sections:
        story.append(
            Paragraph(f"<b>{s['order']:02d}.</b> {_escape(s['title'])}", body_style)
        )

    for s in sections:
        story.append(PageBreak())
        story.append(Paragraph(f"{s['order']}. {_escape(s['title'])}", h1_style))
        story.append(HRFlowable(width="100%", thickness=0.75, color=colors.HexColor("#E2E8F0")))
        story.append(Spacer(1, 0.16 * inch))
        for block in (s.get("content") or "").split("\\n\\n"):
            cleaned = block.strip()
            if not cleaned:
                continue
            formatted = _escape(cleaned).replace("\\n", "<br/>")
            story.append(Paragraph(formatted, body_style))

    def _header_footer(canvas, pdf_doc):
        if pdf_doc.page == 1:
            return
        canvas.saveState()
        canvas.setFont("Helvetica", 8)
        canvas.setFillColor(colors.HexColor("#64748B"))
        canvas.drawString(0.8 * inch, A4[1] - 0.45 * inch, title[:65])
        canvas.drawRightString(A4[0] - 0.8 * inch, 0.45 * inch, f"Page {pdf_doc.page}")
        canvas.restoreState()

    doc.build(story, onFirstPage=_header_footer, onLaterPages=_header_footer)
    return output_path
`,
  },
];
