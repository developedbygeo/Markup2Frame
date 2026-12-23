# Markup2Frame

Turn an HTML page into editable Figma layers, on your own machine.

Markup2Frame is a desktop app with a Figma plugin. The app renders your HTML, reads the result from the browser engine (boxes, text, colours, flex layout) and hands it to the plugin, which builds real frames, auto layout and text layers. Nothing leaves your computer: the app and the plugin talk over `localhost`.

> Status: early. Windows is the only tested platform.

## What you need

- Node 22 or newer and [pnpm](https://pnpm.io) 10
- Rust (stable) and the [Tauri 2 prerequisites](https://tauri.app/start/prerequisites/)
- The Figma desktop app

## Quick start

### 1. Install and run the app

```sh
pnpm install
pnpm dev
```

The first run compiles the Rust core, which takes a few minutes.

### 2. Build and import the plugin

```sh
pnpm --filter @markup2frame/figma-plugin build
```

In Figma: **Plugins → Development → Import plugin from manifest…** and choose `packages/figma-plugin/manifest.json`.

An installed app carries the plugin with it, so there is nothing to build: open **Settings**, press **Open plugin folder** under **Figma plugin files**, and import `manifest.json` from the folder that opens (`Markup2Frame/Figma plugin` in your home folder). Press the button again after updating the app.

### 3. Connect the plugin to the app

1. In the app, open **Settings** and copy the plugin token.
2. In Figma, run the Markup2Frame plugin and paste the token on the **Connect** tab. The port is 48123 unless Settings shows another one.

The token is stored in your OS keychain by the app and in Figma's plugin storage by the plugin.

### 4. Convert a page

1. In the app, create a workspace and paste your HTML, or open a folder that has an `index.html`.
2. Check the live preview, then click **Send to Figma**.
3. In the plugin, click **Pull latest**. Tick **auto-pull** to have every later send built without clicking.

The plugin has to be open to receive a design. It can also build from Design Tree JSON pasted on its **Paste JSON** tab, without the app running.

## Working on the page with an agent

The terminal drawer (`` Ctrl+` ``) opens a shell in the workspace folder, with presets for Claude Code and Codex, including local models served by LM Studio. The preview reloads when a file in the workspace changes, whoever changed it.

Each **Send to Figma** first saves a copy of the workspace files in `.m2f/snapshots/` (the last 20 are kept; nothing is saved when no file changed). **Snapshots** in the toolbar lists them, and **Restore** puts the files back as they were, removing files added since. The current files are saved before a restore, so it can be undone. `.m2f`, `.git` and `node_modules` are neither saved nor touched. If the workspace is a git repository, add `.m2f/` to its `.gitignore`.

### Naming layers with a local model

Off by default. Turn on **Name layers with the local model** in the settings and choose a default local model; LM Studio's server has to be running (`lms server start`). After a send, **Name layers** asks the model for a readable name for each frame (`div.css-1x2y` becomes `Pricing card`), 20 frames per request, from the frame's current name and a few words of its text. You review the list and untick what you do not want; the accepted names are sent to Figma again. The address must be on this computer, so nothing leaves it. A new Send starts from the page and brings back the original names.

This is slow on small machines: a reasoning model can need minutes per request. Names appear as they arrive and **Stop and review** keeps the ones you have. If the model can run without reasoning, turn reasoning off for it in LM Studio.

## What converts today

| Works                                                   | Not yet                                  |
| ------------------------------------------------------- | ---------------------------------------- |
| Text with mixed styles, links, line breaks, truncation  | Repeating gradients                      |
| Flexbox → auto layout (checked against the browser)     | Grids with overlapping or absolute items |
| CSS grid → Figma grid (fixed and `fr` tracks, spans)    | Auto layout for floats and inline blocks |
| Fills, linear/radial/conic gradients, borders, shadows  | Scale, skew and 3D transforms            |
| Images from the workspace and `data:` URLs, inline SVG  | Remote images (never downloaded), AVIF   |
| `::before` / `::after`, `z-index`, absolute positioning | Checkboxes, radios, sliders, date fields |
| Blur, backdrop blur, rotation, text in form controls    | Filters other than blur                  |

Anything skipped is listed as a warning in the app and in the plugin.

Sending the same page again replaces its previous import in the same place (switch this off in the plugin to keep both). A new design goes to the middle of the view or to the right of the selection. If a layer cannot be built, the plugin names it and keeps what it built so far in a frame called "⚠ partial import".

Two experimental options in the plugin are off by default:

- **Components:** parts of the page that look the same three times or more (apart from their text and images) become one component with instances.
- **Variables:** colours and lengths declared as custom properties on `:root` become Figma variables in a "Markup2Frame" collection, and matching fills, paddings, gaps and corner radii are bound to them.

## Repository layout

| Path                    | What it is                                                       |
| ----------------------- | ---------------------------------------------------------------- |
| `apps/desktop`          | The Tauri app: React frontend in `src`, Rust core in `src-tauri` |
| `packages/schema`       | The Design Tree: the one format the app and the plugin share     |
| `packages/extractor`    | Runs inside the rendered page and produces a Design Tree         |
| `packages/figma-plugin` | Builds Figma layers from a Design Tree                           |
| `fixtures`              | Test pages with their expected Design Trees                      |
| `templates/workspace`   | Files copied into each new workspace                             |

## Development

```sh
pnpm lint && pnpm typecheck && pnpm format:check
pnpm exec playwright install chromium webkit   # once, for the browser tests
pnpm test
cargo test --manifest-path apps/desktop/src-tauri/Cargo.toml
```

The Rust core embeds files built from the TypeScript packages. `pnpm dev` builds them for you; before running `cargo` on its own, run `pnpm build` once.

Conventions for contributors and coding agents are in [AGENTS.md](AGENTS.md).

## Moving a workspace to another computer

Click the workspace name in the toolbar to open the workspace picker.

- **Export this workspace…** saves the open workspace as one `.zip` file: the page, its files and its snapshots. `.git`, `node_modules` and `.mcp.json` are left out.
- **Import workspace…** unpacks such a file into your workspaces folder and opens it. The workspace is named after the file; if that name is taken it gets a number ("Landing 2") and nothing is overwritten.

Settings, the plugin token and installed fonts belong to each computer and do not travel. On the new computer, press **Add to this workspace** in settings again if you use the MCP server.

## MCP server

`packages/mcp-server` lets an agent convert, inspect, screenshot and send the workspace that is open in the app, or a page of its own. It talks to the running app over the local bridge, on stdio only. It ships inside the app and is run by Node.js 20 or newer; it is not published to npm.

| Tool                  | What it does                                                                       |
| --------------------- | ---------------------------------------------------------------------------------- |
| `list_workspaces`     | The open workspace and its id.                                                     |
| `html_to_design_tree` | Converts a workspace's page, or creates a workspace from raw HTML and converts it. |
| `inspect_design_tree` | A compact outline of the layers and the warnings, for the whole tree or one layer. |
| `preview_screenshot`  | A PNG of the page at one width, rendered by Chrome or Edge (up to 6000 px tall).   |
| `send_to_figma`       | Publishes a tree and waits up to 30 s for the plugin to report what it built.      |

To set it up, open the app's settings and look under **MCP server for agents**:

- **Add to this workspace** writes `.mcp.json` into the workspace folder (keeping any servers already listed there), so Claude Code started in the terminal drawer finds the tools and asks to use them.
- The same panel shows ready-to-copy configuration for Claude Code, Claude Desktop and Codex, with the right paths for this computer.

An installed app starts the server with `node <app resources>/mcp/markup2frame-mcp.mjs`, a single file built by `pnpm --filter @markup2frame/mcp-server build`. A build run from this repository starts `node packages/mcp-server/src/index.ts` instead, which needs Node.js 22.18 or newer.

- The bridge token is never written to a file. The server asks the app for it (`markup2frame --print-bridge-token` reads it from the OS keychain), or takes it from `M2F_BRIDGE_TOKEN` when the environment already has it.
- The app must be running; otherwise the tools answer "Start Markup2Frame first".
- A workspace created from raw HTML goes into the `Markup2Frame` folder in your home folder and becomes the open workspace in the app.
- Screenshots use the Chromium that Playwright downloaded when there is one, otherwise the installed Google Chrome or Microsoft Edge.
- Pages that link their files with a leading slash (`/styles.css`) do not load those files in the screenshot; relative links do.

## Measuring fidelity

`pnpm fidelity` screenshots a page in Chromium, compares it with the Figma frame built from it, and prints the share of pixels that differ.

```sh
pnpm fidelity card --figma-png exported-frame.png
FIGMA_TOKEN=... pnpm fidelity path/to/workspace --width 390 --figma "https://www.figma.com/design/<key>/<name>?node-id=1-2"
```

- The page is a folder name in `fixtures/`, an HTML file, or a folder with an `index.html`.
- `--figma-png` takes the frame exported from Figma as PNG at 1x and makes no network call.
- `--figma` takes "Copy link to selection" of the frame and asks the Figma REST API to render it. It needs a personal access token with file read access in `FIGMA_TOKEN`; the token is sent only to `api.figma.com`.
- `page.png`, `figma.png` and `difference.png` are written to `.m2f/fidelity/<name>-<width>/`, or to `--out`.
- When the two images have different sizes, the area only one of them has counts as different.

## License

Licensed under either of [Apache License, Version 2.0](LICENSE-APACHE) or [MIT license](LICENSE-MIT), at your option.

`pnpm check:licenses` checks that every JavaScript and Rust dependency has a license that is compatible with that. It needs [cargo-deny](https://github.com/EmbarkStudios/cargo-deny) (`cargo install cargo-deny`). The allowed licenses are listed in `scripts/check-licenses.mjs` and `apps/desktop/src-tauri/deny.toml`.
