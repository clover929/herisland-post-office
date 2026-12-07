import { createIntroActors } from './intro-actors.js';

const FILM_MS = 4000;
const REVEAL_MS = 380;
const nextPaint = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

export function connectArrival({ hasSave, prepareWorld, enableAudio, setCinematic, entered }) {
  const get = (id) => document.getElementById(id);
  const arrival = get('arrival');
  const shell = get('game-shell');
  const start = get('arrival-start');
  const loading = get('arrival-loading');
  const film = get('arrival-film');
  const skip = get('arrival-skip');
  const error = get('arrival-error');
  const canvas = get('arrival-actors');
  const bar = get('arrival-progress');
  const walker = get('arrival-walker');
  const percent = get('arrival-percent');
  const status = get('arrival-status');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let step = 'title';
  let actors;
  let shot = null;
  let ready = false;
  let shown = 0;
  let target = 0;
  let filmStart = 0;
  let filmTimer = null;
  let lastTime = 0;
  let firstTime = 0;
  let reachedEnd = null;
  const milestones = [];

  if (hasSave) start.firstElementChild.textContent = 'Continue';

  function show(next) {
    step = next;
    arrival.dataset.step = next;
    get('arrival-title').hidden = next !== 'title';
    loading.hidden = next !== 'loading';
    film.hidden = next !== 'transition' && next !== 'reveal';
    error.hidden = next !== 'error';
  }

  function report(progress, label) {
    target = Math.max(target, progress);
    if (label) milestones.push({ progress, label });
  }

  function renderProgress() {
    const value = Math.floor(shown * 100);
    if (bar.value !== value || !walker.style.getPropertyValue('--walk-position')) {
      bar.value = value;
      percent.value = value + '%';
      walker.style.setProperty('--walk-position', value + '%');
    }
    const milestone = milestones.findLast(({ progress }) => progress <= shown);
    if (milestone && milestone.label !== status.textContent) status.textContent = milestone.label;
  }

  function complete() {
    actors?.dispose();
    actors = null;
    arrival.hidden = true;
    shell.inert = false;
    // The existing world keyboard controls take over after the opening.
    const world = get('world');
    world.tabIndex = 0;
    world.focus({ preventScroll: true });
    step = 'playing';
    entered();
  }

  function reveal() {
    if (step !== 'transition' && step !== 'loading') return;
    window.clearTimeout(filmTimer);
    filmTimer = null;
    shot = null;
    setCinematic(false);
    if (step === 'loading' || reduced.matches) {
      complete();
      return;
    }
    show('reveal');
    skip.disabled = true;
    window.setTimeout(complete, REVEAL_MS);
  }

  function beginFilm(now) {
    if (reduced.matches) {
      reveal();
      return;
    }
    filmStart = now;
    filmTimer = window.setTimeout(reveal, FILM_MS);
    shot = 0;
    show('transition');
    get('arrival-film-walker').append(canvas);
    setCinematic(true);
    skip.focus({ preventScroll: true });
  }

  function tick(now) {
    const dt = Math.min(.06, (now - lastTime) / 1000);
    const time = (now - firstTime) / 1000;
    lastTime = now;
    if (step === 'loading') {
      shown = Math.min(target, shown + dt * .72);
      renderProgress();
      actors?.frame({ mode: reduced.matches ? 'still' : 'loading', progress: shown, dt, time });
      if (ready && shown === 1) {
        reachedEnd ??= now;
        if (now - reachedEnd > 120) beginFilm(now);
      }
    } else if (step === 'transition') {
      shot = Math.min(1, (now - filmStart) / FILM_MS);
      actors?.frame({ mode: 'transition', progress: shot, dt, time });
      if (shot === 1) reveal();
    }
    if (step === 'loading' || step === 'transition') requestAnimationFrame(tick);
  }

  async function launch() {
    if (step !== 'title' && step !== 'error') return;
    enableAudio();
    show('loading');
    loading.focus({ preventScroll: true });
    ready = false;
    shown = target = 0;
    reachedEnd = null;
    milestones.length = 0;
    renderProgress();
    report(.10, 'Preparing the island');
    lastTime = firstTime = performance.now();
    requestAnimationFrame(tick);
    try {
      await nextPaint();
      if (!actors) actors = createIntroActors(canvas);
      report(.18, 'Your character and both cats are ready');
      await nextPaint();
      await prepareWorld(report);
      report(1, 'The island is ready');
      ready = true;
    } catch (cause) {
      console.error(cause);
      show('error');
      get('arrival-retry').focus();
    }
  }

  start.addEventListener('click', launch);
  get('arrival-retry').addEventListener('click', () => location.reload());
  skip.addEventListener('click', reveal);
  window.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || step !== 'transition') return;
    event.preventDefault();
    reveal();
  });

  return {
    get active() { return step !== 'playing'; },
    get shot() { return shot; },
  };
}
