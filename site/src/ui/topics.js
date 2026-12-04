// Topics: strand -> topic -> sub-skill rows, levels gained, free practice from any row, test-out per topic.
import { h, clear, jumpLinks } from './dom.js';
import { ctx, STRANDS, levelsGained, frontierList, topicOf } from './ctx.js';
import { testOutScreen } from './session.js';

const dots = (n) => '●'.repeat(n) + '○'.repeat(4 - n);

export function topicsScreen(view, params) {
  ctx.cleanup?.();
  if (params.testout) return testOutScreen(view, params.testout);
  const built = new Set(ctx.builtTopics);
  const subsByTopic = new Map();
  for (const s of ctx.skills.subskills) { if (!subsByTopic.has(s.topic)) subsByTopic.set(s.topic, []); subsByTopic.get(s.topic).push(s); }
  const front = frontierList()[0];
  const frontTopic = front ? topicOf(front.subskill) : null;
  const strands = Object.keys(STRANDS);

  clear(view).append(h('h1', 'Topics'), jumpLinks(strands.map((k) => ({ id: 'strand-' + k, label: k }))),
    h('p', 'Levels gained per sub-skill (4 each). Free practice never counts as progress. Test out of a topic you already know.'));

  for (const k of strands) {
    const topics = ctx.skills.topics.filter((t) => t.id[0] === k).sort((a, b) => ctx.skills.studyOrder.indexOf(a.id) - ctx.skills.studyOrder.indexOf(b.id));
    const subs = topics.flatMap((t) => subsByTopic.get(t.id) || []);
    const gained = subs.reduce((n, s) => n + levelsGained(s.id), 0);
    const nBuilt = topics.filter((t) => built.has(t.id)).length;
    const strand = h('details.group.strand', { id: 'strand-' + k, open: frontTopic && frontTopic[0] === k ? true : null },
      h('summary', h('span', `${k} ${STRANDS[k]}`), h('span.meta', `${gained} of ${subs.length * 4} levels · ${nBuilt ? nBuilt + ' of ' + topics.length + ' topics ready' : 'coming later'}`)));
    for (const t of topics) {
      const tsubs = subsByTopic.get(t.id) || [];
      const tg = tsubs.reduce((n, s) => n + levelsGained(s.id), 0);
      const isBuilt = built.has(t.id) && !ctx.badTopics.has(t.id);
      const det = h('details.topic', { id: 'topic-' + t.id, open: t.id === frontTopic ? true : null },
        h('summary', h('span', `${t.id} ${t.name}`), h('span.meta', isBuilt ? `${tg} of ${tsubs.length * 4} levels` : 'not built yet')));
      const fill = () => {
        if (det.dataset.filled) return; det.dataset.filled = '1';
        if (isBuilt) det.append(h('a.btn.small', { href: `#topics?testout=${t.id}` }, `Test out of ${t.id}`));
        for (const s of tsubs) {
          const g = levelsGained(s.id);
          det.append(h('div.subrow',
            h('p.name', s.name),
            h('p.lv', h('span.dots', { 'aria-hidden': 'true' }, dots(g)), ` ${g} of 4 levels gained`, front?.subskill === s.id ? ' · frontier' : ''),
            isBuilt ? h('a.btn.small', { href: `#practice?sub=${encodeURIComponent(s.id)}` }, 'Free practice') : null));
        }
      };
      det.addEventListener('toggle', () => det.open && fill());
      if (det.open) fill();
      strand.append(det);
    }
    view.append(strand);
  }
  if (frontTopic) requestAnimationFrame(() => document.getElementById('topic-' + frontTopic)?.scrollIntoView({ block: 'start' }));
}
