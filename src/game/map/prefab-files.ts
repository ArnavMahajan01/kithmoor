// Vite bundles prefab definitions used to resolve linked groups in a shipped layout.
import { parsePrefab, type Prefab } from "./prefabs";
const files = import.meta.glob<unknown>("../../../assets/models/prefabs/*.json", {
  eager: true,
  import: "default",
});
export const PREFABS: ReadonlyMap<string, Prefab> = new Map(
  Object.values(files).map((raw) => {
    const p = parsePrefab(raw);
    if (!p.ok) throw new Error(`Invalid prefab: ${p.error.join("; ")}`);
    return [p.value.key, p.value];
  }),
);
