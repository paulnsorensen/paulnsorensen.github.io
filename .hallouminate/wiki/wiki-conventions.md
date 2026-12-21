---
status: reviewed
owner: paulnsorensen
last_verified: 2026-12-20
confidence: high
---
# Wiki conventions

This wiki holds cross-session knowledge for the cheeselord.dev homepage repository: design decisions, the Doop canvas, and gotchas. `AGENTS.md` holds the commands and page rules; do not copy them here, link to the topic instead.

## Files and slugs

- One topic per file. The chunker splits on headings, so unrelated topics in one file rank together.
- The first non-blank line (after optional frontmatter) is the H1 `# Title`.
- The file stem is the title in lowercase kebab case: "Doop canvas" is `doop-canvas.md`.
- Clusters go in subdirectories: `design/` for the design system and Doop, `research/` for cited research.
- Aim for 50 to 150 lines. Split a page when a second topic creeps in.
- The daemon owns the link list between the `HALLOUMINATE:INDEX-START` and `HALLOUMINATE:INDEX-END` markers in each `index.md`. Write prose only outside them.

## Voice

- Lead with the conclusion in the first one or two sentences.
- Write in ASD-STE100 style: short sentences, one idea per sentence, active voice, the same word for the same thing.
- Prefer concrete values (IDs, paths, commands) over description.
- Keep secrets out. This repository has `.nojekyll`, so GitHub Pages serves every committed file, this wiki included.

## Citations and links

- Put `[^N]` after each non-obvious claim and a matching definition at the end of the file.
- Cite code as `path:line` text. Do not link or copy code.
- Web URLs pass through as links.
- Links must resolve inside the corpus. Copy a local document outside the corpus into `sources/<slug>.md` first, then link the copy corpus-relative.

## Provenance footer

End each page with one line:

`_Source: <how we know this> · Updated: <YYYY-MM-DD> · Supersedes: <page or "none">_`

`Supersedes:` is the one key that `wiki-ingest` reads and writes for replaced knowledge.

## Ingest ledger

- `log.md` at the corpus root is an append-only journal under the `## Log` heading. `wiki-ingest` appends one row per decision with an `add_markdown` append (`under_heading: "Log"`, `position: "append"`). Never rewrite it, and never route or merge content into it.
- Source hashes: `wiki-ingest` hashes each normalized source with `sha256sum` and records the first 16 hex characters in the `log.md` row. A hash already in the log means the source was ingested; skip it.

_Source: hallouminate wiki-init conventions, adapted for this repository · Updated: 2026-12-20 · Supersedes: none_
