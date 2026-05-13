import { useEffect, useRef, useState } from "react";

interface Props {
  html: string;
}

const PREVIEW_HEAD = `<meta charset="UTF-8">
<link rel="stylesheet" href="https://assets.ubuntu.com/v1/vanilla_framework_version_4.51.0.min.css" />
<style>body { margin: 1.5rem; }</style>
<script>(function(){function post(){parent.postMessage({type:"preview-height",value:document.documentElement.scrollHeight},"*");}window.addEventListener("load",post);new ResizeObserver(post).observe(document.documentElement);})();</script>`;

function wrapInDocument(html: string): string {
  if (/<!doctype/i.test(html) || /<html/i.test(html)) {
    return html.includes("<head")
      ? html.replace(/(<head[^>]*>)/i, `$1${PREVIEW_HEAD}`)
      : html.replace(/(<html[^>]*>)/i, `$1<head>${PREVIEW_HEAD}</head>`);
  }
  return `<!DOCTYPE html><html><head>${PREVIEW_HEAD}</head><body>${html}</body></html>`;
}

export function TemplatePreview({ html }: Props) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(120);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    const doc = iframe.contentDocument ?? iframe.contentWindow?.document;
    if (!doc) return;
    doc.open();
    if (html) {
      doc.write(wrapInDocument(html));
    } else {
      doc.write(`<!DOCTYPE html><html><head>${PREVIEW_HEAD}</head><body><p class="p-text--muted">Nothing to preview yet.</p></body></html>`);
    }
    doc.close();
  }, [html]);

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      const iframe = iframeRef.current;
      if (!iframe || event.source !== iframe.contentWindow) return;
      const data = event.data as { type?: string; value?: number };
      if (data?.type === "preview-height" && typeof data.value === "number") {
        setHeight(data.value);
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, []);

  return (
    <div>
      <p className="p-muted-heading">Preview</p>
      <iframe
        ref={iframeRef}
        title="Template preview"
        style={{
          display: "block",
          width: "100%",
          height: `${height}px`,
          border: "1px solid #d9d9d9",
          borderRadius: "2px",
          background: "#fff",
        }}
        sandbox="allow-same-origin allow-scripts"
      />
    </div>
  );
}
