import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages serves the site from /JusticeLaw/. Override with VITE_BASE=/ for a root domain.
export default defineConfig({
  base: process.env.VITE_BASE ?? "/JusticeLaw/",
  plugins: [react()],
  build: { sourcemap: false, chunkSizeWarningLimit: 600 },
});
