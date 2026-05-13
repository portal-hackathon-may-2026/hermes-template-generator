import { useState } from "react";
import { ApplicationLayout, Strip, Tabs } from "@canonical/react-components";
import { TemplateEditor, extractVariables } from "./components/TemplateEditor";
import { TemplatePreview } from "./components/TemplatePreview";
import { PromptForm } from "./components/PromptForm";
import { StyleAnalyser } from "./components/StyleAnalyser";

type Mode = "write" | "ai" | "analyse";

const navItems = [
  {
    items: [
      { label: "Generate", icon: "plus", href: "#generate" },
    ],
  },
];

const logo = (
  <a className="p-panel__logo" href="/">
    <div className="p-navigation__logo-tag">
      <img
        className="p-panel__logo-icon"
        alt=""
        src="https://assets.ubuntu.com/v1/82818827-CoF_white.svg"
      />
    </div>
    <span className="p-panel__logo-text is-fading-when-collapsed p-heading--3">
      Templates
    </span>
  </a>
);

const VARIABLE_RE = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g;

function substitute(template: string, variables: Record<string, string>): string {
  return template.replace(VARIABLE_RE, (_, key: string) => variables[key] ?? `{{${key}}}`);
}

const DEFAULT_TEMPLATE = `<h1>Hello, {{name}}!</h1>
<p>Welcome to <strong>{{company}}</strong>.</p>
<p>Your role is: {{role}}</p>`;

export default function App() {
  const [mode, setMode] = useState<Mode>("write");
  const [template, setTemplate] = useState(DEFAULT_TEMPLATE);
  const [variables, setVariables] = useState<Record<string, string>>({});

  const handleVariableChange = (key: string, value: string) => {
    setVariables((prev) => ({ ...prev, [key]: value }));
  };

  const activeKeys = extractVariables(template);
  const activeVars = Object.fromEntries(activeKeys.map((k) => [k, variables[k] ?? ""]));
  const renderedHtml = substitute(template, activeVars);

  const handleGenerated = (result: { template: string; variables: string[] }) => {
    setTemplate(result.template);
    setVariables({});
    setMode("write");
  };

  return (
    <ApplicationLayout logo={logo} navItems={navItems} dark>
      <Strip shallow>
        <h1 className="p-heading--3">Template Generator</h1>
      </Strip>

      <Strip shallow>
        <div style={{ display: "flex", gap: "1.5rem", alignItems: "flex-start" }}>
          <div style={{ flex: "0 0 45%", minWidth: 0 }}>
            <Tabs
              links={[
                {
                  label: "Write",
                  active: mode === "write",
                  onClick: () => setMode("write"),
                  href: "#write",
                },
                {
                  label: "AI Generate",
                  active: mode === "ai",
                  onClick: () => setMode("ai"),
                  href: "#ai",
                },
                {
                  label: "Style Analyser",
                  active: mode === "analyse",
                  onClick: () => setMode("analyse"),
                  href: "#analyse",
                },
              ]}
            />

            <div style={{ marginTop: "1rem" }}>
              {mode === "write" && (
                <TemplateEditor
                  template={template}
                  variables={activeVars}
                  onTemplateChange={setTemplate}
                  onVariableChange={handleVariableChange}
                />
              )}
              {mode === "ai" && (
                <PromptForm onGenerated={handleGenerated} />
              )}
              {mode === "analyse" && (
                <StyleAnalyser template={template} onTemplateChange={setTemplate} />
              )}
            </div>
          </div>
          <div style={{ flex: "1 1 0", minWidth: 0 }}>
            <TemplatePreview html={renderedHtml} />
          </div>
        </div>
      </Strip>
    </ApplicationLayout>
  );
}
