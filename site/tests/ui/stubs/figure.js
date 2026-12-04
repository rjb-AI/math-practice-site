// THROWAWAY stub of src/figure/index.js for UI tests only.
export function renderFigure(spec) {
  return `<svg viewBox="0 0 220 120" xmlns="http://www.w3.org/2000/svg"><title>${spec.type}</title><desc>Stub figure</desc>` +
    `<rect x="10" y="10" width="200" height="100" fill="none" stroke="#FFFFFF" stroke-width="2"/>` +
    `<text x="110" y="68" fill="#FFFFFF" font-size="18" text-anchor="middle">${spec.type}</text></svg>`;
}
