import dotenv from 'dotenv';
dotenv.config();

import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import PDFDocument from 'pdfkit';
import { GoogleGenAI } from '@google/genai';
import {
  analyzeProjectNLP,
  buildMarkdownDocument,
  buildPlainTextDocument,
  countWords,
} from './src/lib/nlp.ts';
import {
  DOCUMENT_TEMPLATES,
  INPUT_FIELD_LABELS,
  ORDERED_SECTIONS,
  REQUIRED_PROJECT_FIELDS,
  getTemplateById,
} from './src/lib/templates.ts';
import type {
  DocSection,
  ProjectInput,
  SectionId,
} from './src/types/documentation.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-helium';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    return null;
  }
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function buildSectionPrompt(
  input: ProjectInput,
  sectionId: SectionId,
  templateId: string,
  customInstruction?: string
): { systemInstruction: string; userPrompt: string; missingFields: string[] } {
  const template = getTemplateById(templateId);
  const sectionDef = ORDERED_SECTIONS.find((s) => s.id === sectionId);
  if (!sectionDef) {
    throw new Error(`Unknown section id: ${sectionId}`);
  }

  const nlp = analyzeProjectNLP(input);
  const missingFields = REQUIRED_PROJECT_FIELDS.filter(
    (field) => !(input[field] ?? '').trim()
  ).map((field) => INPUT_FIELD_LABELS[field]);

  const primaryMissing = sectionDef.primarySourceFields
    .filter((field) => !(input[field] ?? '').trim())
    .map((field) => INPUT_FIELD_LABELS[field]);

  const factsBlock = (Object.keys(INPUT_FIELD_LABELS) as Array<keyof ProjectInput>)
    .map((key) => {
      const value = (input[key] ?? '').trim();
      return `- **${INPUT_FIELD_LABELS[key]}**: ${value || '[Not Provided by User]'}`;
    })
    .join('\n');

  const topKeywords = nlp.topKeywords
    .slice(0, 8)
    .map((k) => k.term)
    .join(', ');

  const systemInstruction = `You are a senior technical writer and AI & Data Science documentation specialist preparing a formal section for an academic/engineering project report.

Strict honesty & quality rules:
1. Write ONLY the body content for the requested section in clean Markdown. Do NOT repeat the top-level numbered section heading (e.g. do not start with "## 2. Abstract") because the application renders the section title automatically.
2. NEVER invent, fabricate, or hallucinate project results, quantitative accuracy percentages, benchmark scores, datasets, technologies, programming languages, libraries, or academic citations that were not supplied by the user.
3. Whenever a required detail needed for this section is marked "[Not Provided by User]", explicitly state it cleanly using a short bracketed note such as "[Not Provided by User: specify ...]" so the student knows what to fill in before submission.
4. Do NOT write filler fluff, repetitive boilerplate, or generic self-references. Keep every paragraph specific, crisp, structured, and grounded in the supplied project facts.
5. Tone guidance: ${template.toneGuidance}
6. Target length: ~180–380 words depending on section scope (Title Page ~80–140 words structured cleanly; Methodology, Architecture, Module Description, Implementation Details ~260–420 words using clean Markdown subheadings or bullets).`;

  const sectionSpecificGuidance: Record<SectionId, string> = {
    title_page:
      'Format a crisp, formal Markdown Title Page block displaying Project Title, Domain, Organization/Institution, Author, Mentor/Guide, Academic Year, and Document Type. Mark any missing metadata cleanly as [Not Provided by User].',
    abstract:
      'Summarize the problem, proposed solution, technologies explicitly listed by the user, methodology overview, and expected outcomes in 1–2 concise academic paragraphs plus a **Keywords:** line derived from the extracted NLP keywords.',
    introduction:
      'Introduce the project domain, real-world motivation, project scope, and how the report is organized across the remaining chapters.',
    problem_statement:
      'Define the core operational or technical problem clearly, detailing root pain points strictly grounded in the user input and contrasting with current limitations.',
    existing_system:
      'Describe the existing workflow/system supplied by the user and list its concrete drawbacks in structured bullets. Do not invent competing commercial products unless mentioned.',
    proposed_system:
      'Explain the proposed system architecture concept, core capabilities, and how it directly resolves the drawbacks of the existing system.',
    objectives:
      'Present clear, numbered, actionable engineering objectives grounded in the user-supplied objectives and expected outcomes.',
    system_requirements:
      'Split into **Software Requirements** and **Hardware Requirements**. Only list technologies and languages supplied by the user under Software Requirements; mark minimum hardware specs as "[Recommended baseline — verify against actual deployment environment]" since hardware is rarely specified.',
    methodology:
      'Detail the step-by-step lifecycle or analytical pipeline using numbered stages derived directly from the user input.',
    system_architecture:
      'Describe the conceptual multi-layer architecture (Presentation, Application/API, Processing/NLP/AI, Storage/Export) mapped strictly to the supplied stack. Include a clean ASCII/text layer flow diagram inside a fenced code block if helpful.',
    module_description:
      'Break the project into logical functional modules (Inputs, Processing, Outputs, Responsibilities) matching the proposed system and implementation details.',
    implementation_details:
      'Explain how each major component is implemented using the user-supplied programming languages and frameworks. If code details are brief, note clearly where actual module details or snippets should be inserted.',
    results_and_discussion:
      'Frame evaluation and discussion around the user-supplied expected outcomes and verification plan. Do NOT invent experimental metrics, accuracy percentages, latency figures, or screenshots. Clearly note "[Actual test results and evaluation metrics: Not Provided by User]".',
    advantages:
      'Provide a concise bulleted list of practical advantages logically supported by the proposed design relative to the existing workflow.',
    limitations:
      'Provide honest technical constraints, data/input dependencies, and evaluation boundaries (e.g., lack of supplied empirical test metrics, deployment scope).',
    conclusion:
      'Synthesize the project problem, documented solution, key deliverables, and readiness for further validation without exaggerating unproven claims.',
    future_enhancements:
      'Suggest 4–6 realistic, domain-relevant extensions clearly labeled as proposed future work (not yet implemented).',
    references:
      'Format ONLY the references explicitly provided by the user in a numbered academic list. If no references were supplied, state clearly that no citations were provided and list 3–4 generic source categories (e.g., official framework documentation) as placeholders labeled "[Placeholder — replace with exact verified URL/citation]". Do NOT invent fake paper titles, authors, DOIs, or publication years.',
  };

  const userPrompt = `Document Template: ${template.name}
Section Number: ${sectionDef.order} of ${ORDERED_SECTIONS.length}
Section Title: ${sectionDef.title}
Section Purpose: ${sectionDef.shortDescription}
Section Drafting Instructions: ${sectionSpecificGuidance[sectionId]}

User-Supplied Project Details:
${factsBlock}

NLP Analysis Context (computed locally from user inputs):
- Top Extracted Keywords: ${topKeywords || 'None yet'}
- Extractive Summary: ${nlp.extractiveSummary}
- Missing Primary Fields for This Section: ${primaryMissing.length > 0 ? primaryMissing.join(', ') : 'None'}
${customInstruction?.trim() ? `\nAdditional User Refinement Request:\n${customInstruction.trim()}\n` : ''}

Generate the Markdown content for "${sectionDef.title}" now.`;

  return { systemInstruction, userPrompt, missingFields: primaryMissing };
}

