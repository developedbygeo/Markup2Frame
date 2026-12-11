# Agent guide for this workspace

This folder is a Markup2Frame workspace. `index.html` is rendered by the app and turned into editable Figma layers.

- Edit `index.html` in place. The preview reloads when the file changes.
- Keep everything the page needs inside this folder and reference it with relative paths.
- Prefer plain HTML and CSS. Flexbox becomes Figma auto layout; other layouts keep absolute positions.
- Do not rely on animations, hover states or scripts that change the page after it loads.
- Leave the `.m2f/` folder alone. The app owns it.
