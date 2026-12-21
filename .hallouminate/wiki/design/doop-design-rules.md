---
status: draft
owner: paulnsorensen
last_verified: 2026-12-20
confidence: high
---

# Designing on the Doop canvas

Build the Doop canvases (site `r-1f-GdP24` and design system `TSbicD5Eao`) in Doop's order: tokens, then components, then screens. Follow the five rules below. They fix the five breaks that the 2026-12-20 review found and repaired.[^1]

## Build order

Doop's guide sets the order. Work in this sequence.[^1]

1. Tokens. Every colour, font and size is a `var(--name)` token.
2. Components. Repeated blocks become components.
3. Screens. Compose each screen from components with `<doop-use component="Name" …>`.

## Themes are tokens

Set themes with `set_token_themes`. Then put `data-doop-theme="<theme>"` on an element.

The attribute also works on a subtree `<div>`. The flavors frame uses one wrapper `<div>` per theme, so one frame shows all 7 themes.

## Repeated blocks are components

A block that repeats is a component. Do not copy it as a CSS class.

The review made two components for this reason: `FlavorBand` and `SectionHead`.[^2]

## Styles go inline

Put styles in the `style=""` attribute. Use a `<style>` block only for these cases:

- States: `:hover` and `:focus`.
- Pseudo-elements.
- `@media` and `@container` rules.
- `@keyframes`.
- Component variant rules.
- The reset.

A property that changes with a state or variant goes in the stylesheet. Write the resting value there too.

## Always include the reset

Every page includes this reset:

```css
* { margin: 0; box-sizing: border-box; }
```

## Use tokens, not literal values

Write `var(--…)` for every value. Do not write literal values such as `#000`, `14px` or `3rem`.

If a value has no token, add one with `create_tokens`.

The spacing tokens are `--spacing-1`, `--spacing-2`, `--spacing-3`, `--spacing-4`, `--spacing-6`, `--spacing-8`, `--spacing-12`, `--spacing-16` and `--spacing-22`. There is no `--spacing-10`.

The Cover card keeps a literal `40px` bottom offset. That value is fixed card geometry.

Open item: the Cover tag uses `--leading-tile` (1.08). Its source uses 20px on 14px, about 1.43. Decide which value is right.

## Check every change

After a component change, run `get_component_preview`.

After every frame create or big edit, run these checks in order:

1. `get_frame_screenshot`. Look at the result.
2. `inspect_frame`. Read the `problems` list. It reports content past the edge, clipped text and overlaps.

Fit main frames to their content with `update_frame` and `fit_to_content`. Both showcase frames had 0 problems on 2026-12-20.

CI runs `scripts/doop-inspect.mjs` on every frame of the site canvas. A deliberate overlap must go in `scripts/doop-inspect-allow.json` with a reason; any other problem fails the build.

## Human-only actions

Do not approve a frame (ready for dev) unless the human asks.

Run `publish_library` and `update_library_everywhere` only when the human asks. Libraries need the Doop Team plan.

## Known pitfalls

1. A link-type prop on a component's root `<a>` turns into a text prop. This bug is reported to Doop as `15JtadA-Prxx`.[^3]
   - Workaround: wrap each instance in `<a href="#" style="display:block;text-decoration:none;color:inherit">`.
   - Side effect: Doop's REUSE hint flags the 5 `<a>` wrappers in the Cellar component. Accept this until Doop fixes the bug.
2. Doop's REUSE hint flags the 7 theme-wrapper `<div data-doop-theme>` elements in the flavors frame as a repeated block. Each wrapper holds one `FlavorBand` instance, so the hint is false. This is reported to Doop as `BDDj5SxzTtts`.
3. `get_frame` returns `<doop-use>` instances in short form. Because of this, `edit_frame_html` cannot find a `data-doop-theme` attribute on a `<doop-use>`. Keep the theme on a wrapper `<div>`.
4. An `<a>` wrapper shows the browser's default blue link colour. Set `color: inherit` on the wrapper to stop this.

## Read the style guides first

Read these two style guides before you design:

- `cheese-lord`: the full design system rules, about 14 KB. It lives on the cheeselord-design canvas, https://doop.design/c/TSbicD5Eao.
- `cheeselord-dev-page`: page layout and tile images. It lives on this site's canvas.

Only `cheeselord-dev-page` is copied into this repository's `DESIGN.md`.

## Related pages

- [Doop canvas](./doop-canvas.md)
- [Cheese Lord design system on Doop](./cheese-lord-design-system.md)

[^1]: Doop MCP guide, topic "doop-instructions", read 2026-12-20.
[^2]: The 2026-12-20 canvas review, which made both components on the canvas.
[^3]: The 2026-12-20 canvas review. Doop received the report under the ID shown in the pitfall.

_Source: Doop MCP guide and the 2026-12-20 canvas review · Updated: 2026-12-20 · Supersedes: none_
