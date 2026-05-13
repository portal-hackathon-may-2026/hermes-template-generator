export interface TemplateResult {
  template: string;
  variables: string[];
  format: string;
}

export async function generateTemplate(
  prompt: string,
  format: string
): Promise<TemplateResult> {
  const res = await fetch("/api/templates/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, format }),
  });

  if (!res.ok) {
    const err = (await res.json()) as { error?: string };
    throw new Error(err.error ?? "Request failed");
  }

  return res.json() as Promise<TemplateResult>;
}
