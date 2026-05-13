import { useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { html } from "@codemirror/lang-html";
import { format } from "prettier/standalone";
import * as htmlPlugin from "prettier/plugins/html";
import { Input, Button, Form, ActionButton } from "@canonical/react-components";

interface Props {
  template: string;
  variables: Record<string, string>;
  onTemplateChange: (value: string) => void;
  onVariableChange: (key: string, value: string) => void;
}

const VARIABLE_RE = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g;

export function extractVariables(template: string): string[] {
  const seen = new Set<string>();
  const matches = [...template.matchAll(VARIABLE_RE)];
  for (const m of matches) seen.add(m[1]);
  return [...seen];
}

export function TemplateEditor({
  template,
  variables,
  onTemplateChange,
  onVariableChange,
}: Props) {
  const keys = extractVariables(template);
  const [formatError, setFormatError] = useState<string | null>(null);
  const [formatting, setFormatting] = useState(false);

  const handleFormat = async () => {
    if (!template.trim()) return;
    setFormatting(true);
    setFormatError(null);
    try {
      const formatted = await format(template, {
        parser: "html",
        plugins: [htmlPlugin],
        printWidth: 100,
        htmlWhitespaceSensitivity: "ignore",
      });
      onTemplateChange(formatted.trimEnd());
    } catch (err) {
      setFormatError(err instanceof Error ? err.message : "Could not format HTML");
    } finally {
      setFormatting(false);
    }
  };

  return (
    <Form>
      <div className="p-section--shallow">
        <label htmlFor="template-editor" className="p-form__label">
          HTML template
        </label>
        <div
          style={{
            border: "1px solid #cdcdcd",
            borderRadius: "2px",
            overflow: "hidden",
          }}
        >
          <CodeMirror
            value={template}
            height="280px"
            extensions={[html()]}
            onChange={onTemplateChange}
            basicSetup={{
              lineNumbers: true,
              foldGutter: true,
              highlightActiveLine: true,
              bracketMatching: true,
              closeBrackets: true,
              autocompletion: true,
              indentOnInput: true,
            }}
          />
        </div>

      <div style={{ display: "flex", marginTop: "0.5rem" }}>
        <Button
          type="button"
          onClick={handleFormat}
          small
          loading={formatting}
          disabled={!template.trim()}
        >
          Format HTML
        </Button>
        <Button
          type="button"
          small
          onClick={() => onTemplateChange("")}
          disabled={!template}
          >
          Clear
        </Button>
      </div>
    </div>

      {formatError && (
        <p className="p-form-validation__message" role="alert" style={{ marginTop: "0.5rem" }}>
          {formatError}
        </p>
      )}

      {keys.length > 0 && (
        <fieldset>
          <legend className="p-text--small u-text--muted">Detected variables</legend>
          {keys.map((key) => (
            <Input
              key={key}
              id={`var-${key}`}
              type="text"
              label={key}
              value={variables[key] ?? ""}
              onChange={(e) => onVariableChange(key, e.target.value)}
              placeholder={`Value for {{${key}}}`}
            />
          ))}
        </fieldset>
      )}
    </Form>
  );
}
