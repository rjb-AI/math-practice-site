// Entry point: load data and progress, then route by hash.
// Routes: #home #train #practice #sprint #full #topics #settings  (params after "?", e.g. #practice?sub=A3.simplify&level=2)
import { h, clear } from './ui/dom.js';

const view = document.getElementById('view');

function parseHash() {
  const raw = location.hash.replace(/^#/, '') || 'home';
  const [route, q] = raw.split('?');
  return { route, params: Object.fromEntries(new URLSearchParams(q || '')) };
}

function fatal(title, detail) {
  clear(view).append(h('h1', 'Math practice'), h('div.card.error', { role: 'alert' }, h('p.verdict', title), h('p', detail),
    h('button.btn.primary', { onclick: () => location.reload() }, 'Try again')));
}

async function start() {
  let ui, ctxMod;
  try {
    ctxMod = await import('./ui/ctx.js');
    await ctxMod.boot();
    ui = {
      home: (await import('./ui/home.js')).homeScreen,
      session: await import('./ui/session.js'),
      sprint: (await import('./ui/sprint.js')).sprintScreen,
      full: (await import('./ui/full.js')).fullScreen,
      topics: (await import('./ui/topics.js')).topicsScreen,
      settings: (await import('./ui/settings.js')).settingsScreen,
    };
  } catch (e) {
    console.warn('Start-up failed', e);
    return fatal('Couldn’t start.', 'The app files didn’t load. Check the connection once, then try again.');
  }
  const routes = {
    home: (v) => ui.home(v),
    train: (v, p) => ui.session.trainScreen(v, p),
    placement: (v, p) => ui.session.placementScreen(v, p),
    practice: (v, p) => ui.session.practiceScreen(v, p),
    sprint: (v, p) => ui.sprint(v, p),
    full: (v, p) => ui.full(v, p),
    topics: (v, p) => ui.topics(v, p),
    settings: (v) => ui.settings(v),
  };
  const render = () => {
    const { route, params } = parseHash();
    ctxMod.ctx.cleanup?.();
    document.body.classList.remove('answering');
    const fn = routes[route] || routes.home;
    document.body.dataset.route = routes[route] ? route : 'home';
    scrollTo(0, 0);
    try { fn(view, params); }
    catch (e) { console.warn('Screen failed', route, e); fatal('Something went wrong on this screen.', String(e.message || e)); }
  };
  addEventListener('hashchange', render);
  render();
}

start();
