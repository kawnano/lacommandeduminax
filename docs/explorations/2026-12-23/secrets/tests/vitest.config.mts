import { defineConfig } from "vitest/config";

// npx vitest run --config docs/explorations/2026-12-23/secrets/tests/vitest.config.mts
export default defineConfig({ test: { root: import.meta.dirname, include: ["*.test.ts"], environment: "node" } });
