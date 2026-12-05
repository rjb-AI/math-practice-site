// B15–B18 round trip. This file used to be a copy of tests/integration/roundtrip.mjs with one change (a power typed as
// ^, exponent, →). The shared mirror now does that itself (algebra release: → leaves ^ and √ slots, interval widget,
// worded answers), so this file just runs it for B15–B18.
// Usage: node tests/gen/B15-B18-roundtrip.mjs [--seeds=100]
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const seeds = process.argv.find((a) => a.startsWith('--seeds=')) || '--seeds=100';
const script = fileURLToPath(new URL('../integration/roundtrip.mjs', import.meta.url));
const r = spawnSync(process.execPath, [script, seeds, '--topics=B15,B16,B17,B18'], { stdio: 'inherit' });
process.exit(r.status ?? 1);
