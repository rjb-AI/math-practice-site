// Home: the frontier, the weekly target, a big Train button, then the other modes.
import { h, put } from './dom.js';
import { ctx, frontierList, weeklyInfo, topicOf, topicName, subName } from './ctx.js';
import { weekBar } from './session.js';

export function homeScreen(view) {
  ctx.cleanup?.();
  const f = frontierList()[0];
  const w = weeklyInfo();
  const resume = ctx.active.train && !ctx.active.train.done;
  const frontier = f
    ? h('section.card.frontier', { 'aria-label': 'Your frontier' },
      h('p.k', 'Next'),
      h('p.big', `${topicOf(f.subskill)} ${topicName(topicOf(f.subskill))}`),
      h('p', subName(f.subskill), ' · ', h('b', `Level ${f.level}`)))
    : h('section.card.frontier', h('p.k', 'Next'), h('p', 'Nothing left on your path in the built topics. Free practice and sprints stay open.'));
  put(view,
    h('h1.title', 'Math practice'),
    frontier,
    h('section.card.weekly', { 'aria-label': 'Weekly target' },
      h('p', h('b.big', `${w.gained} of ${w.target}`), ' levels this week'),
      weekBar(w),
      w.gained >= w.target ? h('p', 'Target met. Anything more is extra ground.') : null),
    h('a.btn.primary.big', { href: resume ? '#train' : '#train?new=1' }, resume ? `Continue training (${ctx.active.train.i + 1} of ${ctx.active.train.items.length})` : 'Train'),
    resume ? h('a.btn', { href: '#train?new=1' }, 'Start a new session') : null,
    h('div.grid2',
      h('a.btn', { href: '#practice' }, 'Free practice'),
      h('a.btn', { href: '#sprint' }, 'Fluency sprint'),
      h('a.btn', { href: '#full?list=1' }, 'Full problems'),
      h('a.btn', { href: '#topics' }, 'Topics')),
    h('a.btn', { href: '#settings' }, 'Settings'),
  );
}
