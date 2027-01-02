# AGENTS.md

This repository is the static homepage for cheeselord.dev. It has no build step.

## Layout of the repository

- `index.html` is the only page.
- `styles/vendor/` holds `@cheeselord/design`. `scripts/sync-design.sh` vendors it at a pinned version. Do not edit files in `styles/vendor/`.
- `styles/site.css` holds only the styles that are unique to this page. It also holds the scene's one camera.
- `assets/wheel.js` draws the fire, the burning cheese and the carved runes, and turns the wheel on hover. `assets/vault.js` paints the chamber walls once for each page size. Both read the camera from `styles/site.css`.
- `assets/wheel-*.webp` and `assets/rune-*.webp` are the ring, the cheese and the runes as rendered artwork. `assets/pyre-flames.webp` is the flame film and `assets/pyre-room.webp` is the floor stone. `assets/pyre.html` is an earlier standalone preview. The homepage does not link to it.
- `assets/shots/<name>.png` holds the project tile images. `assets/shots/src/<name>.html` holds the SVG source of each image. The homepage no longer shows these images.
- `designs/` holds a copy of the frames and components on the site's Doop canvas, and `.doop/config.json` links the repository to that canvas. The site does not use these files. See the Doop section below.
- `DESIGN.md` holds the site canvas tokens and style guide. It is generated: `node scripts/build-design.mjs` makes it again from the canvas.
- `scripts/doop-inspect.mjs` runs `doop inspect` on every canvas frame. `scripts/doop-inspect-allow.json` lists the deliberate layout problems it allows, each with a reason.
- `.hallouminate/wiki/` is the project wiki: design decisions, the Doop canvas, and gotchas.

## Checks

- Skip local checks for prose-only changes. Always run mandatory hooks.
- Run only tests that exercise the changed code. For a bug fix, show the focused test failing before the fix and passing afterward.
- Leave the full suite and repository-wide checks to CI. Do not run them locally unless explicitly requested. These checks include:
  - Design drift (`design-sync.yml`): run `bash scripts/sync-design.sh`, then `git status --short`. The sync must introduce no changes.
  - Canvas inspection (`doop-inspect.yml`): run `node scripts/doop-inspect.mjs`. It must report no open problems. CI uses the `DOOP_API_KEY` secret and also runs weekly because the canvas changes outside Git.
- For layout changes, preview the page with `python3 -m http.server 8421 --bind 127.0.0.1`, then open `http://127.0.0.1:8421/`. Check for sideways scrolling at 1440, 1024, 768, and 390 px. The page must not scroll sideways at any width.
- Check layout changes in Safari or WebKit too. Chrome hid a bug that moved the headline to the left edge in Safari.

## Page layout rules

- The page is one scene: a burning cheese in the center of a stone ring, with one rune on the ring for each project.
- `--tilt`, `--lens`, `--reach` and `--seat` in `styles/site.css` are the camera. Change the scene through them. Do not move or skew a rune, a label or the ring by hand.
- The foot of the cheese sits at the middle of the visible ring, not at the ring's projected center.
- The front rune is the most important project. Type and runes get smaller toward the back.
- Labels stay upright and inside the page at every width and during a turn.
- Wide (over 56rem): the headline sits in the header bar and the motto sits in the footer bar.
- Narrow (56rem or less): the camera is steeper, the ring is wider, and thin stems connect the two side labels to their runes. At 40rem or less, all five labels have stems, and the headline and the motto move into the scene.
- Keep the fallbacks: a rendered loop without WebGL, and a still cheese for reduced motion, data saving and no JavaScript.

## Project tile images

The homepage does not show these images now. These rules apply to the Tile component and the home frames on the Doop canvas, and to any page that uses the tiles again. A tile crops each image to a 4:3 slot with `object-fit: cover`. A 1 px border sits on the slot edge.

### Sizes

