// npx vitest run --config docs/explorations/2026-12-23/soiree/tests/vitest.config.mts
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const racine = new URL("../../../../../", import.meta.url);
export default defineConfig({
  cacheDir: "/tmp/soiree-vitest",
  root: fileURLToPath(new URL(".", import.meta.url)),
  resolve: { alias: { "@": fileURLToPath(new URL("src", racine)), "server-only": fileURLToPath(new URL("node_modules/server-only/empty.js", racine)) } },
  test: { include: ["*.test.ts"], environment: "node" },
});
