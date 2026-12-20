---
status: draft
owner: paulnsorensen
last_verified: 2026-12-20
confidence: high
---
# Cheese Lord design system on Doop

The Doop canvas `r-1f-GdP24` holds a hand port of the Cheese Lord design system. Cheese Lord is the shared visual contract for cheeselord.dev and its projects: easy-cheese, hallouminate, and sliced-bread.

The live site does not read the Doop canvas. The site uses the npm package copy in `styles/vendor/`.

## Visual style

The style looks like a developer tool. It uses dark fields, monospace type, and one accent colour.

The cheese appears in the words, names, wheel, and brand art. It does not appear in textures.

## Source chain

The design system moves through three steps. [^1]

1. The GitHub repo `paulnsorensen/cheeselord-design` at v0.5.0, commit 9e8c80f, is the source.
2. The claude.ai design system "Cheese Lord" is built from that repo.
3. A hand port puts the tokens, components, and the `cheese-lord` style guide into Doop.

The site does not use the Doop canvas. The site vendors the npm package `@cheeselord/design` into `styles/vendor/`. The script `scripts/sync-design.sh` pins the version. Do not edit files in `styles/vendor/`.

## Flavors are themes

Each site uses one flavor. A flavor changes colours, names, and assets only. Type, layout, and components stay the same. [^2]

The canvas has 7 themes:

- `default` is the portal flavor. It is dark only. Its accent is the ember yellow of cheeselord.dev, which renders as #f1c035.
- `easy-cheese-dark` and `easy-cheese-light` use espresso and milk white. Their accent is caramel.
- `hallouminate-dark` and `hallouminate-light` use charcoal and brine white. Their accent is ember. They set the Fraunces WONK axis to 0.
- `sliced-bread-dark` and `sliced-bread-light` use rye and flour white. Their accent is toasted crust.

The light themes darken the accent to 51% lightness. This gives 5.5:1 contrast on paper.

Full token values for each theme are in `DESIGN.md`. [^2]

## Colour rules

- `--color-wax` (gouda wax red) has two jobs only. It marks the spoiled state. It also fills cheese-board slot 5.
- `--color-flame` is for glow only. Never use it as a flat fill.
- Cheese-board colours are cheddar, bleu, sage, lavender, and board-wax. Use them only in charts and tags. Never use them in UI chrome.
- Spoiled text always pairs with a word or ✗. Never use colour alone to show the spoiled state.

## Components on the canvas

The canvas has 19 components.

- System components: Button, Aside, Wheel, WheelProgress, WheelSpinner, Terminal, Header, Footer, CellarRow, Cellar, Hero, Cover.
- Site components: Eyebrow, Status (formerly StateBadge), SiteHeader, Tile, SiteFooter.
- Showcase components: SectionHead and FlavorBand.

The "Design system" page has two showcase frames:

- "Components · portal flavor" shows all components in the portal theme.
- "Flavors · all 7 themes" shows one FlavorBand for each theme.

## Not synced yet

These assets are not in the canvas yet:

- The four social-card variants for each flavor.
- The brand mp4 and its poster from claude.ai. These are binary files.

## Open decisions for the owner

Two options are open. Neither is chosen.

- Option (a): Move the components to a separate library canvas. Publish it with `publish_library`. This needs the Doop Team plan and an explicit request.
- Option (b): Import the GitHub repo `cheeselord-design` with Doop's GitHub import. The repo then becomes the source. Doop builds a style guide from the repo. This replaces the hand port. [^3]

## Related pages

- [Doop canvas](./doop-canvas.md)
- [Designing on the Doop canvas](./doop-design-rules.md)

## Footnotes

[^1]: Doop canvas style guide `cheese-lord` (read 2026-12-20).
[^2]: `DESIGN.md`
[^3]: https://doop.design/docs/import (fetched 2026-12-20)

_Source: the canvas style guide cheese-lord and DESIGN.md · Updated: 2026-12-20 · Supersedes: none_
