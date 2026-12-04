// Builds ../mathjs.js from entry.mjs. Needs esbuild and mathjs 15.3 in node_modules
// (ESBUILD_FROM=<a file path inside a folder whose node_modules has esbuild>; set NODE_PATH, e.g. NODE_PATH=/home/claude/v5/work/node_modules:/home/claude/scratch-review2/node_modules).
import { createRequire } from 'node:module';
const req = createRequire(process.env.ESBUILD_FROM || import.meta.url);
const { build } = req('esbuild');
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const here = path.dirname(fileURLToPath(import.meta.url));
await build({
  entryPoints: [path.join(here, 'entry.mjs')], bundle: true, format: 'esm', minify: true,
  outfile: path.join(here, '..', 'mathjs.js'), nodePaths: (process.env.NODE_PATH || '').split(':').filter(Boolean),
  legalComments: 'none', banner: { js: '// math.js 15.3.0 (Apache-2.0, https://mathjs.org), trimmed number-only build: parse, compile, evaluate, arithmetic, roots, trig, logs.' },
});
console.log('built');
