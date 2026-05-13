import OpenAI from "openai";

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
  const systemPrompt = `You are a template generator. Given a user description, produce a reusable template in the requested format.
- Use {{variable_name}} syntax for placeholders.
- After the template, list all variable names you used.
- Respond with valid JSON matching this schema:
  { "template": "<the template string>", "variables": ["var1", "var2"] }
- The template must be in ${format} format.
- Do not include any text outside the JSON object.`;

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

  return {
    template: parsed.template ?? "",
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

Canonical brand reference:
- Brand colours: Ubuntu Orange #E95420, Canonical Aubergine #772953, Dark Aubergine #2C001E, Warm Grey #AEA79F, Cool Grey #333333
- Font: Ubuntu (font-family: Ubuntu, 'Helvetica Neue', Helvetica, Arial, sans-serif)
- CTA buttons: orange background #E95420, white text, border-radius 2px
- Layout: max-width 600px centred, dark aubergine header, orange top-border accent

Rules:
- Make the minimum changes needed to satisfy the criterion. Preserve unrelated content, structure, and {{variable}} placeholders.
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

  return {
    template: parsed.template ?? template,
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

Canonical brand reference:
- Brand colours: Ubuntu Orange #E95420, Canonical Aubergine #772953, Dark Aubergine #2C001E, Warm Grey #AEA79F, Cool Grey #333333
- Font: Ubuntu (font-family: Ubuntu, 'Helvetica Neue', Helvetica, Arial, sans-serif)
- CTA buttons: orange background #E95420, white text, border-radius 2px
- Layout: max-width 600px centred, dark aubergine header, orange top-border accent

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
