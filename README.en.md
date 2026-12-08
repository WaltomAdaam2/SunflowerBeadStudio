# Sunflower Bead Studio

[简体中文](README.md) · [Open the studio](https://waltomadaam2.github.io/SunflowerBeadStudio/)

Open structured bead patterns on a phone, iPad or desktop and highlight one code while you work. The reader supports the **classic MARD 221-color set**. Imported files stay in the current browser. Conversion from images is temporarily paused.

## Reading patterns

1. Select SVGs or drag them into the library. A single file opens immediately. A batch stays in the library, with the new patterns at the top in selection order. Choose one to start. Opening or importing a pattern moves it to the top, and the order survives a reload.
2. Row and column labels start at 1. Ordinary imported patterns round up to a multiple of five. A 51-column pattern has 55 columns, with extra empty cells at the right or bottom. Every bead code scales with its cell at every zoom level.
   Pale blue diagonal stripes identify H1 on the board, in the palette and in exported SVGs, so you can tell it apart from white H2 beads and empty cells.
3. Choose a code to highlight it. Other colors and labels default to **10%** visibility on new patterns. Adjust the slider from 0% to 100%, or tap the code again to clear the selection.
4. Click a cell to inspect its row, column and code. Click it again or click a blank area outside the board to clear it. Drag or scroll with two fingers to pan in any direction. Pinch, use Ctrl+wheel or use the zoom buttons to zoom. Fit shows the whole board. With the canvas focused, use arrows to inspect cells, plus/minus to zoom or Home to fit.
5. Hide the palette to expand the canvas. Full screen starts with the palette at the top. Dock it to any edge or hide it to leave only the Show palette button. Reopen it to select Exit, or press Escape.
6. Original sheet shows the imported page with its title, margins, coordinates, credits and legend. Switch between fitting the page and actual size. Previously saved patterns remain readable; re-import an older file to add its original sheet preview.

## Local storage

Opening or refreshing the site takes you to the library. Select the pattern beside **Last opened** to continue. IndexedDB stores each pattern, selection, visibility, sort and viewport. Language, theme, default sort and fullscreen palette position are browser preferences. Export SVGs for backup or transfer. Clearing the site data deletes the library; private browsing and quotas may limit saving.

Site code © 2026 WaltomAdaam2 and contributors, licensed under [GPL-3.0-only](LICENSE). Pattern rights belong to their respective owners. Palette data retains its [MIT license and attribution](public/beadcolors-LICENSE.txt).

The controls and the recolored `flower-duotone` site mark use Phosphor Icons 2.1.1 (`ph`), copyright Phosphor Icons, distributed under MIT through Iconify. The site serves the selected SVGs locally. [Pinned Iconify source](https://github.com/iconify/icon-sets/blob/91cddda5881a81d7bb535b0a6b24f72ce966d486/json/ph.json) · [Phosphor Icons](https://github.com/phosphor-icons/core) · [Full icon license](public/phosphor-LICENSE.txt)

New rows and columns briefly highlight. Reduced motion uses text feedback alone. The interaction draws inspiration from [Guanmo AI’s UI Moments](https://github.com/guanmo-ai/ui-moments) and is implemented locally.

## SVG and palette compatibility

Select **Edit pattern**. Choose a color from the 221-color palette under **Target code** to paint a cell or replace matching beads. Choose **Empty**, the first option, then **Apply to cell** to clear one cell or **Replace matching beads** to clear every bead of the selected color. Drag anywhere on the board with a mouse or one finger to pan, or pinch to zoom.

Move the pattern one cell at a time. In **Adjust rows and columns**, pick an edge. Add one row or column, or complete the outer group before adding groups of five. Remove trims the partial group first, or five cells on an aligned edge. Each dimension supports 5–500 cells. A strip must be empty to trim it, including unresolved cells. Each trim is one undo step. Use Undo (Ctrl+Z) and Redo (Ctrl+Y) at the top left to step through the latest 32 edits. Save updates the current pattern, Save a copy creates a separate entry, and Cancel discards the session.

Under **Board layout**, choose **52 × 52** or **104 × 104**. Their 50 × 50 and 100 × 100 centers use five-cell groups, with one or two playable cells around each edge. Completing one edge leaves the opposite edge available to complete independently. The pattern shifts only as far as needed to fit. Every bead and unresolved cell must fit before the resize takes effect. **Center pattern** balances the empty margins on the current board. An odd extra cell goes on the right or bottom. Each change takes one undo step.

**Flip horizontally** beside Fit saves the reflected grid and exports it in that orientation. Text remains upright. Standardized titles switch between 正面 and 镜像. Flip again to restore the previous arrangement. Original sheet shows the imported layout for comparison.

The library offers the Chinese AI instructions in [Markdown](public/ai-pattern-instructions.md) and [structured JSON](public/ai-pattern-instructions.json), alongside a [tested sample SVG](public/example-5x5.svg). Both guides cover reconstructing printed patterns and designing new patterns from photos at a specified size, with an offline palette, CSV format, Python exporter and import checks.

Structured SVGs use `data-row`, `data-col`, `data-mard` and a filled rectangle. The app extracts the data and draws its own board. Exports include version, dimensions, coordinate origin, empty margins, upright labels, five-cell divisions and observed quantities. Older diagrams can supply explicit board labels or regularly spaced grid lines. Ambiguous dimensions and index origins require confirmation. Path-only SVGs do not provide the cell information required by the reader.

H02 validates against H2 and retains its original spelling. Out-of-set codes retain their coordinates, original code and fill for review. Theme changes preserve the original bead colors. Limits are 500 cells per axis and 32 MiB per SVG.

The set contains A1–A26, B1–B32, C1–C29, D1–D26, E1–E24, F1–F25, G1–G21, H1–H23 and M1–M15. RGB values are display approximations. Use the printed codes on your beads. [Set membership](https://mardbeads.com/mard-beads-color-chart?colors=221) · [RGB data](https://github.com/maxcleme/beadcolors/blob/29229889/raw/mard.csv) · [MIT license](public/beadcolors-LICENSE.txt)

## Development and verification

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open the local address printed in the terminal. To build and verify production assets, run:

```sh
npm test
npm run build
node tests/check-dist.js
npx playwright install chromium
npm run test:browser
npm run preview
```

The browser suite serves the production build under a repository subpath. Synthetic fixtures cover legacy sheets, four palette positions, proportional labels, per-pattern restore, SVG round trips and responsive layouts. Use PW_CHANNEL or PW_ENGINE to choose a browser. Private examples are verified locally only.

## GitHub Pages

Select **GitHub Actions** in **Settings → Pages → Build and deployment → Source**. Push to `main` or run **Verify and deploy Pages** manually. The workflow runs unit tests, builds the site, inspects the publishing directory and runs Chromium end-to-end checks before deploying only `dist/`. Page, Worker and lazy-loaded assets use relative URLs.

Keep personal test images in the ignored `private/` folder. Each visitor sees only patterns imported in their own browser.
