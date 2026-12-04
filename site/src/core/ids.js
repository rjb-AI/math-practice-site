// §5.1: one function builds IDs
export const genId = (sub, v) => `${sub}@v${v}`;
export const problemId = (sub, v, level, seed) => `${genId(sub, v)}.L${level}.${seed}`;
