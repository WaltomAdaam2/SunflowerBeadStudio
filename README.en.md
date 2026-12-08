# Sunflower Bead Studio

Open a **classic MARD 221-color** bead pattern SVG on your phone, tablet or computer. Follow one color at a time or edit the pattern. Patterns stay in this browser. Export an SVG to back up your work or move it to another device.

[Open the studio](https://waltomadaam2.github.io/SunflowerBeadStudio/) · [简体中文](README.md)

## Reading and editing

- **Read** — Drop in a structured SVG and select a color to highlight matching beads. Pan, zoom or enter full screen. Import several files together to choose one from the library.
- **Edit** — Paint one cell, replace a color, move the pattern, center it or flip it horizontally. Save the changes or keep a separate copy.
- **Resize** — Choose Top, Bottom, Left or Right. Add or remove a single row or column, or work in groups of five. At a partial edge, a group action fills or removes just that partial group. Only empty edges can be removed. Presets include 52 × 52 and 104 × 104.
- **Undo** — Press Ctrl+Z to undo or Ctrl+Y to redo, or use the buttons at the top left.

## Preparing a pattern

Give an AI agent your image and the instructions. It can reconstruct a gridded pattern or design a new one from a photo at a size you specify. Open the resulting SVG in the studio. [Markdown guide](public/ai-pattern-instructions.md) · [JSON guide](public/ai-pattern-instructions.json) · [Sample SVG](public/example-5x5.svg)

## Local development

With Node.js 24, run `npm ci` and `npm run dev`. Use `npm test` to check the editing logic and `npm run build` to build the static site. Pushes to main run the checks and deploy to GitHub Pages.

## License and credits

Site code © 2026 WaltomAdaam2 and contributors, licensed under [GPL-3.0-only](LICENSE). Pattern rights belong to their respective owners. Palette values come from [beadcolors (MIT)](public/beadcolors-LICENSE.txt). Phosphor icons are distributed through [Iconify](https://github.com/iconify/icon-sets) under the [MIT license](public/phosphor-LICENSE.txt). Motion design draws inspiration from Guanmo’s [UI Moments](https://github.com/guanmo-ai/ui-moments).
