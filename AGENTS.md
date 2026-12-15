# Agent guide for Markup2Frame

Markup2Frame turns HTML into editable Figma layers. Read `docs/ARCHITECTURE.md` before structural changes and `docs/SCHEMA.md` before touching the Design Tree.

## Layout

- `apps/desktop/` Tauri 2 app. `src/` is React 19 + TS (Vite, port 1420) with Tailwind v4, shadcn/ui (`pnpm dlx shadcn@latest add <component>` from `apps/desktop`), zod and react-hook-form; `@/` maps to `src/`. `src-tauri/` is the Rust core.
- `packages/schema/` Design Tree types. The single contract; change it deliberately.
- `packages/extractor/` runs inside a rendered page; bundled to `dist/extractor.iife.js`. Must not use Node APIs.
- `packages/inspect-overlay/` runs inside the live preview; bundled to `dist/overlay.iife.js` and added to the page only when the preview requests it. It receives messages from the app and never sends any.
- `packages/figma-plugin/` Figma dev plugin. `src/code.ts` is the main thread (no DOM, no network); `src/ui/` is the iframe (can fetch).
- `packages/mcp-server/` placeholder for phase 3.
- `templates/workspace/` copied into new user workspaces. `fixtures/` test pages.

## Where code goes

Extractor (`packages/extractor/src`), CSS → Design Tree:

- `styles/` one computed CSS value → one Design Tree value (colour, radius, border, shadow, gradient, background). Pure functions, no DOM.
- `text/` fonts, typography, runs, line counting.
- `layout/` flex, grid and stacked blocks → auto layout, sizing (hug, fill, fixed), paint order.
- `dom/` walks the page and calls the folders above. The only place that touches `Element` and `getComputedStyle`.
- `simplify/` tree clean-up after the walk.

Figma plugin (`packages/figma-plugin/src`), Design Tree → Figma:

- `build/` turns nodes into plain layer specs. Pure, tested against the fake in `testing/`. `build/components/` finds repeated frames and their instance overrides; `build/variables/` matches values to variables.
- `fonts/` matches requested fonts to installed ones.
- `figma/` the only folder that calls the `figma` global.
- `ui/` the React iframe and the bridge client.

Desktop frontend (`apps/desktop/src`): `features/<name>/` per feature, `api/` for every call into Rust, shadcn components in `components/ui/` (generated, not linted).

Rust core (`apps/desktop/src-tauri/src`): one folder per concern (`workspace`, `preview`, `render`, `assets`, `bridge`, `pty`, `secrets`, `local_models`), errors in `error/`.

Types live in a `types/` folder in each package. Types shared across packages come from `@markup2frame/schema/types`.

## Commands

- Install: `pnpm install`
- Check everything: `pnpm lint && pnpm typecheck && pnpm format:check && pnpm test`
- Browser tests need `pnpm exec playwright install chromium webkit` once.
- Rust: `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, `cargo test`, each with `--manifest-path apps/desktop/src-tauri/Cargo.toml`. Run `pnpm build` first: the Rust core embeds the extractor bundle, the inspect overlay, the JSON schema and the frontend.
- Run the app: `pnpm dev`
- Build plugin: `pnpm --filter @markup2frame/figma-plugin build`

## Rules

- TypeScript strict; no `any` in schema or extractor. Use `import type` for types.
- Each new CSS → Figma mapping: a pure function, a unit test next to it (`<name>.test.ts`), and a fixture in `fixtures/<name>/` (`index.html` plus the `tree.json` snapshot written by `extract.snapshot.test.ts`). Review the snapshot diff before keeping it.
- What cannot be converted is reported as a warning from `packages/schema/src/warnings.ts`, never dropped silently.
- Small modules with one concern, full descriptive names, no comments unless the code cannot say it.
- Schema: patch = docs, minor = new optional fields, major = renamed/removed fields.
- A new Tauri command needs three entries: the handler in `src/lib.rs`, `APP_COMMANDS` in `build.rs`, and `allow-<command>` in `capabilities/default.json`.
- No network calls by default, no telemetry. The bridge binds to 127.0.0.1 only.
- Secrets go in the OS keychain, never in files (docs/CREDENTIALS.md).
- Conventional Commits.
- Do not commit fonts or assets we cannot redistribute.
