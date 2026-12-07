import { createCabinRoom } from './cabin-room.js';
import { CABIN_OUTFITS, cabinView, changeCabin } from './cabin-state.js';
import { HOBBY_COURSES, hobbyProgress } from './hobby-courses.js';

const pages = [['skills', 'Hobby Skills'], ['wardrobe', 'Wardrobe'], ['cats', 'Cat Care'], ['wall', 'Hobby Wall']];
const movementKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']);
const runKeys = new Set(['ShiftLeft', 'ShiftRight']);
const nativeKeys = (target) => target.closest('input, select, textarea, [contenteditable]');

function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

function button(label, action, value = '') {
  const control = element('button', 'secondary', label);
  control.type = 'button';
  control.dataset.action = action;
  control.dataset.value = value;
  return control;
}

function badge(hobby) {
  const image = element('span', 'cabin-badge', hobby.icon);
  image.style.backgroundColor = hobby.color;
  image.setAttribute('aria-hidden', 'true');
  return image;
}

export function connectCabin(dialog, state, onChange) {
  const canvas = dialog.querySelector('canvas');
  const content = dialog.querySelector('.cabin-content');
  const navigation = dialog.querySelector('.cabin-nav');
  const feedback = dialog.querySelector('.cabin-feedback');
  const day = dialog.querySelector('.cabin-day');
  const close = dialog.querySelector('.cabin-close');
  const roomError = dialog.querySelector('.cabin-room-error');
  const walkHint = dialog.querySelector('.cabin-walk-hint');
  const tabs = new Map(pages.map(([id, label]) => [id, button(label, 'page', id)]));
  for (const control of tabs.values()) control.setAttribute('aria-controls', 'cabin-content');
  navigation.append(...tabs.values());
  let room;
  let page = 'skills';
  let view;
  let focusBefore;
  let lastTime = 0;
  let lastAction = null;
  let walkingOverview = false;
  const heldKeys = new Set();

  function skills() {
    const grid = element('div', 'cabin-skills');
    for (const hobby of HOBBY_COURSES) {
      const level = hobbyProgress(state, hobby.id);
      const item = element('article', 'cabin-skill');
      const info = element('div', 'cabin-skill-title');
      info.append(badge(hobby), element('strong', '', hobby.name), element('span', 'cabin-skill-level', `${level} / 100`));
      const progress = element('progress', '');
      progress.setAttribute('aria-label', `${hobby.name} skill level`);
      progress.max = 100;
      progress.value = level;
      item.append(info, progress);
      grid.append(item);
    }
    return grid;
  }

  function wardrobe() {
    const list = element('div', 'cabin-wardrobe');
    for (const outfit of CABIN_OUTFITS) {
      const active = view.outfit === outfit.id;
      const choice = button('', 'outfit', outfit.id);
      choice.classList.add('cabin-outfit');
      choice.setAttribute('aria-pressed', String(active));
      const swatches = element('span', 'cabin-swatches');
      swatches.setAttribute('aria-hidden', 'true');
      for (const color of outfit.colors) {
        const swatch = element('i', '');
        swatch.style.background = color;
        swatches.append(swatch);
      }
      choice.append(swatches, element('strong', '', outfit.name));
      if (active) choice.append(element('small', '', 'Wearing now'));
      list.append(choice);
    }
    return list;
  }

  function cats() {
    const group = element('div', 'cabin-pets');
    group.append(element('p', 'cabin-guidance', 'Each cat gets one meal a day at the cottage.'));
    for (const cat of view.cats) {
      const row = element('article', 'cabin-care');
      const label = element('div', '');
      label.append(element('h3', '', cat.name), element('p', '', cat.fed ? 'Fed today' : 'Waiting for food'));
      const feed = button('Feed', 'feed', cat.id);
      feed.setAttribute('aria-label', `Feed ${cat.name}`);
      feed.disabled = cat.fed;
      row.append(label, feed);
      group.append(row);
    }
    const row = element('article', 'cabin-care');
    const label = element('div', '');
    label.append(element('h3', '', 'Litter Box'), element('p', '', view.litterClean ? 'Cleaned today' : 'Ready to scoop'));
    const scoop = button('Scoop', 'clean');
    scoop.disabled = view.litterClean;
    row.append(label, scoop);
    group.append(row);
    return group;
  }

  function wall() {
    const group = element('div', 'cabin-wall');
    group.append(element('p', 'cabin-guidance', 'Choose a hobby for each spot to put one of its objects on display.'));
    const grid = element('div', 'cabin-wall-grid');
    for (const [slot, current] of view.wall.entries()) {
      const position = ['Top left', 'Top right', 'Bottom left', 'Bottom right'][slot];
      const cell = element('label', 'cabin-wall-slot');
      cell.append(current ? badge(current) : element('span', 'cabin-badge cabin-empty-slot', '＋'), element('span', '', position));
      const select = element('select', '');
      select.setAttribute('aria-label', `${position} hobby display`);
      select.dataset.wallSlot = slot;
      select.append(new Option('Leave empty', ''), ...HOBBY_COURSES.map((hobby) => new Option(hobby.name, hobby.id)));
      select.value = current?.id ?? '';
      cell.append(select);
      if (current) cell.append(element('small', 'cabin-wall-artifact', current.artifact));
      grid.append(cell);
    }
    group.append(grid);
    return group;
  }

  const renderPage = { skills, wardrobe, cats, wall };
  function render() {
    const scroll = content.scrollTop;
    view = cabinView(state);
    day.textContent = `Day ${state.day}`;
    for (const [id, control] of tabs) control.setAttribute('aria-pressed', String(id === page));
    content.replaceChildren(renderPage[page]());
    content.scrollTop = scroll;
  }

  function apply(action, value, slot) {
    const message = changeCabin(state, action, value, slot);
    if (!message) return false;
    walkingOverview = false;
    lastAction = { type: action, cat: value, at: performance.now() / 1000 };
    const saved = onChange();
    render();
    feedback.textContent = message + (saved === false ? ' This change is saved for this session only.' : '');
    return true;
  }

  navigation.addEventListener('click', (event) => {
    const control = event.target.closest('[data-action="page"]');
    if (!control || page === control.dataset.value && !walkingOverview) return;
    walkingOverview = false;
    page = control.dataset.value;
    content.scrollTop = 0;
    feedback.textContent = '';
    render();
  });
  content.addEventListener('click', (event) => {
    const control = event.target.closest('button[data-action]');
    if (!control || !apply(control.dataset.action, control.dataset.value)) return;
    const replacement = [...content.querySelectorAll('button')].find((item) =>
      item.dataset.action === control.dataset.action && item.dataset.value === control.dataset.value && !item.disabled);
    (replacement ?? feedback).focus({ preventScroll: true });
  });
  content.addEventListener('change', (event) => {
    const select = event.target.closest('select[data-wall-slot]');
    if (!select) return;
    const slot = Number(select.dataset.wallSlot);
    if (apply('wall', select.value, slot)) content.querySelectorAll('select')[slot]?.focus({ preventScroll: true });
  });
  dialog.addEventListener('keydown', (event) => {
    if (!dialog.open || !room || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || nativeKeys(event.target)) return;
    if (movementKeys.has(event.code)) {
      event.preventDefault();
      heldKeys.add(event.code);
    } else if (runKeys.has(event.code)) {
      heldKeys.add(event.code);
    }
  });
  dialog.addEventListener('focusin', (event) => {
    if (nativeKeys(event.target)) heldKeys.clear();
  });
  window.addEventListener('keyup', (event) => heldKeys.delete(event.code));
  window.addEventListener('blur', () => heldKeys.clear());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) heldKeys.clear();
  });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    heldKeys.clear();
    if (focusBefore?.isConnected && !focusBefore.hidden) focusBefore.focus({ preventScroll: true });
  });
  const resize = () => { if (dialog.open) room?.resize(); };
  new ResizeObserver(resize).observe(canvas);

  return {
    dialog,
    open(trigger) {
      if (dialog.open) return;
      focusBefore = trigger;
      page = 'skills';
      walkingOverview = false;
      heldKeys.clear();
      feedback.textContent = '';
      content.scrollTop = 0;
      render();
      dialog.showModal();
      if (!room && roomError.hidden) {
        try { room = createCabinRoom(canvas); }
        catch {
          roomError.hidden = false;
          walkHint.hidden = true;
        }
      }
      room?.resetWalk();
      resize();
      lastTime = 0;
      tabs.get(page).focus({ preventScroll: true });
    },
    render(now) {
      if (!dialog.open || !room) return;
      const time = now / 1000;
      const dt = lastTime ? Math.min(.05, time - lastTime) : 0;
      const across = Number(heldKeys.has('KeyD') || heldKeys.has('ArrowRight')) - Number(heldKeys.has('KeyA') || heldKeys.has('ArrowLeft'));
      const forward = Number(heldKeys.has('KeyW') || heldKeys.has('ArrowUp')) - Number(heldKeys.has('KeyS') || heldKeys.has('ArrowDown'));
      const running = heldKeys.has('ShiftLeft') || heldKeys.has('ShiftRight');
      if (across || forward) walkingOverview = true;
      try { room.update({ ...view, tab: walkingOverview ? 'walk' : page, movement: { across, forward, running }, time, dt, lastAction }); }
      catch {
        room = null;
        roomError.hidden = false;
        walkHint.hidden = true;
        heldKeys.clear();
      }
      lastTime = time;
    },
  };
}
