import { defineConfig } from "vite-plus";

const generated = [
  ".agents/**",
  ".claude/**",
  "docs/**",
  "**/dist/**",
  "**/build/**",
  "**/.svelte-kit/**",
  "**/src-tauri/target/**",
  "**/src-tauri/gen/**",
  "pnpm-lock.yaml",
  "skills-lock.json",
];

export default defineConfig({
  staged: {
    "*": "vp check --fix",
  },
  fmt: {
    ignorePatterns: generated,
  },
  lint: {
    ignorePatterns: generated,
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: { "vite-plus/prefer-vite-plus-imports": "error" },
    options: { typeAware: true, typeCheck: true },
  },
  run: {
    cache: true,
  },
});
