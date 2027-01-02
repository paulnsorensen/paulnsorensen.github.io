---
status: draft
owner: paulnsorensen
last_verified: 2026-12-20
confidence: high
---
# Doop canvas

The design work for cheeselord.dev lives on a Doop canvas. This repository holds copies of selected frames and the site components. The Doop CLI keeps the two in sync.

Since 2026-12-20 this canvas holds only what is native to the site. The Cheese Lord design system moved to its own canvas, "cheeselord-design" (id TSbicD5Eao). See [Cheese Lord design system on Doop](./cheese-lord-design-system.md).

## Canvas location

The canvas is named "cheeselord.dev". Its id is r-1f-GdP24. Its URL is https://doop.design/c/r-1f-GdP24.

These pages hold the designs in this repository:

- "Home" holds the home frames. The desktop frame id is Zc13-F5CJY. The phone frame id is bDCPT1pYr2.
- "Home · explorations" holds the G · Reliquary drafts. The desktop frame id is FuAE6MyqJg. The phone frame id is Kw5pnz3JSY.[^4]
- "Components" (page id page-mxisoev0) holds the main frames of SiteHeader, Tile and SiteFooter.

The canvas also has the `cheeselord-dev-page` style guide and a copy of the design system tokens.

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
- `g-reliquary-desktop-1440.html` (1440 by 900)
- `g-reliquary-phone-390.html` (390 by 880)

In both G drafts, align the foot of the cheese with the midpoint between the near and far edges of the ring. Perspective moves this point below the projected center of the floor. The foot sits 82.977% down the cheese image, not halfway down the flames.[^4]

`designs/components/<name>.{html,css,json}` holds 3 components: siteheader, tile, sitefooter.

When a frame or component is deleted on the canvas, `doop pull` reports it as `gone` and keeps the local files. Remove them with `git rm`.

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

`scripts/build-design.mjs` builds `DESIGN.md` from other parts instead. It runs the pinned CLI:

- `doop tokens pull --format markdown`
- `doop tokens pull --format css`
- `doop call get_guidelines canvas_id=r-1f-GdP24 name=cheeselord-dev-page`

Then it joins the parts under a fixed header and demotes the guide's headings two levels. Do not edit `DESIGN.md` by hand. Change the canvas, then run `node scripts/build-design.mjs`. The `cheese-lord` guide is not in this file; it lives on the cheeselord-design canvas.

## Site boundary

The live site does not read `designs/` or `DESIGN.md`. Its styles come from `styles/vendor/`, which holds the `@cheeselord/design` package, and from `styles/site.css`.

The homepage is built from the two G · Reliquary drafts. A change on the canvas does not reach the site until someone edits `index.html` and `styles/site.css`. See [Homepage scene](./homepage-scene.md).

## Public exposure

The repository has a `.nojekyll` file. GitHub Pages therefore serves these paths on cheeselord.dev:

- `designs/`
- `.doop/config.json`
- `DESIGN.md`
- `.hallouminate/`

The config holds only the canvas id. The id is not a secret. A reader still needs a Doop account with access to the canvas.

## CI check

`.github/workflows/doop-inspect.yml` runs `node scripts/doop-inspect.mjs` on pull requests, on pushes to main, and once a week. The script lists every frame on the canvas with `doop frames`, runs `doop inspect <frame id> --json` on each, and fails on any problem that `scripts/doop-inspect-allow.json` does not list. It inspects by frame id, so it needs no local pull state.

`doop inspect --fail-on-problems` alone cannot pass this canvas. It flags the deliberate 16px overlap where the burning cheese's flames rise into the headline on the desktop home frame. That overlap is the one allowlist entry.

The job needs the `DOOP_API_KEY` Actions secret, a separate CI agent key. Pull requests from forks and runs by `dependabot[bot]` get no repository secrets, so they skip with a notice. Every other run with an empty key fails, so an expired or removed secret cannot pass green. The allowlist matches the frame id, so a renamed frame keeps its allowed overlap. On 2026-12-20 the script passed with the allowlist and exited 1 with an empty allowlist.

## Verification on 2026-12-20

- `doop diff` found no differences for the four frames in `designs/` at commit `98138c6`: `home-desktop-1440-pr-10.html`, `home-phone-390-pr-10.html`, `components-portal-flavor.html` and `flavors-all-7-themes.html`.
- `doop screenshot designs/flavors-all-7-themes.html` rendered all 7 themes correctly.

## Verification on 2027-01-02

- Both G drafts matched the canvas. Doop reported no layout problems in either draft.
- WebGL can fail to allocate the rune buffer on a later resize, even when it worked at startup. Both the window resize handler and the resize observer must remove the failed layer and restore the five rune images. In Chrome, both drafts kept all five links visible after this failure.[^5]

## Related pages

- [Designing on the Doop canvas](./doop-design-rules.md)
- [Keeping a Doop canvas in a repo](../research/doop-repo-integration.md)

[^1]: https://doop.design/docs/cli (fetched 2026-12-20)
[^2]: https://doop.design/docs/tokens (fetched 2026-12-20)
[^3]: `.doop/config.json`
[^4]: `designs/g-reliquary-desktop-1440.html:105-114` and `designs/g-reliquary-phone-390.html:105-114`. Doop frames FuAE6MyqJg and Kw5pnz3JSY, checked 2027-01-02.
[^5]: `designs/g-reliquary-desktop-1440.html:1511-1535` and `designs/g-reliquary-phone-390.html:1511-1535`.

_Source: Doop CLI 0.15.0, Doop docs, and the canvas · Updated: 2027-01-02 · Supersedes: none_
