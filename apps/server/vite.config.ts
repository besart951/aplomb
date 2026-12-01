import { defineConfig } from "vite-plus";

export default defineConfig({
  pack: {
    entry: ["src/main.ts"],
    platform: "node",
    format: ["esm"],
    deps: {
      // one self-contained file: the runtime image needs no node_modules
      alwaysBundle: [
        /^@aplomb\//,
        /^hono(\/|$)/,
        /^@hono\//,
        /^postgres$/,
        /^fractional-indexing$/,
      ],
    },
  },
  test: {
    include: ["tests/**/*.test.ts"],
    testTimeout: 30_000,
  },
});
