# Sunflower Bead Studio

[简体中文](README.md) · [Open the studio](https://waltomadaam2.github.io/SunflowerBeadStudio/)

Read bead patterns on a phone, iPad or desktop, or convert an existing gridded PNG or JPEG into an interactive SVG. The studio supports the **classic MARD 221-color set**. Parsing, recognition, review and export run on the device. The browser downloads only the application resources.

## Using the viewer

1. Choose **Open SVG patterns** or drop one or more SVGs in the import area. A fresh browser opens an empty library in Simplified Chinese and light mode. Choose **English** in the header.
2. Select a code such as H2. Selecting a code reveals the visibility slider. Set **Other colors** to 15% while following the grid divisions and coordinates. **Show all** clears the selection. On a phone, **Hide** folds the palette to give more space to the canvas. Sort by quantity or natural code order in either direction.
3. Drag to pan. Use the wheel, pinch or zoom buttons to zoom. **Fit** restores the full board. Tap a cell for its one-based row and column. When the canvas has keyboard focus, arrow keys select cells, plus/minus zoom, and Home fits the board.
4. IndexedDB stores each pattern, selection, visibility, sort order and viewport. Returning to the site restores the last pattern. Language, theme and default sort are browser preferences. Export SVGs to back up or move patterns to another device. Clearing site data removes the library. Private browsing and storage quotas can interfere with saving.

## Converting images

- Choose a regularly gridded image. Check the detected grid, drag around the desired board, or open **Fine-tune bounds** to enter pixel bounds. Row and column counts are always available. Select one side of a mirrored pair. Optionally select a separate legend area for reference and enter quantities on separate lines, such as `H2: 266`.
- A local Worker reports row progress. It samples the dominant cell background, extracts printed shapes and compares them against code templates. Sampled color and a supplied legend rank uncertain text candidates. No external OCR model is needed.
- Compare synchronized source and result views. Jump between pending cells, inspect the enlarged original, edit a code or mark it empty. Confirming advances to the next pending cell. Press Enter in the code field to confirm. Batch changes show the affected count and support undo. Legend comparisons show original count, observed count and difference.
- White beads, empty cells and uncertain cells are distinct. Plain white unlabeled cells need confirmation. Blurred text, perspective, skew, watermarks, unusual fonts and JPEG artifacts can require manual calibration or review. Resolve every pending cell before exporting. Recognized cells are editable too.
- Preview mirroring, trimming or centering on a custom board. The preview reports margins and warns before cropping beads. Save to the viewer or download a standalone SVG. Unfinished image conversions stay in the current page session.

## SVG and palette compatibility

Structured SVGs use `data-row`, `data-col`, `data-mard` and a filled rectangle. The app extracts the data and draws its own board. Exports include version, dimensions, coordinate origin, empty margins, upright labels, five-cell divisions and observed quantities. Older diagrams can supply explicit board labels or regularly spaced grid lines. Ambiguous dimensions and index origins require confirmation. Rasterize a path-only diagram to a gridded PNG and use the converter.

H02 validates against H2 and retains its original spelling. Out-of-set codes retain their coordinates, original code and fill for review. Theme changes preserve the original bead colors. Limits are 500 cells per axis, 32 MiB per SVG and 36 megapixels per image. Automatic grid detection assumes regular axis-aligned cells.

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

The browser suite serves the production build at a repository subpath. Generated fixtures cover language and theme, legacy SVGs, per-pattern restore, actual canvas opacity, image recognition and correction, mirrored export and re-import, cancellation and invalid files. Responsive checks cover widths of 360, 390, 768, 1024 and 1440 pixels and a narrow landscape viewport. Set `PW_CHANNEL` for installed Chrome or Edge, or `PW_ENGINE` for Playwright Firefox or WebKit.

Browser validation ran on Windows in installed Chrome and Edge, plus Playwright Firefox and WebKit. Physical iPhones and iPads, the Safari system file picker and the four private source diagrams have not been tested.

## GitHub Pages

Select **GitHub Actions** in **Settings → Pages → Build and deployment → Source**. Push to `main` or run **Verify and deploy Pages** manually. The workflow runs unit tests, builds the site, inspects the publishing directory and runs Chromium end-to-end checks before deploying only `dist/`. Page, Worker and lazy-loaded assets use relative URLs.

Keep personal test images in the ignored `private/` folder. Each visitor sees only patterns imported in their own browser.
