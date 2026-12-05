// Renders plain text with inline math \( … \) (and display math \[ … \]) through KaTeX.
// Text outside math is escaped; **bold** is supported. KaTeX errors fall back to plain text (logged as a warning).
import katex from '../../vendor/katex/katex.min.js'; // esbuild --minify of katex.js (same output, 268 KB instead of 603 KB; R3-7)
import { esc } from './dom.js';

const MATH = /\\\(([\s\S]+?)\\\)|\\\[([\s\S]+?)\\\]/g;

function tex(src, display) {
  try {
    return katex.renderToString(src, { displayMode: display, throwOnError: true, output: 'htmlAndMathml' });
  } catch (e) {
    console.warn('KaTeX could not render:', src, e && e.message);
    return `<span class="tex-fallback">${esc(src)}</span>`;
  }
}

const textPart = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

export function mathHTML(text) {
  const s = String(text ?? '');
  let out = '', last = 0, m;
  MATH.lastIndex = 0;
  while ((m = MATH.exec(s))) {
    out += textPart(s.slice(last, m.index));
    out += m[1] != null ? tex(m[1], false) : tex(m[2], true);
    last = m.index + m[0].length;
  }
  return out + textPart(s.slice(last));
}

// Raw LaTeX (e.g. answer.display) -> HTML
export const texHTML = (src) => tex(String(src ?? ''), false);
