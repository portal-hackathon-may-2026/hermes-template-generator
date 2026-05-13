import { useState } from "react";
import { ActionButton, Form, Textarea } from "@canonical/react-components";

interface ExamplePrompt {
  label: string;
  prompt: string;
}

const EXAMPLE_PROMPTS: ExamplePrompt[] = [
  {
    label: "Welcome email",
    prompt:
      "A welcome email for a new Ubuntu Pro subscriber. It should greet them by first name, confirm their subscription tier, link to the getting-started guide, and include a support contact. Use Canonical's friendly but professional tone.",
  },
  {
    label: "Release announcement",
    prompt:
      "An email announcing a new Ubuntu LTS release to existing users. Include the release name (e.g. Ubuntu {{release_name}} LTS), headline new features, a 'Download now' CTA button, and a link to release notes.",
  },
  {
    label: "Community newsletter",
    prompt:
      "A monthly Canonical open-source community newsletter. Sections: intro from the editor, featured project, upcoming events, contributor spotlight, and a closing CTA to join the Matrix channel.",
  },
  {
    label: "Snap package alert",
    prompt:
      "A transactional email notifying a developer that their Snap package {{snap_name}} has been reviewed and published to the Snap Store. Include the version number, a link to the store listing, and next steps for promoting it.",
  },
  {
    label: "Security advisory",
    prompt:
      "A security advisory email from Canonical to Ubuntu administrators. It should reference CVE {{cve_id}}, explain the risk level, list affected Ubuntu versions, provide the patch command, and link to the USN advisory page.",
  },
];

interface TemplateResult {
  template: string;
  variables: string[];
  format: string;
}

interface Props {
  onGenerated: (result: TemplateResult) => void;
}

export function PromptForm({ onGenerated }: Props) {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeExample, setActiveExample] = useState<string | null>(null);

  const handleExample = (example: ExamplePrompt) => {
    setPrompt(example.prompt);
    setActiveExample(example.label);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/templates/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: prompt.trim(), format: "html" }),
      });
      if (!res.ok) {
        const body = (await res.json()) as { error?: string };
        throw new Error(body.error ?? `HTTP ${res.status}`);
      }
      const result = (await res.json()) as TemplateResult;
      onGenerated(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Form onSubmit={handleSubmit}>
      <div>
        <p className="p-muted-heading" style={{ marginBottom: "0.5rem" }}>
          Examples
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }} className="p-section--shallow">
          {EXAMPLE_PROMPTS.map((ex) => (
            <button
              key={ex.label}
              type="button"
              onClick={() => handleExample(ex)}
              className={`p-chip${activeExample === ex.label ? " is-selected" : ""}`}
              style={{ marginBottom: "0rem" }}
            >
              <span className="p-chip__value">{ex.label}</span>
            </button>
          ))}
        </div>
      </div>

      <Textarea
        id="ai-prompt"
        label="Describe your template"
        placeholder="e.g. A welcome email for a new user joining a SaaS product"
        value={prompt}
        onChange={(e) => { setPrompt(e.target.value); setActiveExample(null); }}
        rows={6}
        help="Be specific: describe the purpose, audience, and key sections. Click an example above to get started."
        required
      />
      {error && (
        <p className="p-form-validation__message" role="alert">
          {error}
        </p>
      )}
      <ActionButton
        type="submit"
        appearance="positive"
        loading={loading}
        disabled={!prompt.trim()}
      >
        Generate template
      </ActionButton>
    </Form>
  );
}
