// Home: the frontier, the weekly target, a big Train button, then the other modes.
import { h, put } from './dom.js';
import { ctx, frontierList, weeklyInfo, topicOf, topicName, subName, activeTrain, placementState, totalLevels, nextPlacementTopic, dueReviewCount } from './ctx.js';
import { weekBar } from './session.js';

export function homeScreen(view) {
  ctx.cleanup?.();
  const f = frontierList()[0];
  const w = weeklyInfo();
  const tr = activeTrain();               // in memory, or saved before a reload (R2-3)
  const resume = !!tr;
  // first visit: lead with the placement walk until training starts (R2-1)
  const pt = !resume && !placementState().done && nextPlacementTopic();
  const placement = pt ? h('section.card.frontier', { 'aria-label': 'Placement' },
    h('p.big', totalLevels() ? 'Carry on with the placement' : 'Start with a quick placement'),
    h('p', `Skip what you already know. Next stop: ${pt} ${topicName(pt)}. Test out of it in 6 problems, or start training there.`),
    h('a.btn.primary.big', { href: '#placement' }, totalLevels() ? `Continue placement (${pt})` : 'Start the placement')) : null;
  const due = dueReviewCount();
  const frontier = f
    ? h('section.card.frontier', { 'aria-label': 'Your frontier' },
      h('p.k', 'Next'),
      h('p.big', `${topicOf(f.subskill)} ${topicName(topicOf(f.subskill))}`),
      h('p', subName(f.subskill), ' · ', h('b', `Level ${f.level}`)))
    : h('section.card.frontier', h('p.k', 'Next'), h('p', 'Nothing left on your path in the built topics. Free practice and sprints stay open.'));
  put(view,
    h('h1.title', 'Math practice'),
    placement,
    frontier,
    due ? h('p', `${due} review${due === 1 ? '' : 's'} due: ${due === 1 ? 'it’s' : 'they’re'} mixed into Train.`) : null,
    h('section.card.weekly', { 'aria-label': 'Weekly target' },
      h('p', h('b.big', `${w.gained} of ${w.target}`), ' levels this week'),
      weekBar(w),
      w.gained >= w.target ? h('p', 'Target met. Anything more is extra ground.') : null),
    h(`a.btn${placement ? '' : '.primary'}.big`, { href: resume ? '#train' : '#train?new=1' }, resume ? `Continue training (${Math.min(tr.served + 1, tr.total)} of ${tr.total})` : 'Train'),
    resume ? h('a.btn', { href: '#train?new=1' }, 'Start a new session') : null,
    h('div.grid2',
      h('a.btn', { href: '#practice' }, 'Free practice'),
      h('a.btn', { href: '#sprint' }, 'Fluency sprint'),
      h('a.btn', { href: '#full?list=1' }, 'Full problems'),
      h('a.btn', { href: '#topics' }, 'Topics')),
    h('a.btn', { href: '#settings' }, 'Settings'),
  );
}
