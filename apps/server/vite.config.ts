import { defineConfig } from "vite-plus";

export default defineConfig({
  pack: {
    entry: ["src/main.ts"],
    platform: "node",
    format: ["esm"],
    deps: {
      // the domain package is bundled; runtime libraries stay external
      alwaysBundle: [/^@aplomb\//],
    },
  },
  test: {
    include: ["tests/**/*.test.ts"],
    testTimeout: 30_000,
  },
});
