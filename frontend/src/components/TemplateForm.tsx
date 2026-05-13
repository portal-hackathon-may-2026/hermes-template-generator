import React, { useState } from "react";
import { Button, Form, Select, Textarea } from "@canonical/react-components";
import { generateTemplate } from "../services/api";
import type { TemplateResult } from "../services/api";

const FORMAT_OPTIONS = [
  { value: "markdown", label: "Markdown" },
  { value: "html", label: "HTML" },
  { value: "text", label: "Plain text" },
  { value: "json", label: "JSON" },
];

interface Props {
  onResult: (result: TemplateResult) => void;
  onError: (message: string) => void;
  onPromptChange: (prompt: string) => void;
}

export function TemplateForm({ onResult, onError, onPromptChange }: Props) {
  const [prompt, setPrompt] = useState("");
  const [format, setFormat] = useState("markdown");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setLoading(true);
    try {
      const result = await generateTemplate(prompt, format);
      onResult(result);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Form onSubmit={handleSubmit}>
      <Textarea
        id="prompt"
        label="Describe your template"
        placeholder="e.g. A weekly status update email for a software team"
        value={prompt}
        onChange={(e) => { setPrompt(e.target.value); onPromptChange(e.target.value); }}
        rows={4}
        required
      />
      <Select
        id="format"
        label="Output format"
        options={FORMAT_OPTIONS}
        value={format}
        onChange={(e) => setFormat(e.target.value)}
      />
      <Button type="submit" appearance="positive" disabled={loading}>
        {loading ? "Generating…" : "Generate template"}
      </Button>
    </Form>
  );
}
