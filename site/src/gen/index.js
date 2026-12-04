// Registry of built topics. Each topic file exports `gens` (sub-skill generators) and `fullProblems`.
// Only the orchestrator edits this file.
export const TOPIC_FILES = {
  A1: './A1.js', A2: './A2.js', A3: './A3.js', A4: './A4.js', A5: './A5.js', A6: './A6.js',
  A7: './A7.js', A8: './A8.js', A9: './A9.js', A10: './A10.js', F56: './F56.js',
};
export const loadTopic = (t) => import(TOPIC_FILES[t]);
