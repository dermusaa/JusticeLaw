import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { demoResponse } from "./src/services/demoData.js";

// Preview mode provides clearly fictional public content without a database.
const preview = process.env.JUSTICELAW_PREVIEW === "1";

function previewApi() {
  return {name:"justicelaw-preview-api",configureServer(server){
    server.middlewares.use("/api",(req,res,next)=>{
      if (!preview) return next();
      const url = decodeURIComponent((req.url||"").split("?")[0]);
      const { status, body } = demoResponse(req.method, url);
      res.statusCode=status;res.setHeader("Content-Type","application/json; charset=utf-8");res.setHeader("Cache-Control","no-store");res.end(JSON.stringify(body));
    });
  }};
}

// VITE_BASE is set by the GitHub Pages workflow (e.g. "/JusticeLaw/"); defaults to "/".
export default defineConfig({
  base: process.env.VITE_BASE || "/",
  plugins:[react(),previewApi()],
  server:{port:5173,proxy:preview?{}:{"/api":"http://localhost:4000"}}
});
