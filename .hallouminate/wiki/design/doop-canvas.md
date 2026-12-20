---
status: draft
owner: paulnsorensen
last_verified: 2026-12-20
confidence: high
---
# Doop canvas

The design work for cheeselord.dev lives on a Doop canvas. This repository holds a file copy of every frame and component. The Doop CLI keeps the two in sync.

## Canvas location

The canvas is named "cheeselord.dev". Its id is r-1f-GdP24. Its URL is https://doop.design/c/r-1f-GdP24.

The canvas has three pages:

- "Page 1" holds the home frames. The desktop frame id is Zc13-F5CJY. The phone frame id is bDCPT1pYr2.
- "Components" (page id page-mxisoev0) holds the component main frames.
- "Design system" (page id 21yRs2hqbj) holds "Components · portal flavor" (frame z6GqtVL9mO) and "Flavors · all 7 themes" (frame Ch3k7H4IZR).

## Link file

`.doop/config.json` links this repository to the canvas. It holds this text:

```json
{"canvas":"r-1f-GdP24","name":"cheeselord.dev","dir":"designs","server":"https://doop.design"}
```

The file is committed. Everyone works on the same canvas.[^3]

`.doop/.gitignore` ignores `state.json`, `shots/`, and `expanded/`.

## File copy

`designs/` holds four frame files:

- `home-desktop-1440-pr-10.html` (1440 by 900)
- `home-phone-390-pr-10.html` (390 by 1832)
- `components-portal-flavor.html` (1440 by 1645)
- `flavors-all-7-themes.html` (1440 by 1152)

`designs/components/<name>.{html,css,json}` holds 19 components: aside, button, cellar, cellarrow, cover, eyebrow, flavorband, footer, header, hero, sectionhead, sitefooter, siteheader, status, terminal, tile, wheel, wheelprogress, wheelspinner.

- The `.html` file is the template.
- The `.css` file holds its rules.
- The `.json` file holds its name, description, and props.

A frame file uses a short `<doop-use component="…">` tag for each instance. A browser does not draw the components when it opens a frame file. Use `doop screenshot` or `doop expand` to see the full frame.

## Working loop

This page calls the CLI `doop`. The pinned command is `npx -y @doop-design/cli@0.15.0`.[^1]

1. `doop pull` copies the canvas to files.
2. Edit the HTML file.
3. `doop push` copies the files to the canvas. The change appears live.
4. `doop diff <file>` shows the differences from the canvas.
5. `doop screenshot <file>` writes a PNG under `.doop/shots/`.
6. `doop inspect --fail-on-problems` exits with an error when it finds problems.
7. `doop wait` blocks until a person leaves feedback.

## Conflicts

A push is refused when someone changed that frame after the file was pulled. The push exits with code 3. Resolve it in one of two ways:

- Run `doop diff`. Then run `doop pull <file> --force` to keep the canvas version.
- Or run `doop push <file> --force` to keep the file version.

## Sign-in

`doop login` cannot open the browser sign-in flow from a non-interactive agent shell. It exits with code 4 and the message "no agent key given."

To sign in:

1. Make an agent key at https://doop.design. Open Settings, then Agent keys.
2. Run `doop login --key <key>`.

The CLI saves the key in `~/.config/doop/credentials.json`. That file is outside the repository. For CI, set `DOOP_API_KEY` as a secret. Never commit the key.

## Agent instructions

`doop init` added a Doop block to `AGENTS.md`. The block sits between `<!-- doop:start -->` and `<!-- doop:end -->`.

`doop init` wrote no Claude skill. The repository has no Claude setup.

## Design guide and tokens

Doop's docs say to save the canvas's `styleguide.md` as `DESIGN.md`.[^2] That endpoint returned 401 to the agent key. The problem was reported to Doop as issue UkMo1OrfkWmC.

`DESIGN.md` was built from other parts instead:

- `doop tokens pull --format markdown`
- `doop tokens pull --format css`
- `doop call get_guidelines canvas_id=r-1f-GdP24 name=<guide>` for the guides `cheese-lord` and `cheeselord-dev-page`

The header of `DESIGN.md` lists these commands. Do not edit `DESIGN.md` by hand. Change the canvas, then run the same commands again.

## Site boundary

The live site does not read `designs/` or `DESIGN.md`. Its styles come from `styles/vendor/`, which holds the `@cheeselord/design` package.

## Public exposure

The repository has a `.nojekyll` file. GitHub Pages therefore serves these paths on cheeselord.dev:

- `designs/`
- `.doop/config.json`
- `DESIGN.md`
- `.hallouminate/`

The config holds only the canvas id. The id is not a secret. A reader still needs a Doop account with access to the canvas.

## Verification on 2026-12-20

- `doop diff` reported "no differences from the canvas" for all four frame files.
- `doop screenshot designs/flavors-all-7-themes.html` rendered all 7 themes correctly.

## Related pages

- [Designing on the Doop canvas](./doop-design-rules.md)
- [Keeping a Doop canvas in a repo](../research/doop-repo-integration.md)

[^1]: https://doop.design/docs/cli (fetched 2026-12-20)
[^2]: https://doop.design/docs/tokens (fetched 2026-12-20)
[^3]: `.doop/config.json`

_Source: doop CLI 0.15.0 run on 2026-12-20, Doop docs, and the canvas · Updated: 2026-12-20 · Supersedes: none_
