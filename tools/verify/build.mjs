// Verification build: bundles the frontend with esbuild (no Vite needed) into an output dir.
// Usage: node tools/verify/build.mjs <outDir> [basePath]
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import path from "node:path";
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../frontend");
const out = path.resolve(process.argv[2] || "dist-verify");
const base = process.argv[3] || "/";
const NM = process.env.VERIFY_NODE_MODULES || "/opt/npm-tools/node_modules";
const esbuild = createRequire(NM + "/")("esbuild");
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const useReal = fs.existsSync(path.join(root, "node_modules/react-router-dom"));
const res = await esbuild.build({
  entryPoints: [path.join(root, "src/main.jsx")], bundle: true, splitting: true, format: "esm", outdir: path.join(out, "assets"),
  minify: !process.env.NOMIN, jsx: "automatic", loader: { ".jsx": "jsx", ".js": "jsx" }, nodePaths: [NM], metafile: true, logLevel: "warning",
  alias: useReal ? {} : { "react-router-dom": path.join(here, "router-shim.jsx") },
  define: { "process.env.NODE_ENV": '"production"', "import.meta.env.BASE_URL": JSON.stringify(base), "import.meta.env.VITE_API_URL": JSON.stringify(process.env.VITE_API_URL ?? ""), "import.meta.env.VITE_DEMO": JSON.stringify(process.env.VITE_DEMO ?? "true"), "import.meta.env.DEV": "false", "import.meta.env.PROD": "true", "import.meta.env.MODE": '"production"', "import.meta.env": "{}" },
});
let html = fs.readFileSync(path.join(root, "index.html"), "utf8").replace(/%BASE_URL%/g, base)
  .replace('<script type="module" src="/src/main.jsx"></script>', `<link rel="stylesheet" href="${base}assets/main.css"><script type="module" src="${base}assets/main.js"></script>`);
fs.writeFileSync(path.join(out, "index.html"), html);
fs.cpSync(path.join(root, "public"), out, { recursive: true });
const sizes = Object.entries(res.metafile.outputs).map(([f, o]) => `${path.basename(f)} ${(o.bytes / 1024).toFixed(1)}KB`);
console.log("built:", sizes.join(", "), useReal ? "(real react-router-dom)" : "(router shim)");