async function callGeminiWithRetry(
  ai: GoogleGenAI,
  systemInstruction: string,
  userPrompt: string,
  maxRetries = 2
): Promise<string> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        input: userPrompt,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      const text = interaction.output_text?.trim();
      if (!text) {
        throw new Error('The AI model returned an empty response for this section.');
      }
      return text;
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      // Do not retry auth or invalid key errors
      if (
        msg.includes('API_KEY_INVALID') ||
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('401') ||
        msg.includes('403')
      ) {
        throw err;
      }
      if (attempt < maxRetries) {
        await new Promise((res) => setTimeout(res, 700 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

function renderMarkdownIntoPdf(doc: PDFKit.PDFDocument, markdown: string) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  let inCodeBlock = false;
  const pageLeft = 58;
  const contentWidth = doc.page.width - pageLeft * 2;

  const ensureSpace = (needed = 40) => {
    if (doc.y + needed > doc.page.height - 64) {
      doc.addPage();
    }
  };

  const stripInlineMd = (text: string) =>
    text
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (trimmed.startsWith('```')) {
      inCodeBlock = !inCodeBlock;
      if (inCodeBlock) {
        doc.moveDown(0.3);
      } else {
        doc.moveDown(0.4);
      }
      continue;
    }

    if (inCodeBlock) {
      ensureSpace(16);
      doc
        .font('Courier')
        .fontSize(8.2)
        .fillColor('#1E293B')
        .text(rawLine || ' ', pageLeft + 10, doc.y, {
          width: contentWidth - 20,
          lineGap: 2,
        });
      continue;
    }

    if (!trimmed) {
      doc.moveDown(0.35);
      continue;
    }

    if (/^---+$/.test(trimmed)) {
      ensureSpace(18);
      const y = doc.y + 4;
      doc
        .strokeColor('#CBD5E1')
        .lineWidth(0.75)
        .moveTo(pageLeft, y)
        .lineTo(pageLeft + contentWidth, y)
        .stroke();
      doc.moveDown(0.6);
      continue;
    }

    if (trimmed.startsWith('### ')) {
      ensureSpace(28);
      doc
        .moveDown(0.35)
        .font('Helvetica-Bold')
        .fontSize(11.5)
        .fillColor('#1E293B')
        .text(stripInlineMd(trimmed.slice(4)), pageLeft, doc.y, {
          width: contentWidth,
          lineGap: 2,
        });
      doc.moveDown(0.2);
      continue;
    }

    if (trimmed.startsWith('## ')) {
      ensureSpace(32);
      doc
        .moveDown(0.45)
        .font('Helvetica-Bold')
        .fontSize(12.5)
        .fillColor('#1D4ED8')
        .text(stripInlineMd(trimmed.slice(3)), pageLeft, doc.y, {
          width: contentWidth,
          lineGap: 2,
        });
      doc.moveDown(0.2);
      continue;
    }

    if (trimmed.startsWith('# ')) {
      ensureSpace(36);
      doc
        .moveDown(0.5)
        .font('Helvetica-Bold')
        .fontSize(14)
        .fillColor('#0F172A')
        .text(stripInlineMd(trimmed.slice(2)), pageLeft, doc.y, {
          width: contentWidth,
          lineGap: 3,
        });
      doc.moveDown(0.25);
      continue;
    }

    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      // Skip separator rows like |---|---|
      if (/^\|[\s\-:|]+\|$/.test(trimmed)) continue;
      ensureSpace(18);
      const cells = trimmed
        .slice(1, -1)
        .split('|')
        .map((c) => stripInlineMd(c.trim()));
      doc
        .font('Helvetica')
        .fontSize(9.2)
        .fillColor('#334155')
        .text(cells.join('   |   '), pageLeft + 6, doc.y, {
          width: contentWidth - 12,
          lineGap: 2.5,
        });
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      ensureSpace(18);
      const bulletText = stripInlineMd(trimmed.replace(/^[-*]\s+/, ''));
      doc
        .font('Helvetica')
        .fontSize(10.2)
        .fillColor('#334155')
        .text(`•  ${bulletText}`, pageLeft + 12, doc.y, {
          width: contentWidth - 12,
          lineGap: 3,
        });
      doc.moveDown(0.15);
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      ensureSpace(18);
      const itemText = stripInlineMd(trimmed);
      doc
        .font('Helvetica')
        .fontSize(10.2)
        .fillColor('#334155')
        .text(itemText, pageLeft + 10, doc.y, {
          width: contentWidth - 10,
          lineGap: 3,
        });
      doc.moveDown(0.15);
      continue;
    }

    if (trimmed.startsWith('> ')) {
      ensureSpace(22);
      doc
        .font('Helvetica-Oblique')
        .fontSize(9.8)
        .fillColor('#475569')
        .text(stripInlineMd(trimmed.slice(2)), pageLeft + 14, doc.y, {
          width: contentWidth - 20,
          lineGap: 3,
        });
      doc.moveDown(0.25);
      continue;
    }

    ensureSpace(18);
    doc
      .font('Helvetica')
      .fontSize(10.2)
      .fillColor('#334155')
      .text(stripInlineMd(trimmed), pageLeft, doc.y, {
        width: contentWidth,
        align: 'left',
        lineGap: 3.5,
      });
    doc.moveDown(0.25);
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/templates', (_req: Request, res: Response) => {
    res.json({
      templates: DOCUMENT_TEMPLATES,
      sections: ORDERED_SECTIONS,
    });
  });

  app.post('/api/nlp/analyze', (req: Request, res: Response) => {
    try {
      const input = req.body?.input as ProjectInput | undefined;
      if (!input || typeof input !== 'object') {
        res.status(400).json({ error: 'Valid project input payload is required.' });
        return;
      }
      const analysis = analyzeProjectNLP(input);
      res.json(analysis);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'NLP analysis failed.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/generate-section', async (req: Request, res: Response) => {
    try {
      const { input, sectionId, templateId, customInstruction } = req.body as {
        input?: ProjectInput;
        sectionId?: SectionId;
        templateId?: string;
        customInstruction?: string;
      };

      if (!input || !input.projectTitle?.trim()) {
        res.status(400).json({
          error: 'Please provide at least a Project Title before generating documentation.',
        });
        return;
      }

      if (!sectionId || !ORDERED_SECTIONS.some((s) => s.id === sectionId)) {
        res.status(400).json({ error: 'A valid section identifier is required.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'The AI generation service is not configured. Please check that GEMINI_API_KEY is set in Settings > Secrets and try again.',
        });
        return;
      }

      const { systemInstruction, userPrompt, missingFields } = buildSectionPrompt(
        input,
        sectionId,
        templateId || DOCUMENT_TEMPLATES[0].id,
        customInstruction
      );

      const content = await callGeminiWithRetry(ai, systemInstruction, userPrompt);

      res.json({
        sectionId,
        content,
        wordCount: countWords(content),
        missingNotes: missingFields,
        updatedAt: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const rawMessage = err instanceof Error ? err.message : 'Section generation failed.';
      let status = 500;
      let userMessage = rawMessage;

      if (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED')) {
        status = 403;
        userMessage =
          'The Gemini API key could not be authorized. Please verify your key in Settings > Secrets.';
      } else if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
        status = 429;
        userMessage =
          'Rate limit reached for AI generation. Please wait a few seconds and retry this section.';
      }

      res.status(status).json({ error: userMessage });
    }
  });

  app.post('/api/export/markdown', (req: Request, res: Response) => {
    try {
      const { input, sections, referencesList } = req.body as {
        input: ProjectInput;
        sections: DocSection[];
        referencesList: string[];
      };
      const md = buildMarkdownDocument(input, sections || [], referencesList || []);
      const safeName = (input?.projectTitle || 'project-documentation')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'project-documentation';

      res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${safeName}.md"`);
      res.send(md);
    } catch (err: unknown) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Markdown export failed.' });
    }
  });

  app.post('/api/export/txt', (req: Request, res: Response) => {
    try {
      const { input, sections, referencesList } = req.body as {
        input: ProjectInput;
        sections: DocSection[];
        referencesList: string[];
      };
      const txt = buildPlainTextDocument(input, sections || [], referencesList || []);
      const safeName = (input?.projectTitle || 'project-documentation')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'project-documentation';

      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${safeName}.txt"`);
      res.send(txt);
    } catch (err: unknown) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'TXT export failed.' });
    }
  });

  app.post('/api/export/pdf', (req: Request, res: Response) => {
    try {
      const { input, sections, referencesList } = req.body as {
        input: ProjectInput;
        sections: DocSection[];
        referencesList: string[];
      };

      const title = input?.projectTitle?.trim() || 'Project Documentation Report';
      const safeName = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'project-documentation';

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${safeName}.pdf"`);

      const doc = new PDFDocument({
        size: 'A4',
        margin: 58,
        bufferPages: true,
        info: {
          Title: title,
          Author: input?.authorName?.trim() || 'Project Author',
          Subject: input?.projectDomain?.trim() || 'Technical Project Documentation',
          Creator: 'AI Project Documentation Assistant',
        },
      });

      doc.pipe(res);

      const pageWidth = doc.page.width;
      const contentWidth = pageWidth - 116;

      // Cover / Title Page
      doc.rect(0, 0, pageWidth, 12).fill('#1D4ED8');
      doc.rect(0, 12, pageWidth, 4).fill('#6D28D9');

      doc.moveDown(4.5);
      doc
        .font('Helvetica-Bold')
        .fontSize(10.5)
        .fillColor('#1D4ED8')
        .text('PROJECT DOCUMENTATION REPORT', 58, doc.y, {
          width: contentWidth,
          characterSpacing: 1.4,
        });

      doc.moveDown(1.1);
      doc
        .font('Helvetica-Bold')
        .fontSize(26)
        .fillColor('#0F172A')
        .text(title, 58, doc.y, {
          width: contentWidth,
          lineGap: 6,
        });

      if (input?.projectDomain?.trim()) {
        doc.moveDown(0.7);
        doc
          .font('Helvetica')
          .fontSize(12.5)
          .fillColor('#475569')
          .text(input.projectDomain.trim(), 58, doc.y, {
            width: contentWidth,
          });
      }

      doc.moveDown(2.2);
      doc
        .strokeColor('#CBD5E1')
        .lineWidth(1)
        .moveTo(58, doc.y)
        .lineTo(pageWidth - 58, doc.y)
        .stroke();
      doc.moveDown(1.5);

      const metaRows: Array<[string, string]> = [
        ['Organization', input?.organizationName?.trim() || 'Not Provided'],
        ['Submitted By', input?.authorName?.trim() || 'Not Provided'],
        ['Mentor / Guide', input?.mentorName?.trim() || 'Not Provided'],
        ['Academic Year', input?.academicYear?.trim() || new Date().getFullYear().toString()],
        ['Generated On', new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })],
      ];

      for (const [label, value] of metaRows) {
        const y = doc.y;
        doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#64748B').text(label, 58, y, { width: 120 });
        doc.font('Helvetica').fontSize(10.5).fillColor('#0F172A').text(value, 185, y, { width: contentWidth - 127 });
        doc.moveDown(0.65);
      }

      // Table of Contents Page
      const ordered = [...(sections || [])].sort((a, b) => a.order - b.order);
      doc.addPage();
      doc
        .font('Helvetica-Bold')
        .fontSize(18)
        .fillColor('#0F172A')
        .text('Table of Contents', 58, 72, { width: contentWidth });
      doc.moveDown(0.4);
      doc
        .strokeColor('#1D4ED8')
        .lineWidth(1.5)
        .moveTo(58, doc.y)
        .lineTo(150, doc.y)
        .stroke();
      doc.moveDown(1.2);

      for (const s of ordered) {
        const y = doc.y;
        const statusText = s.content?.trim() ? `${s.wordCount || countWords(s.content)} words` : 'Pending';
        doc
          .font('Helvetica-Bold')
          .fontSize(10.5)
          .fillColor('#1E293B')
          .text(`${String(s.order).padStart(2, '0')}.  ${s.title}`, 58, y, {
            width: contentWidth - 90,
          });
        doc
          .font('Helvetica')
          .fontSize(9)
          .fillColor('#64748B')
          .text(statusText, pageWidth - 148, y, {
            width: 90,
            align: 'right',
          });
        doc.moveDown(0.55);
      }

      // Sections
      for (const section of ordered) {
        doc.addPage();
        doc
          .font('Helvetica-Bold')
          .fontSize(9.5)
          .fillColor('#6D28D9')
          .text(`SECTION ${String(section.order).padStart(2, '0')}`, 58, 66, {
            width: contentWidth,
            characterSpacing: 1,
          });
        doc.moveDown(0.25);
        doc
          .font('Helvetica-Bold')
          .fontSize(17)
          .fillColor('#0F172A')
          .text(section.title, 58, doc.y, { width: contentWidth });
        doc.moveDown(0.35);
        doc
          .strokeColor('#E2E8F0')
          .lineWidth(1)
          .moveTo(58, doc.y)
          .lineTo(pageWidth - 58, doc.y)
          .stroke();
        doc.moveDown(0.9);

        let bodyContent = section.content?.trim() || '';
        if (section.id === 'references' && !bodyContent && referencesList?.length) {
          bodyContent = referencesList.map((r, i) => `${i + 1}. ${r}`).join('\n');
        }
        if (!bodyContent) {
          bodyContent = '[This section has not yet been generated. Complete input details and run generation in the workspace.]';
        }

        renderMarkdownIntoPdf(doc, bodyContent);
      }

      // Running header/footer on all pages except cover
      const range = doc.bufferedPageRange();
      for (let i = 1; i < range.count; i++) {
        doc.switchToPage(i);
        doc
          .font('Helvetica')
          .fontSize(8)
          .fillColor('#94A3B8')
          .text(title.slice(0, 70), 58, 30, { width: contentWidth, align: 'left' });
        doc
          .strokeColor('#E2E8F0')
          .lineWidth(0.5)
          .moveTo(58, 43)
          .lineTo(pageWidth - 58, 43)
          .stroke();

        doc
          .font('Helvetica')
          .fontSize(8)
          .fillColor('#64748B')
          .text(
            `Page ${i + 1} of ${range.count}`,
            58,
            doc.page.height - 40,
            { width: contentWidth, align: 'right' }
          );
        doc
          .font('Helvetica')
          .fontSize(8)
          .fillColor('#94A3B8')
          .text(
            input?.organizationName?.trim() || 'AI Project Documentation Assistant',
            58,
            doc.page.height - 40,
            { width: contentWidth - 100, align: 'left' }
          );
      }

      doc.end();
    } catch (err: unknown) {
      if (!res.headersSent) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'PDF export failed.' });
      }
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI Project Documentation Assistant running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
