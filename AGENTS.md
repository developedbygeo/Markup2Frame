# Agent guide for Markup2Frame

Markup2Frame turns HTML into editable Figma layers. Read `docs/ARCHITECTURE.md` before structural changes and `docs/SCHEMA.md` before touching the Design Tree.

## Layout

- `apps/desktop/` Tauri 2 app. `src/` is React 19 + TS (Vite, port 1420) with Tailwind v4, shadcn/ui (`pnpm dlx shadcn@latest add <component>` from `apps/desktop`), zod and react-hook-form; `@/` maps to `src/`. `src-tauri/` is the Rust core.
- `packages/schema/` Design Tree types. The single contract; change it deliberately.
- `packages/extractor/` runs inside a rendered page; bundled to `dist/extractor.iife.js`. Must not use Node APIs.
- `packages/figma-plugin/` Figma dev plugin. `src/code.ts` is the main thread (no DOM, no network); `src/ui.html` is the iframe (can fetch).
- `packages/mcp-server/` placeholder for phase 3.
- `templates/workspace/` copied into new user workspaces. `fixtures/` test pages.

## Commands

- Install: `pnpm install`
- Check everything: `pnpm lint && pnpm typecheck`
- Rust: `cargo test --manifest-path apps/desktop/src-tauri/Cargo.toml`, `cargo fmt`, `cargo clippy -- -D warnings`
- Run the app: `pnpm --filter @markup2frame/desktop tauri dev`
- Build plugin: `pnpm --filter @markup2frame/figma-plugin build`

## Rules

- TypeScript strict; no `any` in schema or extractor. Use `import type` for types.
- Each new CSS → Figma mapping: a pure function, a unit test, and a fixture in `fixtures/<name>/`.
- Schema: patch = docs, minor = new optional fields, major = renamed/removed fields.
- No network calls by default, no telemetry. The bridge binds to 127.0.0.1 only.
- Secrets go in the OS keychain, never in files (docs/CREDENTIALS.md).
- Conventional Commits.
- Do not commit fonts or assets we cannot redistribute.
