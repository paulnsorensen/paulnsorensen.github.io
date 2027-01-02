---
status: draft
owner: paulnsorensen
last_verified: 2027-01-02
confidence: high
---
# Homepage scene

The homepage is one scene: a burning cheese in the center of a stone ring, with one rune for each project. It is the G · Reliquary (Cellar) draft from the Doop canvas, built into `index.html`. The site loads nothing from Doop.

## One camera

Four CSS values on `.ritual` and `.floor` are the camera: `--tilt`, `--lens`, `--reach` and `--seat`.[^1] The ring, the rune artwork, the labels and the floor stone use them through CSS. `assets/wheel.js` reads `--tilt`, `--lens` and `--seat` for the WebGL runes. `assets/vault.js` reads `--tilt` and `--lens` for the painted walls. Both scripts take the radius from the width of `.circuit`, which CSS sets from `--reach`. Change the camera and every layer moves together. A part that you skew by hand stops matching the floor.

`--tilt` is a registered property, because the phone rule computes it with `atan2()`. Without `@property`, a script reads the formula and not the angle.

## Center of the ring

Perspective pulls the near edge of the ring farther from the projected center than the far edge. An object on the projected center therefore looks too high. The foot of the cheese goes halfway between the two edges that you see.[^2]

## One clock

`assets/pyre-flames.webp` holds 121 frames at 20 frames per second. That film is the only clock. It lights the cheese, the runes and the walls, so the pause button stops all of them.

## Fallbacks

| Condition | Cheese | Runes |
| --- | --- | --- |
| WebGL works | Model lit by the film | Carved, lit by the film |
| No WebGL, or the context is lost | `wheel-cheese-loop.webp`, rendered before | Images that follow the fire |
| Reduced motion or data saving | Still image | Images |
| No JavaScript | Still image | Images |

The rendered loop is 2.2 MB. The page loads it only when WebGL is not available or the flame film fails to load.

Reduced motion hides the rune layer with `visibility`, not with `display: none`. `wheel.js` measures the layer on each resize. With no box, the layer shrank to 100 by 60 pixels, and the runes stayed invisible when motion came back.[^4] The G drafts still have this bug as of 2027-01-02.

The rune layer and the rune images never show at the same time. `draw()` in `wheel.js` sets `.lit` only when it has a film frame to paint with, and `.cast` in all other cases.[^5] When the cheese loses WebGL, the page changes to the rendered loop and has no frame until the loop loads. The images fill that gap.

## Safari centering

Safari puts an absolutely positioned grid child at the left edge when only `place-items` centers it. Chrome centers it. The headline and the motto use `inset-inline: 0` with `margin-inline: auto`, which works in both.[^3] The G drafts on the canvas still have this bug as of 2027-01-02.

## Test traps

- A Playwright WebKit screenshot draws the 3D ring flat and in the wrong place. The computed positions and a video recording are correct. Do not change the CSS because of that screenshot.
- With reduced motion on, `styles/vendor/fonts.css` gives every element a transition of 0.01 ms. A resize is complete only after the browser draws some frames. A real Chrome window needs less than 50 ms. Headless Chrome can need seconds. Wait until `document.getAnimations()` is empty before you measure.
- A Playwright full-page screenshot makes the page 1 px wide for a moment. WebGL then logs negative size warnings.

## Related pages

- [Doop canvas](./doop-canvas.md)

[^1]: `styles/site.css:84-116`
[^2]: `styles/site.css:183-195`
[^3]: `styles/site.css:34-40`
[^4]: `styles/site.css:469-475` and `assets/wheel.js:923-928`
[^5]: `assets/wheel.js:963-968` and `styles/site.css:312-315`

_Source: the Cellar homepage build, checked in Chrome and in Playwright WebKit 27.2 · Updated: 2027-01-02 · Supersedes: none_
