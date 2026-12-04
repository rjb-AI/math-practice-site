// Figure API (CONTRACT §7): renderFigure(spec) → SVG string.
// Read-only figures for the MVP. Spec shapes are documented in ./README.md.
import { FigureError } from './core.js';
import { numberLine, angleAtPoint, parallelLines, triangle, rightTriangle, polygon, circle, compositeShape } from './geometry.js';
import { solid3d } from './solids.js';
import { grid, barChart, histogram, boxPlot, scatter, unitCircle, vectorDiagram, phasorDiagram, sineWave } from './charts.js';

export const RENDERERS = {
  numberLine, angleAtPoint, parallelLines, triangle, rightTriangle, polygon, circle, compositeShape,
  solid3d, grid, barChart, histogram, boxPlot, scatter, unitCircle, vectorDiagram, phasorDiagram, sineWave,
};
export const FIGURE_TYPES = Object.keys(RENDERERS);
export { FigureError };

export function renderFigure(spec) {
  if (!spec || typeof spec !== 'object') throw new FigureError('?', 'spec must be an object');
  const fn = RENDERERS[spec.type];
  if (!fn) throw new FigureError(String(spec.type), `unknown figure type; use one of ${FIGURE_TYPES.join(', ')}`);
  return fn(spec);
}
