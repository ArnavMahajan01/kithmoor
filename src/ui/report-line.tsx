import { localReports } from "@persistence/report-store";
import { signal } from "@preact/signals";
import { useState } from "preact/hooks";
import { REPORT_CATEGORIES, type ReportLine, type LineReport } from "@persistence/line-report";
import { Button } from "./components/button";
import { Modal } from "./components/modal";
import { TextInput } from "./components/text-input";
import { ui } from "./state";
import "./styles/report-line.css";

export const reportTarget = signal<ReportLine | null>(null);
export function ReportLineButton({ line }: { line: ReportLine }) {
  return (
    <Button
      variant="ghost"
      icon="flag"
      class="report-line-button"
      aria-label="Report this line"
      title="Report this line"
      onClick={() => {
        reportTarget.value = line;
      }}
    />
  );
}
/** Hosted outside dialogue: a finishing conversation cannot dismiss a report being composed. */
export function ReportDialog() {
  const target = reportTarget.value;
  return target ? <ReportForm key={target.eventId} line={target} /> : null;
}
function ReportForm({ line }: { line: ReportLine }) {
  const [category, setCategory] = useState<LineReport["category"]>("other");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <Modal
      open
      title="Report this line"
      class="report-line-modal"
      onClose={() => {
        reportTarget.value = null;
      }}
    >
      <div class="report-line-fields">
        <blockquote>{line.text}</blockquote>
        <label class="report-category">
          Category
          <select
            aria-label="Report category"
            value={category}
            onChange={(event) => {
              const value = event.currentTarget.value;
              const found = REPORT_CATEGORIES.find((item) => item === value);
              if (found) setCategory(found);
            }}
          >
            {REPORT_CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item === "out-of-character"
                  ? "Out of character"
                  : item[0]!.toUpperCase() + item.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <TextInput
          label="Optional report note"
          value={note}
          onInput={setNote}
          maxLength={1000}
          multiline
          placeholder="What went wrong? (optional)"
        />
        <p>Saved in this browser until its data is cleared. Nothing is sent or uploaded.</p>
        {error && <p role="alert">{error}</p>}
        <Button
          disabled={busy}
          variant="primary"
          onClick={() => {
            setBusy(true);
            setError(null);
            void localReports
              .capture({ line, category, note, reportedAt: new Date().toISOString() })
              .then((result) => {
                if (result.ok) {
                  reportTarget.value = null;
                  ui.toast("Report saved on this device.");
                } else setError(result.error);
              })
              .finally(() => setBusy(false));
          }}
        >
          Save report
        </Button>
      </div>
    </Modal>
  );
}
