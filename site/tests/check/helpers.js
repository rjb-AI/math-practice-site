// Table-driven helper: each case is [spec, expected, input, verdict, noteMatch?]
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { check } from '../../src/check/index.js';

export function table(title, cases) {
  cases.forEach(([spec, expected, input, verdict, note], i) => {
    const name = `${title} #${i + 1}: ${JSON.stringify(expected)} ← ${JSON.stringify(input)} ⇒ ${verdict}`;
    test(name, async () => {
      const r = await check(spec, expected, input);
      assert.equal(r.verdict, verdict, `got ${r.verdict} (${r.note || ''}) for spec ${JSON.stringify(spec)}`);
      if (note instanceof RegExp) assert.match(r.note || '', note);
      if (note === 'unreadable') assert.equal(r.unreadable, true);
      if (verdict === 'right-value') assert.ok(r.note && r.note.length > 5, 'right-value needs a note');
    });
  });
}
