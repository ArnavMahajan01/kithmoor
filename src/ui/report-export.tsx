import { useState } from "preact/hooks";
import { localReports } from "@persistence/report-store";
import { Button } from "./components/button";
import { ui } from "./state";

export function downloadReports(json: string): void {
  const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "kithmoor-reports.json";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function ReportExport() {
  const [busy, setBusy] = useState(false);
  return (
    <div class="settings-fields">
      <p>
        Line reports stay in this browser. Export a JSON copy to review or share yourself; this does
        not upload them.
      </p>
      <Button
        disabled={busy}
        onClick={() => {
          setBusy(true);
          void localReports
            .exportJson()
            .then((result) => {
              if (result.ok) downloadReports(result.value);
              else ui.toast(result.error, "warning");
            })
            .finally(() => setBusy(false));
        }}
      >
        Export reports
      </Button>
    </div>
  );
}
