import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  server: {
    // A port of its own, kept even when taken: on Vite's shared default, this
    // app and other projects would swap addresses and share browser storage.
    port: 5170,
    strictPort: true,
    // The app imports shared code from desktop/ and src/, sample reports from
    // samples/, and packages that Deno links into the root node_modules/.
    // Nothing wider: the repo root holds .data/, the owner's real reports.
    fs: {
      allow: [".", "../desktop", "../src", "../samples", "../node_modules"],
    },
  },
  build: {
    // The desktop app serves this folder; nothing is fetched from a CDN.
    outDir: "dist",
    emptyOutDir: true,
    // Each chart library is its own chunk, loaded only when it's chosen; the
    // largest (Plotly, ~1.4 MB) sets the limit. The main bundle stays small.
    chunkSizeWarningLimit: 1500,
  },
});
