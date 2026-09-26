import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Path aliases live in tsconfig.json; Vite and Vitest both read them from there.
    tsconfigPaths: true,
  },
  worker: {
    format: "es",
  },
  test: {
    environment: "node",
  },
});
