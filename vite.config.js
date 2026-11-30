import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// base "./" so the built site works from any folder or GitHub Pages path
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  // built site goes to docs/ so GitHub Pages can serve it straight from the repo
  build: { outDir: "docs", emptyOutDir: true },
});
