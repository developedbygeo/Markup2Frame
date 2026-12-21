# Agent guide for this workspace

This folder is a Markup2Frame workspace. `index.html` is rendered by the app and turned into editable Figma layers.

- Edit `index.html` in place. The preview reloads when the file changes.
- Keep everything the page needs inside this folder and reference it with relative paths.
- Prefer plain HTML and CSS. Flexbox becomes Figma auto layout; other layouts keep absolute positions.
- Do not rely on animations, hover states or scripts that change the page after it loads.
- Leave the `.m2f/` folder alone. The app owns it.

## Markup2Frame tools

If the `markup2frame` MCP tools are available, use them to check your work instead of guessing:

1. `list_workspaces` gives the id of this workspace.
2. Edit `index.html`, then `preview_screenshot` to see the page.
3. `html_to_design_tree` converts it and lists warnings: CSS that could not be turned into Figma layers.
4. `inspect_design_tree` shows the layers. Fix the HTML that caused a warning and convert again.
5. `send_to_figma` builds the layers in Figma. Only send when asked to, or when the conversion is clean.

The tools need the Markup2Frame app to be running with this workspace open. To try a separate page without touching this one, give `html` and a `name` to `html_to_design_tree`; it creates a new workspace and opens it in the app.
