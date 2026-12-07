import { createCounter } from './counter.js';
import { ITEMS, RECIPES, getGuests, askOrder, chatGuest, replyGuest, startCooking, completeCooking,
  serveOrder, skillAvailable } from './game.js';

export function connectRestaurant(state, { sync, notify, text }) {
  const dialog = document.getElementById('counter');
  const canvas = document.getElementById('counter-world');
  const body = document.getElementById('counter-body');
  const feedback = document.getElementById('counter-feedback');
  const jobView = document.getElementById('counter-job');
  const jobName = document.getElementById('counter-job-name');
  const jobTime = document.getElementById('counter-time');
  const progress = document.getElementById('counter-progress');
  const step = document.getElementById('counter-step');
  const closeButton = document.getElementById('close-counter');
  const viewLabel = document.getElementById('counter-view-label');
  let station;
  let selectedId;
  let sceneGuest;
  let pointer;
  let arrivalCount = 0;
  let lastTick = -Infinity;
  let origin;

  const action = (label, verb, value = '', primary = false, disabled = false, attributes = '') =>
    '<button type="button" class="' + (primary ? 'primary' : 'secondary') + '" data-counter-action="' +
    verb + '" data-value="' + text(value) + '"' + (disabled ? ' disabled' : '') + ' ' + attributes + '>' +
    text(label) + '</button>';
  const requirements = (recipe, ids = Object.keys(recipe.ingredients)) =>
    ids.map((id) => ITEMS[id].name + ' × ' + recipe.ingredients[id]).join(', ');
  const missing = (recipe) => Object.keys(recipe.ingredients).filter((id) => state.stock[id] < recipe.ingredients[id]);
  const guestsNow = (now) => getGuests(state, now).filter(({ arrived }) => arrived);
  const canServe = (guest) => guest.asked && !guest.served && state.dishes[guest.recipeId] > 0;

  function guestStatus(guest) {
    if (guest.served) return 'Served';
    if (!guest.asked) return 'Order needed';
    if (canServe(guest)) return 'Ready to serve';
    if (state.cooking?.recipeId === guest.recipeId) return 'Cooking';
    return 'To cook';
  }

  function guestCard(guest) {
    const recipe = RECIPES[guest.recipeId];
    const line = guest.served ? guest.thanks : guest.asked ? guest.orderLine : guest.greeting;
    let order = '';
    let controls = guest.conversation ? '' : action(guest.dialogueHistory.length ? 'Keep chatting' : 'Chat', 'chat', guest.id);
    if (!guest.served) {
      if (!guest.asked) {
        controls = action('Ask for order', 'ask', guest.id, true) + controls;
      } else {
        order = '<p>Ingredients: ' + text(requirements(recipe)) + '</p>';
        const gaps = missing(recipe);
        if (state.dishes[guest.recipeId] > 0) {
          controls = action('Serve · ' + recipe.price + ' shells', 'serve', guest.id, true) + controls;
        } else if (state.cooking?.recipeId !== recipe.id) {
          if (gaps.length) order += '<p>Missing: ' + text(gaps.map((id) =>
            ITEMS[id].name + ' × ' + (recipe.ingredients[id] - state.stock[id])).join(', ')) + '</p>';
          controls = action('Cook ' + recipe.name + ' · ' + Math.ceil(recipe.duration / 1000) + ' sec',
            'cook', recipe.id, true, gaps.length > 0 || Boolean(state.cooking)) + controls;
        }
      }
    }
    return '<article class="counter-order"><h3>' + text(guest.name) + '</h3><p class="guest-line">“' +
      text(line) + '”</p>' + order + '<div class="panel-bottom-buttons">' + controls + '</div>' +
      conversationContent(guest) + '</article>';
  }

  function conversationContent(guest) {
    const active = guest.conversation;
    const history = guest.dialogueHistory;
    if (!active && !history.length) return '';
    const turnContent = ({ prompt, reply, followup }) =>
      '<p class="guest-line">' + text(prompt) + '</p><p class="reply-text"><strong>You</strong> ' +
      text(reply) + '</p><p class="guest-line">' + text(followup) + '</p>';
    const past = history.length > 1
      ? '<details><summary>Earlier chats (' + (history.length - 1) + ')</summary>' +
        history.slice(0, -1).reverse().map(turn => '<p><strong>Day ' + turn.day + '</strong></p>' +
          turnContent(turn)).join('') + '</details>'
      : '';
    const choices = active
      ? '<p class="guest-line" id="counter-conversation-prompt">' + text(active.prompt) +
        '</p><div class="choice-list" role="group" aria-labelledby="counter-conversation-prompt">' +
        active.choices.map(({ id, text: answer }) => action(answer, 'reply', guest.id + ':' + id)).join('') + '</div>'
      : '';
    return '<section class="counter-conversation" aria-label="Chat with ' + text(guest.name) + '">' +
      '<h4 class="section-caption">Chat</h4>' + past + (history.length ? turnContent(history.at(-1)) : '') +
      choices + '</section>';
  }

  function menu() {
    return '<section class="counter-menu"><h3>Today’s menu</h3><div class="rows">' + Object.values(RECIPES)
      .filter(({ id }) => skillAvailable(state, id))
      .map((recipe) => '<div class="action-row"><div><strong>' + text(recipe.name) + '</strong><p>' +
        text(requirements(recipe)) + ' · ' + (state.dishes[recipe.id] || 0) + ' prepared</p></div>' +
        action('Prep · ' + Math.ceil(recipe.duration / 1000) + ' sec', 'cook', recipe.id, false,
          Boolean(state.cooking) || missing(recipe).length > 0) + '</div>').join('') + '</div></section>';
  }

  function draw(now = Date.now()) {
    const before = document.activeElement?.dataset;
    const guests = guestsNow(now);
    arrivalCount = guests.length;
    sceneGuest = guests.find((guest) => guest.id === selectedId) || guests.find((guest) => !guest.served) || guests[0];
    selectedId = sceneGuest?.id;
    if (state.phase === 'evening') {
      const expected = getGuests(state, now).length;
      const queue = guests.map((guest) => {
        const current = guest.id === selectedId;
        return action(guest.name + ' · ' + guestStatus(guest), 'guest', guest.id, false, false,
          'aria-pressed="' + current + '"');
      }).join('');
      body.innerHTML = '<h3 class="counter-section-title">Dinner guests</h3><p>Arrived: ' + arrivalCount + ' / ' + expected +
        ' · Served: ' + state.served + ' · ' + state.dinnerEarned + ' shells</p>' +
        '<nav class="counter-queue" aria-label="Select a guest">' + queue + '</nav>' +
        (sceneGuest ? guestCard(sceneGuest) : '<p class="empty-note">The first guest is on the way.</p>');
    } else {
      body.innerHTML = '<h3 class="counter-section-title">Prep before opening</h3><p>The café opens at 18:30. Expected guests: ' +
        getGuests(state, now).length + '. Serve prepared dishes when guests order them.</p>' + menu();
    }
    if (before?.counterAction) {
      const same = [...body.querySelectorAll('button')].find((item) =>
        item.dataset.counterAction === before.counterAction && item.dataset.value === before.value && !item.disabled);
      if (same) same.focus({ preventScroll: true });
      else if (before.counterAction !== 'station') {
        const next = body.querySelector('.counter-order button:not(:disabled), .counter-menu button:not(:disabled), [aria-pressed="true"]');
        (next || closeButton).focus({ preventScroll: true });
      }
    }
    updateJob(now);
  }

  function showMessage(message = '', warning = false) {
    feedback.textContent = message;
    feedback.classList.toggle('warning', warning);
  }

  function updateJob(now) {
    const job = state.cooking;
    jobView.hidden = !job;
    if (!job) return;
    const recipe = RECIPES[job.recipeId];
    const remaining = Math.max(0, job.readyAt - now);
    const ratio = Math.min(1, Math.max(0, 1 - remaining / Math.max(1, job.readyAt - job.startedAt)));
    const current = recipe.steps[Math.min(recipe.steps.length - 1, Math.floor(ratio * recipe.steps.length))];
    const seconds = Math.ceil(remaining / 1000) + ' sec';
    if (jobName.textContent !== recipe.name) jobName.textContent = recipe.name;
    if (jobTime.textContent !== seconds) jobTime.textContent = seconds;
    if (step.textContent !== current) step.textContent = current;
    progress.value = ratio;
  }

  function tick(now = Date.now()) {
    if (state.cooking && now >= state.cooking.readyAt) {
      const result = completeCooking(state, now);
      if (result.ok) {
        sync();
        if (dialog.open) {
          showMessage(result.message);
          draw(now);
        } else {
          notify(result.message);
        }
      }
    }
    if (!dialog.open) return;
    if (arrivalCount !== guestsNow(now).length) draw(now);
    updateJob(now);
  }

  function open(focusOrigin) {
    if (dialog.open) return;
    origin = focusOrigin;
    selectedId = null;
    sceneGuest = null;
    showMessage();
    document.getElementById('counter-title').textContent = state.phase === 'evening' ? 'Café Counter' : 'Post Office Kitchen';
    viewLabel.textContent = 'Drag to look around · Select a guest or the stove';
    dialog.showModal();
    if (!station) {
      try {
        station = createCounter(canvas);
      } catch (error) {
        console.error(error);
        viewLabel.textContent = 'The 3D kitchen could not load. You can complete orders using the controls on the right.';
      }
    }
    station?.resize();
    draw();
    tick();
    closeButton.focus({ preventScroll: true });
  }

  function render(timestamp) {
    if (timestamp - lastTick >= 140) {
      tick();
      lastTick = timestamp;
    }
    if (!dialog.open) return;
    const seat = sceneGuest ? (sceneGuest.seat + (state.day - 1) * 3) % 8 : undefined;
    station?.render(timestamp / 1000, {
      seat, cooking: state.cooking, readyDish: sceneGuest && canServe(sceneGuest),
      weather: state.forecast.weather, phase: state.phase,
    });
  }

  function perform(verb, value) {
    const now = Date.now();
    tick(now);
    if (verb === 'guest') {
      selectedId = value;
      showMessage();
      draw(now);
      return;
    }
    const operations = { ask: askOrder, chat: chatGuest, cook: startCooking, serve: serveOrder };
    const operation = verb === 'reply' ? replyGuest : operations[verb];
    if (!operation) return;
    const result = verb === 'reply' ? operation(state, ...value.split(':'), now) : operation(state, value, now);
    if (result.ok) {
      sync();
      draw(now);
      if (verb === 'chat') body.querySelector('[data-counter-action="reply"]')?.focus({ preventScroll: true });
    }
    showMessage(result.ok && (verb === 'chat' || verb === 'reply') ? '' : result.message, !result.ok);
  }

  function focusStation() {
    if (state.cooking) {
      jobView.scrollIntoView({ block: 'nearest' });
      return;
    }
    const control = body.querySelector('[data-counter-action="cook"]:not(:disabled), [data-counter-action="ask"], [data-counter-action="serve"]');
    if (control) control.focus();
    else if (state.phase === 'evening') showMessage('Guest orders appear on the right.');
  }

  dialog.addEventListener('click', (event) => {
    const control = event.target.closest('[data-counter-action]');
    if (!control) return;
    if (control.dataset.counterAction === 'station') focusStation();
    else perform(control.dataset.counterAction, control.dataset.value);
  });
  closeButton.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    pointer = null;
    if (origin?.isConnected && !origin.hidden) origin.focus({ preventScroll: true });
  });
  window.addEventListener('resize', () => { if (dialog.open) station?.resize(); });
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    pointer = { x: event.clientX, y: event.clientY, moved: false };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!pointer) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    if (!pointer.moved && Math.hypot(dx, dy) < 4) return;
    station?.look(dx, dy);
    pointer = { x: event.clientX, y: event.clientY, moved: true };
  });
  canvas.addEventListener('pointerup', (event) => {
    if (!pointer || pointer.moved) return;
    const target = station?.pick(event.clientX, event.clientY);
    if (target === 'guest' && sceneGuest) perform(sceneGuest.asked ? 'chat' : 'ask', sceneGuest.id);
    if (target === 'meal' && sceneGuest) perform('serve', sceneGuest.id);
    if (target === 'prep' || target === 'stove') {
      const cookButton = body.querySelector('[data-counter-action="cook"]:not(:disabled)');
      if (target === 'stove' && sceneGuest && cookButton) perform('cook', cookButton.dataset.value);
      else focusStation();
    }
  });
  canvas.addEventListener('lostpointercapture', () => { pointer = null; });
  return { dialog, open, render };
}
