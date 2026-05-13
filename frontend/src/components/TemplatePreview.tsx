import { useEffect, useRef } from "react";

interface Props {
  html: string;
}

const VANILLA_HEAD = `<meta charset="UTF-8">
<link rel="stylesheet" href="https://assets.ubuntu.com/v1/vanilla_framework_version_4.51.0.min.css" />
<style>body { margin: 1.5rem; }</style>`;

function wrapInDocument(html: string): string {
  if (/<!doctype/i.test(html) || /<html/i.test(html)) {
    return html.includes("<head")
      ? html.replace(/(<head[^>]*>)/i, `$1${VANILLA_HEAD}`)
      : html.replace(/(<html[^>]*>)/i, `$1<head>${VANILLA_HEAD}</head>`);
  }
  return `<!DOCTYPE html><html><head>${VANILLA_HEAD}</head><body>${html}</body></html>`;
}

export function TemplatePreview({ html }: Props) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    const doc = iframe.contentDocument ?? iframe.contentWindow?.document;
    if (!doc) return;
    doc.open();
    if (html) {
      doc.write(wrapInDocument(html));
    } else {
      doc.write(`<!DOCTYPE html><html><head>${VANILLA_HEAD}</head><body><p class="p-text--muted">Nothing to preview yet.</p></body></html>`);
    }
    doc.close();
  }, [html]);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <p className="p-muted-heading">Preview</p>
      <iframe
        ref={iframeRef}
        title="Template preview"
        style={{
          flex: 1,
          width: "100%",
          minHeight: "420px",
          border: "1px solid #d9d9d9",
          borderRadius: "2px",
          background: "#fff",
        }}
        sandbox="allow-same-origin allow-scripts"
      />
    </div>
  );
}
