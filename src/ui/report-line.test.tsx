// @vitest-environment happy-dom
import { expect, it, vi } from "vitest";
import { eventId, npcId } from "@shared/ids";
import { localReports } from "@persistence/report-store";
import { mount } from "./test-utils";
import { ReportDialog, ReportLineButton, reportTarget } from "./report-line";
import { ui } from "./state";

it("opens a keyboard-blocking local report and captures the selected line without a sim command", async () => {
  const line = {
    generation: null,
    text: "The chapel is quiet.",
    npcId: npcId("npc:mara"),
    eventId: eventId("evt:1"),
    time: { day: 1, minute: 360 },
  };
  const captured = vi
    .spyOn(localReports, "capture")
    .mockResolvedValue({ ok: true, value: undefined });
  const mounted = await mount(
    <>
      <ReportLineButton line={line} />
      <ReportDialog />
    </>,
  );
  try {
    await mounted.act(() =>
      mounted.container
        .querySelector<HTMLButtonElement>('[aria-label="Report this line"]')!
        .click(),
    );
    expect(ui.modalDepth.peek()).toBe(1);
    expect(mounted.container.querySelector("blockquote")?.textContent).toBe(line.text);
    await mounted.act(() => {
      const field = mounted.container.querySelector<HTMLTextAreaElement>("textarea")!;
      field.value = "Lost the village voice";
      field.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await mounted.act(() =>
      Array.from(mounted.container.querySelectorAll("button"))
        .find((b) => b.textContent === "Save report")!
        .click(),
    );
    await vi.waitFor(() =>
      expect(captured).toHaveBeenCalledWith(
        expect.objectContaining({ line, category: "other", note: "Lost the village voice" }),
      ),
    );
    await mounted.act(async () => {
      await Promise.resolve();
    });
    expect(ui.modalDepth.peek()).toBe(0);
  } finally {
    captured.mockRestore();
    mounted.unmount();
    reportTarget.value = null;
    ui.reset();
  }
});
