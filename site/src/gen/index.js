// Registry of built topics. Each topic file exports `gens` (sub-skill generators) and `fullProblems`.
// Only the orchestrator edits this file.
export const TOPIC_FILES = {
  A1: './A1.js', A2: './A2.js', A3: './A3.js', A4: './A4.js', A5: './A5.js', A6: './A6.js',
  A7: './A7.js', A8: './A8.js', A9: './A9.js', A10: './A10.js', F56: './F56.js',
  B11: './B11.js', B12: './B12.js', B13: './B13.js', B14: './B14.js', B15: './B15.js', B16: './B16.js',
  B17: './B17.js', B18: './B18.js', B19: './B19.js', B20: './B20.js', B21: './B21.js', B22: './B22.js',
};
export const loadTopic = (t) => import(TOPIC_FILES[t]);
