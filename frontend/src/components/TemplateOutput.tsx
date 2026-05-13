import { Button, CodeSnippet } from "@canonical/react-components";
import type { TemplateResult } from "../services/api";

interface Props {
  result: TemplateResult;
}

export function TemplateOutput({ result }: Props) {
  const handleCopy = () => {
    navigator.clipboard.writeText(result.template);
  };

  const handleDownload = () => {
    const ext: Record<string, string> = {
      markdown: "md",
      html: "html",
      text: "txt",
      json: "json",
    };
    const blob = new Blob([result.template], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `template.${ext[result.format] ?? "txt"}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <h3 className="p-heading--4">Generated template</h3>
      {result.variables.length > 0 && (
        <p className="p-text--small">
          <strong>Variables:</strong>{" "}
          {result.variables.map((v) => (
            <code key={v} className="p-code">{`{{${v}}}`}</code>
          )).reduce<React.ReactNode[]>((acc, el, i) => (i === 0 ? [el] : [...acc, ", ", el]), [])}
        </p>
      )}
      <CodeSnippet
        blocks={[{ code: result.template, wrapLines: true }]}
      />
      <div className="u-align--right">
        <Button appearance="base" onClick={handleCopy} className="u-no-margin--bottom">
          Copy
        </Button>
        <Button appearance="base" onClick={handleDownload}>
          Download
        </Button>
      </div>
    </div>
  );
}
