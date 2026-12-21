import { cpSync, existsSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const BROWSER_DRIVER = "playwright-core";
const packageFolder = join(dirname(fileURLToPath(import.meta.url)), "..");
const outputFolder = join(packageFolder, "dist");

const requireFromBundle = [
  'import { createRequire as createRequireForBundle } from "node:module";',
  "const require = createRequireForBundle(import.meta.url);",
].join("\n");

await build({
  entryPoints: [join(packageFolder, "src/index.ts")],
  outfile: join(outputFolder, "markup2frame-mcp.mjs"),
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node20",
  external: [BROWSER_DRIVER],
  banner: { js: requireFromBundle },
  legalComments: "none",
});

const installedDriver = dirname(
  realpathSync(createRequire(import.meta.url).resolve(`${BROWSER_DRIVER}/package.json`)),
);
const shippedDriver = join(outputFolder, "node_modules", BROWSER_DRIVER);

if (versionOf(installedDriver) !== versionOf(shippedDriver)) {
  rmSync(shippedDriver, { recursive: true, force: true });
  cpSync(installedDriver, shippedDriver, { recursive: true, dereference: true });
}

function versionOf(packageFolderPath) {
  const manifest = join(packageFolderPath, "package.json");
  return existsSync(manifest) ? JSON.parse(readFileSync(manifest, "utf8")).version : null;
}
