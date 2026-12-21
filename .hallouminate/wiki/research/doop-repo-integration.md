---
status: reviewed
owner: paulnsorensen
last_verified: 2026-12-20
confidence: high
sources:
  - https://doop.design/docs/cli
  - https://doop.design/docs/tokens
  - https://doop.design/docs/handoff.md
  - https://doop.design/docs/import.md
---
# Keeping a Doop canvas in a repo

The documented way to put a Doop canvas into this repo is the official Doop CLI, `@doop-design/cli`, version 0.15.0. It is the latest version on npm as of 2026-12-20. Copying frames by hand is not the documented way.

A canvas is a Doop design workspace that people share online.

## Link the repo to the canvas

Run `doop link <canvas>`. This writes `.doop/config.json`. Doop says to commit this file. Then everyone who works in the repo uses the same canvas.[^1]

## Pull frames and components

Run `doop pull`. It writes frames to `designs/*.html`.[^1]

Each component becomes three files in `designs/components/`:[^1]

- a template (`.html`)
- rules (`.css`)
- name, description, and props (`.json`)

Run `doop push` to send changed files to the live canvas. A push that uses stale files is refused. The exit code is 3.[^1]

## Set up the agent

`doop init` adds a short block to `AGENTS.md`. In a repo set up for Claude, it also adds a Claude Code skill. Both point the agent at `doop guide`.[^1]

## Style guide and DESIGN.md

The canvas serves `styleguide.md`. The file holds the token tables, then the CSS block, then every style guide.[^2]

The Doop docs say: "Drop it into a repo as its DESIGN.md."[^2][^3]

A local check on 2026-12-20 found the following:

- A request for `styleguide.md` without a key returned 401.
- The same request with an agent key as a bearer token also returned 401.
- Because of this, DESIGN.md was assembled from `doop tokens pull` and `doop call get_guidelines`. The problem was reported to Doop.
- `doop login` needs an agent key in a non-interactive shell.

## Run checks in CI

With `DOOP_API_KEY` set, a CI job can run three commands:[^1]

- `doop tokens push tokens.json` sends only the changed tokens.
- `doop export --all --format png -o <dir>` writes PNG exports.
- `doop inspect --fail-on-problems` exits with code 1 when it finds layout problems.

## GitHub import works in the other direction

GitHub import connects a repo to a canvas. It pulls the repo's design system in as a pinned style guide. It also pulls in the repo's screens.[^4]

Static `.html` files import as frames. Imported frames treat the repo as the source of truth.[^4]

Doop can also open a pull request that carries a frame as HTML and CSS.[^4]

## Open questions

- Should the canvas later come from a GitHub import of `paulnsorensen/cheeselord-design`, instead of the current hand-made port?
- Should a CI job run `doop inspect --fail-on-problems`, or a DESIGN.md drift check, or both?

## Related

See [Doop canvas](../design/doop-canvas.md).

## Claims

| Claim | Source | Confidence |
|---|---|---|
| Hand-copying frames is not the documented way | Inferred: the Doop docs describe only the CLI loop for a repo[^1] | speculating |
| `doop link` writes `.doop/config.json`, meant to be committed | Doop CLI docs[^1] | certain |
| `doop pull` writes frames and component files as described | Doop CLI docs[^1] | certain |
| A stale `doop push` is refused with exit code 3 | Doop CLI docs[^1] | certain |
| `doop init` adds an `AGENTS.md` block and a Claude skill | Doop CLI docs[^1] | certain |
| The canvas serves `styleguide.md`, meant to be used as DESIGN.md | Doop tokens and handoff docs[^2][^3] | certain |
| CI commands and the exit 1 behavior of `doop inspect` | Doop CLI docs[^1] | certain |
| GitHub import pulls the design system and frames; repo is the source of truth | Doop import docs[^4] | certain |
| `styleguide.md` returns 401 with no key or with an agent key | Local CLI check, 2026-12-20 | certain |
| `doop login` needs an agent key in a non-interactive shell | Local CLI check, 2026-12-20 | certain |
| GitHub import could replace the hand-made port | Open question from this research run | speculating |

[^1]: https://doop.design/docs/cli (fetched 2026-12-20).
[^2]: https://doop.design/docs/tokens (fetched 2026-12-20).
[^3]: https://doop.design/docs/handoff.md (fetched 2026-12-20).
[^4]: https://doop.design/docs/import.md (fetched 2026-12-20).

_Source: /briesearch run on 2026-12-20 against Doop's docs, plus local CLI checks · Updated: 2026-12-20 · Supersedes: none_
