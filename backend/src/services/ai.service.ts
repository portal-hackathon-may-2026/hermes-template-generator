import OpenAI from "openai";
import juice from "juice";

const BRAND_REFERENCE = `Canonical brand reference:
- Brand colours: Ubuntu Orange #E95420, Canonical Aubergine #772953, Dark Aubergine #2C001E, Warm Grey #AEA79F, Cool Grey #333333
- Font: Ubuntu (font-family: Ubuntu, 'Helvetica Neue', Helvetica, Arial, sans-serif)
- CTA buttons: orange background #E95420, white text, border-radius 2px
- Layout: max-width 600px centred, dark aubergine header, orange top-border accent`;

const EMAIL_HTML_RULES = `HTML email rendering rules — these are not negotiable:
- Inline styles ONLY. Every CSS rule must be a style="..." attribute on the element it applies to. Do NOT emit <style>, <link>, <script>, <form>, or <iframe> tags.
- No CSS pseudo-classes (:hover, :focus), @media queries, or animations — they are stripped by most email clients.
- Layout MUST use nested tables: an outer <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"> wrapping an inner content <table> with width="600" and align="center". Do NOT use flexbox, grid, or div-based layout for structure. Spacing goes on <td> via padding; <div> is only for grouping content.
- Set the Ubuntu font stack on every text-bearing element (h1, h2, p, td, a, span) — Outlook does not inherit fonts reliably. Avoid relying on border-radius or box-shadow for load-bearing visuals; they render flat in Outlook desktop.
- CTA button pattern (use this shape, swapping href/colour/copy):
  <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#E95420" style="border-radius: 2px;"><a href="{{cta_url}}" style="display: inline-block; padding: 12px 24px; color: #ffffff; font-family: Ubuntu, 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 15px; font-weight: 700; text-decoration: none;">{{cta_text}}</a></td></tr></table>
- Max content width 600px. Header cell uses background #2C001E with a 4px solid #E95420 top border.
- {{variable_name}} placeholders (snake_case, ascii) for every value the user should fill in.`;

let _client: OpenAI | null = null;

function getClient(): OpenAI | null {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey || !apiKey.startsWith("sk-or-")) return null;
  if (!_client) {
    _client = new OpenAI({
      apiKey,
      baseURL: "https://openrouter.ai/api/v1",
    });
  }
  return _client;
}

function mockTemplate(prompt: string, format: string): TemplateResult {
  const slug = prompt.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 30);
  const template = `<section>
  <h1>{{title}}</h1>
  <p class="subtitle">{{subtitle}}</p>
  <!-- Generated from prompt: "${prompt.slice(0, 60)}" -->
  <div class="content">
    <p>{{body}}</p>
  </div>
  <footer>
    <span>{{author}}</span> &mdash; <time>{{date}}</time>
  </footer>
</section>`;
  return {
    template,
    variables: ["title", "subtitle", "body", "author", "date"],
    format,
  };
}

export interface TemplateResult {
  template: string;
  variables: string[];
  format: string;
}

export type AnalysisStatus = "pass" | "warn" | "fail";

export interface CriterionResult {
  criterion: string;
  status: AnalysisStatus;
  notes: string;
}

export interface AnalysisReport {
  results: CriterionResult[];
  summary: string;
}

export async function generateTemplate(
  prompt: string,
  format: string
): Promise<TemplateResult> {
  const client = getClient();
  if (!client) return mockTemplate(prompt, format);

  const isHtml = format === "html";
  const systemPrompt = isHtml
    ? `You generate HTML email templates for Canonical (the company behind Ubuntu).

${BRAND_REFERENCE}

${EMAIL_HTML_RULES}

Output ONLY a valid JSON object, no markdown fences:
{ "template": "<the full HTML email starting with <!doctype html>>", "variables": ["var1", "var2"] }

"variables" lists every distinct {{variable}} you used, in order of first appearance.`
    : `You are a template generator. Given a user description, produce a reusable template in ${format} format.
- Use {{variable_name}} syntax for placeholders.
- Respond with ONLY a valid JSON object: { "template": "...", "variables": ["var1", "var2"] }.`;

  const response = await client.chat.completions.create({
    model: process.env.OPENROUTER_MODEL ?? "~moonshotai/kimi-latest",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: prompt },
    ],
  });

  const raw = response.choices[0]?.message?.content ?? "{}";
  const content = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/i, "").trim();
  const parsed = JSON.parse(content) as { template?: string; variables?: string[] };

  let template = parsed.template ?? "";
  if (isHtml && template) {
    template = juice(template);
  }

  return {
    template,
    variables: parsed.variables ?? [],
    format,
  };
}

