import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" so the app works when served from a sub-path (AI Studio, GitHub Pages, etc.)
export default defineConfig({
  plugins: [react()],
  base: "./",
  server: { host: true },
});
