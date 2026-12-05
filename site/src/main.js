// Entry point: load data and progress, then route by hash.
// Routes: #home #train #practice #sprint #full #topics #settings  (params after "?", e.g. #practice?sub=A3.simplify&level=2)
import { h, clear, armTapGuard } from './ui/dom.js';

const view = document.getElementById('view');

function parseHash() {
  const raw = location.hash.replace(/^#/, '') || 'home';
  const [route, q] = raw.split('?');
  return { route, params: Object.fromEntries(new URLSearchParams(q || '')) };
}

const boot = window.__mp || { progress() {}, started() {} };

function fatal(title, detail) {
  boot.started();
  clear(view).append(h('h1', 'Math practice'), h('div.card.error', { role: 'alert' }, h('p.verdict', title), h('p', detail),
    h('button.btn.primary', { onclick: () => location.reload() }, 'Try again')));
}

async function start() {
  let ui, ctxMod;
  // a real loading bar: the app code (15%), the skills data as its bytes arrive (15–70%), the screens (70–100%)
  try {
    boot.progress(0.02, 'Loading the app');
    ctxMod = await import('./ui/ctx.js');
    boot.progress(0.15, 'Loading the topics');
    await ctxMod.boot((f) => boot.progress(0.15 + 0.55 * f, 'Loading the topics'));
    boot.progress(0.7, 'Getting ready');
    const names = ['home', 'session', 'sprint', 'full', 'topics', 'settings'];
    let n = 0;
    const mods = await Promise.all(names.map((m) => import(`./ui/${m}.js`).then((x) => { boot.progress(0.7 + (0.3 * ++n) / names.length, 'Getting ready'); return x; })));
    const [home, session, sprint, full, topics, settings] = mods;
    ui = { home: home.homeScreen, session, sprint: sprint.sprintScreen, full: full.fullScreen, topics: topics.topicsScreen, settings: settings.settingsScreen };
  } catch (e) {
    console.warn('Start-up failed', e);
    return fatal('Couldn’t start.', navigator.onLine === false
      ? 'You’re offline, and the app’s files haven’t all been downloaded yet. Connect once, then try again.'
      : 'The app files didn’t load. Check the connection, then try again.');
  }
  boot.started();
  const routes = {
    home: (v) => ui.home(v),
    train: (v, p) => ui.session.trainScreen(v, p),
    placement: (v, p) => ui.session.placementScreen(v, p),
    practice: (v, p) => ui.session.practiceScreen(v, p),
    sprint: (v, p) => ui.sprint(v, p),
    full: (v, p) => ui.full(v, p),
    topics: (v, p) => ui.topics(v, p),
    settings: (v, p) => ui.settings(v, p),
  };
  const render = () => {
    const { route, params } = parseHash();
    ctxMod.ctx.cleanup?.();
    document.body.classList.remove('answering');
    const fn = routes[route] || routes.home;
    document.body.dataset.route = routes[route] ? route : 'home';
    scrollTo(0, 0);
    armTapGuard(); // the second tap of a double tap on a link lands on the new screen: ignore it (R3-1)
    try { fn(view, params); }
    catch (e) { console.warn('Screen failed', route, e); fatal('Something went wrong on this screen.', String(e.message || e)); }
  };
  addEventListener('hashchange', render);
  render();
}

start();
