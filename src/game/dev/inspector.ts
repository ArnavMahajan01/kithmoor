import type { Scene } from "@babylonjs/core/scene";

// Dev only (the `babylonjs` skill): F8 shows or hides the Babylon Inspector, to check what a state left behind and
// what a frame costs. Imported with `import()` behind `import.meta.env.DEV`, so the Inspector never reaches the
// production bundle.

export const INSPECTOR_KEY = "F8";

/** Binds the key; returns a function that unbinds it and hides the Inspector. */
export function bindInspectorKey(scene: Scene): () => void {
  let hide: (() => void) | null = null;

  async function toggle(): Promise<void> {
    if (hide) {
      hide();
      hide = null;
      return;
    }
    const { ShowInspector } = await import("@babylonjs/inspector");
    const token = ShowInspector(scene);
    hide = () => void token.dispose();
  }

  const onKey = (event: KeyboardEvent): void => {
    if (event.key === INSPECTOR_KEY) void toggle();
  };
  window.addEventListener("keydown", onKey);
  return () => {
    window.removeEventListener("keydown", onKey);
    hide?.();
    hide = null;
  };
}
