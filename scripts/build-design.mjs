#!/usr/bin/env node
// Make DESIGN.md again from the linked Doop canvas, in the shape of Doop's
// styleguide.md: the token tables, the tokens as CSS, then the page style guide.
//
// The canvas's styleguide.md endpoint refuses agent keys (reported to Doop as
// UkMo1OrfkWmC), so this script puts the same parts together itself.
//
// Usage: node scripts/build-design.mjs   (needs a `doop login --key` session)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const CLI = ['-y', '@doop-design/cli@0.15.0'];
const GUIDE = 'cheeselord-dev-page';
const { canvas } = JSON.parse(readFileSync(join(ROOT, '.doop/config.json'), 'utf8'));

const doop = (...args) => execFileSync('npx', [...CLI, ...args], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 64 * 1024 * 1024 });
const dir = mkdtempSync(join(tmpdir(), 'design-'));
let guide, tokensMd, tokensCss;
try {
  doop('tokens', 'pull', '--format', 'markdown', '-o', join(dir, 'tokens.md'));
  doop('tokens', 'pull', '--format', 'css', '-o', join(dir, 'tokens.css'));
  tokensMd = readFileSync(join(dir, 'tokens.md'), 'utf8').trim();
  tokensCss = readFileSync(join(dir, 'tokens.css'), 'utf8').trim();
  guide = doop('call', 'get_guidelines', `canvas_id=${canvas}`, `name=${GUIDE}`).trim();
} finally {
  rmSync(dir, { recursive: true, force: true });
}
if (!tokensMd || !tokensCss || !guide) throw new Error('a canvas part came back empty; DESIGN.md is unchanged');

// Push the guide's headings down two levels so they sit under "## Style guides". Skip fenced code.
const demote = (md) => {
  let fenced = false;
  return md.split('\n').map((line) => {
    if (line.startsWith('```')) fenced = !fenced;
    return !fenced && /^#{1,4} /.test(line) ? '##' + line : line;
  }).join('\n');
};

const header = `# DESIGN.md

This file is the design contract for cheeselord.dev. It comes from the Doop canvas
"cheeselord.dev" (https://doop.design/c/${canvas}), which \`.doop/config.json\` links to this
repository. Do not edit it by hand. Change the canvas, then make this file again.

That canvas holds only what is native to this site: the SiteHeader, Tile and SiteFooter components,
the home frames, and the page guide below. The Cheese Lord design system (its tokens, themes, system
components and the \`cheese-lord\` style guide) lives on the "cheeselord-design" canvas:
https://doop.design/c/TSbicD5Eao. The tokens below are this canvas's copy of those tokens.

It has the same parts as the canvas's \`styleguide.md\`: the tokens as tables, the tokens as CSS,
then the style guide on the canvas. To make it again, sign in with \`doop login --key\`, then run:

\`\`\`sh
node scripts/build-design.mjs
\`\`\`

The script runs these pinned commands and puts their output together:

\`\`\`sh
npx -y @doop-design/cli@0.15.0 tokens pull --format markdown -o tokens.md
npx -y @doop-design/cli@0.15.0 tokens pull --format css -o tokens.css
npx -y @doop-design/cli@0.15.0 call get_guidelines canvas_id=${canvas} name=${GUIDE}
\`\`\`

The site itself takes its styles from \`styles/vendor/\` (\`@cheeselord/design\`), not from this file.`;

const body = [
  header,
  '## Tokens',
  tokensMd,
  '## Tokens as CSS',
  '```css\n' + tokensCss + '\n```',
  '## Style guides',
  demote(guide),
].join('\n\n') + '\n';

writeFileSync(join(ROOT, 'DESIGN.md'), body);
console.log(`wrote DESIGN.md (${body.length} chars)`);
