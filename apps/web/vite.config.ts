import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite-plus";

export default defineConfig({
  plugins: [
    tailwindcss(),
    sveltekit({
      adapter: adapter({ fallback: "index.html" }),
      serviceWorker: { register: false },
    }),
  ],
  server: {
    proxy: { "/api": process.env["APLOMB_API"] ?? "http://localhost:8787" },
  },
  test: {
    include: ["src/**/*.test.ts"],
  },
});
