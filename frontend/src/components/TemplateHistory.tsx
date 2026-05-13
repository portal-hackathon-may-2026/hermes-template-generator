import { Button, CodeSnippet } from "@canonical/react-components";
import type { TemplateResult } from "../services/api";

interface HistoryEntry {
  id: number;
  prompt: string;
  result: TemplateResult;
  createdAt: string;
}

interface Props {
  history: HistoryEntry[];
  onSelect: (result: TemplateResult) => void;
  onClear: () => void;
}

export function TemplateHistory({ history, onSelect, onClear }: Props) {
  if (history.length === 0) {
    return (
      <div className="p-empty-state">
        <p className="p-text--small u-text--muted">No generations yet.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="u-align--right">
        <Button appearance="base" small onClick={onClear}>
          Clear history
        </Button>
      </div>
      <ul className="p-list">
        {history.map((entry) => (
          <li key={entry.id} className="p-list__item">
            <button
              className="p-button--link u-no-margin"
              onClick={() => onSelect(entry.result)}
            >
              <span className="p-text--small">
                {entry.createdAt} — {entry.result.format}
              </span>
              <br />
              <span>{entry.prompt.slice(0, 60)}{entry.prompt.length > 60 ? "…" : ""}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export type { HistoryEntry };