function mockAnalysis(criteria: string[]): AnalysisReport {
  return {
    results: criteria.map((criterion) => ({
      criterion,
      status: "warn" as AnalysisStatus,
      notes: "No API key configured — this is a mock result.",
    })),
    summary: "Mock mode: configure OPENROUTER_API_KEY to get real analysis.",
  };
}

export interface FixResult {
  template: string;
  changes: string;
}

function mockFix(template: string): FixResult {
  return {
    template,
    changes: "Mock mode: configure OPENROUTER_API_KEY to apply real fixes.",
  };
}

export async function fixTemplate(
  template: string,
  criterion: string,
  notes: string
): Promise<FixResult> {
  const client = getClient();
  if (!client) return mockFix(template);

  const systemPrompt = `You rewrite HTML email templates to satisfy a specific quality criterion.

${BRAND_REFERENCE}

Rules:
- Make the minimum changes needed to satisfy the criterion. Preserve unrelated content, structure, and {{variable}} placeholders.
- Keep styles inline on each element. Do NOT introduce <style>, <link>, or <script> tags, flexbox/grid layout, or CSS pseudo-classes (:hover, :focus).
- Do not invent new copy unless the criterion explicitly requires it.
- Output ONLY a valid JSON object, no markdown fences:
  { "template": "<the rewritten template>", "changes": "<1-2 sentences describing what you changed>" }`;

  const userMessage = `Criterion to satisfy: ${criterion}
Analyser notes: ${notes}

Current template:
\`\`\`html
${template}
\`\`\``;

  const response = await client.chat.completions.create({
    model: process.env.OPENROUTER_MODEL ?? "~moonshotai/kimi-latest",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userMessage },
    ],
  });

  const raw = response.choices[0]?.message?.content ?? "{}";
  const json = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/i, "").trim();
  const parsed = JSON.parse(json) as { template?: string; changes?: string };

  let fixed = parsed.template ?? template;
  if (fixed) fixed = juice(fixed);

  return {
    template: fixed,
    changes: parsed.changes ?? "",
  };
}

export async function analyseTemplate(
  template: string,
  criteria: string[]
): Promise<AnalysisReport> {
  const client = getClient();
  if (!client) return mockAnalysis(criteria);

  const criteriaList = criteria.map((c, i) => `${i + 1}. ${c}`).join("\n");

  const systemPrompt = `You are a quality analyst reviewing HTML email templates against specific criteria.
For each criterion, evaluate the template and respond with a status and concise notes.

Status values:
- "pass"  — the template clearly satisfies this criterion
- "warn"  — partially satisfied or could be improved
- "fail"  — criterion is not met at all

${BRAND_REFERENCE}

Respond with ONLY a valid JSON object, no markdown fences:
{
  "results": [
    { "criterion": "<criterion name>", "status": "pass"|"warn"|"fail", "notes": "<1-2 sentence explanation>" }
  ],
  "summary": "<2-3 sentence overall summary>"
}`;

  const userMessage = `Evaluate this HTML email template against the following criteria:\n\n${criteriaList}\n\nTemplate:\n\`\`\`html\n${template}\n\`\`\``;

  const response = await client.chat.completions.create({
    model: process.env.OPENROUTER_MODEL ?? "~moonshotai/kimi-latest",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userMessage },
    ],
  });

  const raw = response.choices[0]?.message?.content ?? "{}";
  const json = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/i, "").trim();
  const parsed = JSON.parse(json) as { results?: CriterionResult[]; summary?: string };

  return {
    results: parsed.results ?? [],
    summary: parsed.summary ?? "",
  };
}
