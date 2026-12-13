import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { build } from "esbuild";

const packageRoot = path.resolve(import.meta.dirname, "..");
const outputFolder = path.join(packageRoot, "dist");
const sharedOptions = { bundle: true, target: "es2017", logLevel: "warning" };

mkdirSync(outputFolder, { recursive: true });

await build({
  ...sharedOptions,
  entryPoints: [path.join(packageRoot, "src/code.ts")],
  outfile: path.join(outputFolder, "code.js"),
});

const uiBundle = await build({
  ...sharedOptions,
  entryPoints: [path.join(packageRoot, "src/ui/main.tsx")],
  jsx: "automatic",
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
  write: false,
});

const uiScript = uiBundle.outputFiles[0].text.replaceAll("</script", "<\\/script");
const uiStyles = readFileSync(path.join(packageRoot, "src/ui/ui.css"), "utf8");
const uiPage = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>${uiStyles}</style>
  </head>
  <body>
    <div id="root"></div>
    <script>${uiScript}</script>
  </body>
</html>
`;

writeFileSync(path.join(outputFolder, "ui.html"), uiPage);
console.log("Built dist/code.js and dist/ui.html");
