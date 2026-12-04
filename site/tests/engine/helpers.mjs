import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { sfc32 } from '../../src/core/rng.js';

export const skills = JSON.parse(readFileSync(fileURLToPath(new URL('../../data/skills.json', import.meta.url)), 'utf8'));
export const BUILT = ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9', 'A10', 'F56'];
export const rngOf = (seed) => sfc32(seed, seed * 7 + 1, seed * 13 + 5, 0x9e3779b9);
export const DAY = 86400000;
// Monday 2027-01-04 09:00 local time
export const T0 = new Date(2027, 0, 4, 9, 0, 0).getTime();
export const at = (days, minutes = 0) => new Date(2027, 0, 4 + days, 9, minutes, 0).getTime();

// Tiny hand-made catalog: T1 (a, b, c) <- T2 (d, e; e level 3 gated on T3) ; T3 (f)
export const tiny = {
  studyOrder: ['T1', 'T2', 'T3'],
  topics: [
    { id: 'T1', name: 'One', dependsOn: [], placement: ['T1.a', 'T1.b'] },
    { id: 'T2', name: 'Two', dependsOn: ['T1'], placement: ['T2.d'] },
    { id: 'T3', name: 'Three', dependsOn: [], placement: ['T3.f'] },
  ],
  subskills: [
    { id: 'T1.a', topic: 'T1', name: 'a', uses: [], gates: [] },
    { id: 'T1.b', topic: 'T1', name: 'b', uses: [], gates: [] },
    { id: 'T1.c', topic: 'T1', name: 'c', uses: [], gates: [] },
    { id: 'T2.d', topic: 'T2', name: 'd', uses: ['T1.c'], gates: [] },
    { id: 'T2.e', topic: 'T2', name: 'e', uses: [], gates: [{ fromLevel: 3, needs: ['T3'] }] },
    { id: 'T3.f', topic: 'T3', name: 'f', uses: [], gates: [] },
  ],
};