| Tile | Projects | Slot on screen (CSS px) | Image to make |
|---|---|---|---|
| Large | easy-cheese, hallouminate, skillz-that-grillz | 168x126 at 480px wide and more; up to 432x324 on phones | 1440x1080 PNG |
| Small | milknado, dotfiles | 80x60 at all widths | 320x240 PNG |

- Keep the important content in the center 90% of the image.
- For a placeholder image, use a flat `#131612` fill at the same size.
- Name each file `assets/shots/<project>.png`. The project name is the tile's `.name` text.
- To render an image, run `node scripts/render-shot.mjs assets/shots/src/<name>.html assets/shots/<name>.png <width> <height>`. Use `1440 1080` for a large tile and `320 240` for a small tile. The script uses the local Google Chrome in headless mode; set `CHROME` to the binary path when Chrome is not at the macOS default path. The output is byte-identical for the same source.
- Each image follows one visual pattern: a `›` prompt at the top, a grey diagram, and one gold focal element with an orange glow behind it.
- A small tile image drops the prompt, because its text limits leave no room for a command. Crop the diagram with the SVG `viewBox`.

### Text in the image

The smallest slot sets the limits. Text must be 11 CSS px tall or more at that size.

| Tile | Characters per line | Lines | Minimum text height |
|---|---|---|---|
| Large | 18 or fewer | 2 or fewer | 9% of the image height (98 px in 1080) |
| Small | 6 or fewer; use none if possible | 1 | 18% of the image height (44 px in 240) |

### Text on the tile

| Text | Limit |
|---|---|
| Large tile headline (`.line`) | 42 characters |
| Small tile line (`.line`) | 44 characters |

### Colors

| Token | Hex | Use in images |
|---|---|---|
| `--cellar` | `#0d100e` | Deepest shadows only |
| `--panel` | `#131612` | Image background |
| `--bone` | `#d7e6db` | Brightest value. Do not use pure white |
| `--dim` | `#7a877e` | Secondary lines and interface chrome |
| `--gold` | `#f1c035` | The only accent. Use it on one focal element per image |
| `--flame` | `#db7300` | Glow and warmth only. Do not use it as a flat fill |

- Use no hue other than gold and flame. All neutrals use the green-grey of bone, dim, and panel.
- Keep the average lightness under about 30%. The images must not compete with the burning cheese.
- Keep gold away from the image edge. The slot border becomes gold on hover.
- Use flat terminal or interface crops. Do not use photos or busy gradients, because they become noise at 80x60.
- The hex values come from the rendered oklch tokens. If `styles/site.css` or the vendored flavor changes a token, measure it again.

<!-- doop:start -->
## Doop

Designs for this project live on a Doop canvas (`.doop/config.json`). Work on them with the
`doop` CLI: run `doop guide` once and follow it, then `doop pull`, edit the HTML files,
`doop push`, and check with `doop screenshot <file>`. `doop wait` blocks until a person leaves
feedback. `doop help` lists every command.
<!-- doop:end -->

`doop init` owns the block above. In this repository:

- Run the CLI pinned: `npx -y @doop-design/cli@0.15.0 <command>`.
- A non-interactive shell cannot use the browser sign-in. Make an agent key at doop.design (Settings → Agent keys), then run `doop login --key <key>`. Never commit the key.
- After a canvas change to tokens or style guides, make `DESIGN.md` again with `node scripts/build-design.mjs`.
- Read `.hallouminate/wiki/design/doop-design-rules.md` before you edit the canvas.
- The site canvas holds only what is native to cheeselord.dev: SiteHeader, Tile, SiteFooter, the home frames and the `cheeselord-dev-page` guide. The Cheese Lord design system (tokens, themes, system components, the `cheese-lord` guide and the showcase frames) lives on the "cheeselord-design" canvas, https://doop.design/c/TSbicD5Eao. Copy a system component here with `import_component` and update it with `sync_component`; do not redraw it.
- Doop workspace libraries (`publish_library`) need the Team plan. These canvases are personal, so they share components by import instead.
