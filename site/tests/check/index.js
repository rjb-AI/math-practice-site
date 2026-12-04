// Lets the contract's `node --test tests/check/` work on Node 22 (a directory argument resolves to this file).
// `node --test tests/check/*.test.js` runs the same tests.
import './numbers.test.js';
import './expression.test.js';
import './geometry.test.js';
import './choice-list.test.js';
import './template.test.js';
import './coverage.test.js';
