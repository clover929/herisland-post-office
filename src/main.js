import { createWorld } from './world.js';
import { createIslandMap, REGION_NAMES } from './island-map.js';
import { connectArrival } from './arrival.js';
import { connectGameSound } from './game-sound.js';
import { connectRestaurant } from './restaurant.js';
import { connectHobbies, hobbySummary } from './hobbies.js';
import { connectHobbyContests, contestsJob } from './hobby-contests.js';
import { connectOutdoorSession } from './outdoor-session.js';
import { connectDiary } from './diary.js';
import { connectCabin } from './cabin.js';
import { OUTDOORS, outdoorProgress, outdoorConversation, chooseTraining, takeLesson } from './outdoors.js';
import { rollRanchDay, visitCoop, ranchStatus, ranchTrades, runRanchAction } from './ranch.js';
import { HALL_PROFILES, fameLetter } from './hall-of-fame.js';
import {
  ITEMS, RECIPES, TRADES, loadGame, saveGame, getForecast, getLetters, markLetter, forage,
  forageStatus, buy, shopRemaining, trade, fish, advance, guestCount, salary, markFamePractice, getStockBatches, completeLakeFishing,
} from './game.js';

const $ = (id) => document.getElementById(id);
const worldCanvas = $('world');
const state = loadGame();
const dialog = $('panel');
const panelBody = $('panel-body');
const panelFeedback = $('panel-feedback');
const mapCanvas = $('map');
const lakeGuide = $('lake-guide');
const lakeTime = $('lake-time');
const lakeProgress = $('lake-progress');
const keys = new Set();
rollRanchDay(state);
const modals = { sync: syncState, notify: toast, text };
const restaurant = connectRestaurant(state, modals);
const hobbies = connectHobbies(state, modals);
const outdoor = connectOutdoorSession(state, modals);
const contests = connectHobbyContests(state, modals);
const sound = connectGameSound();
const cabin = connectCabin($('cabin'), state, () => {
  frame.outfit = state.cabin.outfit;
  return persist();
});
const diaryDialog = $('diary');
const diary = connectDiary({ dialog: diaryDialog, getDay: () => state.day, getJournalContent: journalContent });
const arrival = connectArrival({
  hasSave: Boolean(state.position),
  prepareWorld: runWorld,
  enableAudio: sound.unlock,
  setCinematic(active) {
    $('game-shell').toggleAttribute('data-cinematic', active);
    world?.resize();
  },
  entered() { if (contestsJob(state)) contests.open(); },
});
const activityOpen = () => arrival.active || diaryDialog.open || cabin.dialog.open || restaurant.dialog.open || hobbies.dialog.open || outdoor.dialog.open || contests.dialog.open;
const frame = {
  x: Number.isFinite(state.position?.x) ? state.position.x : 0,
  z: Number.isFinite(state.position?.z) ? state.position.z : 7,
  heading: Number.isFinite(state.position?.heading) ? state.position.heading : Math.PI,
  moving: false,
  running: false,
  sailing: state.position?.sailing === true,
  outfit: state.cabin.outfit,
  camera: { yaw: 0, pitch: .40 },
  phase: state.phase,
  weather: state.forecast.weather,
  tide: state.forecast.tide,
  used: Object.keys(state.used),
  day: state.day,
  orchardHarvests: state.orchardHarvests,
  herding: null,
  lakeFishing: null,
  contest: null,
  dt: 0,
  time: 0,
};

const dayPlan = {
  morning: { name: 'Morning', time: '08:00', icon: 'leaf', title: 'Forage around the island', next: 'Start the afternoon' },
  afternoon: { name: 'Afternoon', time: '14:00', icon: 'mail', title: 'Pick up mail at the post office', next: 'Start the evening' },
  evening: { name: 'Evening', time: '18:30', icon: 'dinner', title: 'Cook dinner for the guests', next: 'End the day' },
};

let world;
let islandMap;
let forecastDate = 'today';
let panelType = null;
let panelTab = null;
let selectedLetter = null;
let selectedProfile = null;
let practiceLetter = false;
let practiceComplete = false;
let hallQuery = '';
let speakingWith = null;
let dialogueIndex = 0;
let trainingView = false;
let trainingLine = '';
let hostLine = '';
let focusedBeforePanel = null;
let latestStory = null;
let activePoint = null;
let dragging = null;

function icon(name) {
  return '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
}

function text(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function persist() {
  state.position = { x: frame.x, z: frame.z, sailing: frame.sailing, heading: frame.heading };
  return saveGame(state);
}

function syncState() {
  frame.phase = state.phase;
  frame.weather = state.forecast.weather;
  frame.tide = state.forecast.tide;
  frame.used = Object.keys(state.used);
  frame.day = state.day;
  frame.orchardHarvests = state.orchardHarvests;
  syncHerd();
  if (!frame.sailing && world?.inCoop(frame.x, frame.z)) visitCoop(state);
  updateHud();
  updateLocation();
  persist();
}

function toast(message, warning = false) {
  if (!message) return;
  const note = document.createElement('div');
  note.className = 'toast' + (warning ? ' warning' : '');
  note.textContent = message;
  $('toast-area').replaceChildren(note);
  window.setTimeout(() => note.remove(), 3400);
}

function forecastDescription(forecast) {
  const weather = forecast.weather === 'sunny' ? 'Expect more mail on sunny days and fewer finds in the woods and on the beach.' : 'More guests come on rainy evenings. Plan ahead in the kitchen.';
  const tide = forecast.tide === 'low' ? 'Look for more clams at low tide.' : 'High tide covers the outer flats.';
  return weather + tide;
}

function updateForecast() {
  const forecast = forecastDate === 'today' ? getForecast(state) : state.nextForecast;
  $('weather').textContent = forecast.weather === 'sunny' ? 'Sunny' : 'Rainy';
  $('weather-icon').setAttribute('href', forecast.weather === 'sunny' ? '#i-sun' : '#i-rain');
  $('tide').textContent = forecast.tide === 'low' ? 'Low tide' : 'High tide';
  $('forecast-note').textContent = forecastDescription(forecast);
  for (const button of $('forecast-tabs').querySelectorAll('button')) {
    const selected = button.dataset.forecast === forecastDate;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', selected);
  }
}

function updateHud() {
  const phase = dayPlan[state.phase];
  $('day-label').textContent = 'Day ' + state.day;
  $('clock-label').textContent = phase.time;
  $('clock-icon').setAttribute('href', state.phase === 'evening' ? '#i-moon' : '#i-sun');
  $('coins').textContent = state.coins;
  $('itinerary-progress').textContent = phase.name;
  $('task-icon').setAttribute('href', '#i-' + phase.icon);
  $('task-heading').textContent = phase.title;
  $('advance-text').textContent = phase.next;
  for (const step of $('phase-strip').children) step.classList.toggle('active', step.dataset.phase === state.phase);
  const descriptions = {
    morning: 'Pick fruit at Hillside Orchard or fish at Stillwater Lake. Look for matsutake under the pines on Pinecrest Mountain.',
    afternoon: 'Answered ' + Object.keys(state.letters).length + ' / ' + getLetters(state).length + ' letters. You earn 2 shells for each reply.',
    evening: 'Served ' + state.served + ' / ' + guestCount(state) + ' guests. The kitchen and café are in the post office.',
  };
  $('task-description').textContent = descriptions[state.phase];
  updateForecast();
}

const pointRadius = { post: 6.2, shop: 4.3, dock: 5, forage: 2.65, fish: 5.15, npc: 3.25,
  ranch: 3.25, coop: 3.25, chicken: 1.68, herd: 2.5, hobbies: 3.25, home: 2.75 };
const rangeFor = (point) => point.radius ?? pointRadius[point.type];
const pointDistance = (point) => Math.hypot(frame.x - point.x, frame.z - point.z);

function syncHerd() {
  const ranch = ranchStatus(state);
  frame.herding = ranch.nextId ? { nextId: ranch.nextId, completed: ranch.stops, x: frame.x, z: frame.z } : null;
}

function seaTarget() {
  if (!world || !frame.sailing) return null;
  let match = null;
  for (const point of world.points) {
    if (point.type !== 'fish' || point.mode === 'shore' || state.used[point.id]) continue;
    if (!match || pointDistance(point) < pointDistance(match)) match = point;
  }
  return match;
}

function nearbyPoint() {
  if (!world) return null;
  let closest = Infinity;
  let match = null;
  for (const point of world.points) {
    const { type } = point;
    const offshore = type === 'fish' && point.mode !== 'shore';
    if (frame.sailing && !offshore && type !== 'dock' || !frame.sailing && offshore) continue;
    if ((type === 'chicken' || point.coop) && !world.inCoop(frame.x, frame.z)) continue;
    if (type === 'forage' && point.area !== 'orchard' && !forageStatus(state, point).ok) continue;
    if ((type === 'fish' || type === 'chicken') && state.used[point.id]) continue;
    if (type === 'herd' && point.id !== frame.herding?.nextId) continue;
    const distance = pointDistance(point);
    if (distance <= rangeFor(point) && distance < closest) {
      match = point;
      closest = distance;
    }
  }
  return match;
}

function region() {
  const { x, z } = world?.playerMapPose ?? frame;
  const place = (kind, location) => ({ title: REGION_NAMES[kind], location });
  const distance = (point) => Math.hypot(x - point.x, z - point.z);
  if (frame.sailing) return place('sea', 'Aboard the sailboat');
  const nearHome = world?.points.find((point) => point.type === 'home' && distance(point) < 3.2);
  if (nearHome) return place('town', nearHome.name);
  if (x > 12 && z > 4) return place('harbor', 'Harbor');
  if (world?.inCoop(x, z)) return place('ranch', 'Shanshan’s Chicken Coop');
  const nearbyHobby = world?.points.find((point) => point.type === 'hobbies' && distance(point) < 2.8);
  if (nearbyHobby) return place('town', nearbyHobby.name);
  const orchard = world?.orchardRegion?.(x, z);
  if (orchard) return place('orchard', orchard);
  if (world?.inPasture(x, z)) return place('ranch', 'Sheep meadow');
  const ranchHouse = world?.points.find((point) => point.type === 'ranch' && distance(point) < 5);
  if (ranchHouse) return place('ranch', 'By the Shepherd’s Cottage');
  if (world?.inSports?.(x, z)) {
    const stage = world.points.find((point) => point.type === 'contest');
    return place('sports', stage && distance(stage) < 5 ? 'By the Outdoor Stage' : 'North of Pinecrest Mountain');
  }
  if (z < -59) return place('mountain', 'Mountain trail');
  if (x < -5 && z > 11) return place('beach', 'Sandy shore');
  if (z < -37 && x < -38) return place('cliff', 'West coast cliffs');
  if (z < -46 && x < -25) return place('hill', 'Hillside trail');
  if (x < -25 && Math.hypot(x + 31, z + 43) < 7) return place('waterfall', 'By the falls');
  if (x < -11 && Math.hypot(x + 20, z + 41) < 15) return place('lake', 'Lakeshore');
  if (x >= -11 && z < -30) return place('river', 'Riverbank');
  if (z < -21 && z > -31 && x > -19 && x < -5) return place('garden', 'By the garden');
  if (z < -8 && x < -5) return place('forest', 'Woodland');
  if (x < -8 && z < 5) return place('town', 'By the General Store');
  return place('town', Math.hypot(x, z - 1) < 8 ? 'By the post office' : 'Town center');
}

function updateRegionLabels() {
  const area = region();
  for (const [id, label] of [
    ['region-heading', area.title],
    ['region-name', area.location === 'By the post office' ? 'Island Post Office' : area.location],
    ['map-location', `You are in ${area.title}`],
  ]) {
    const node = $(id);
    if (node.textContent !== label) node.textContent = label;
  }
}

function updateLocation() {
  activePoint = nearbyPoint();
  $('interact').hidden = !activePoint;
  if (activePoint) {
    const point = activePoint;
    const labels = {
      post: 'Enter the post office', shop: 'Enter the store', dock: frame.sailing ? 'Go ashore' : 'Pier · Sail out to fish',
      forage: 'Gather ' + (ITEMS[point.item]?.name || ''), fish: 'Cast your line',
      npc: 'Talk to ' + point.name,
    };
    const nestLocked = point.coop && !ranchStatus(state).permission;
    const days = point.area === 'orchard' ? forageStatus(state, point).days : 0;
    const orchardAction = point.area === 'orchard' ? (days ?
      ITEMS[point.item].name + ' · ' + days + ' days to ripen' : 'Pick ' + ITEMS[point.item].name) : '';
    $('interact-text').textContent = nestLocked ? 'Ask Shanshan about gathering eggs' :
      orchardAction || point.action || labels[point.type] || point.name;
  }
  updateActivityGuides();
}

function updateActivityGuides() {
  const guide = $('sailing-guide');
  guide.hidden = !frame.sailing;
  if (frame.sailing) {
    const target = seaTarget();
    const distance = target ? pointDistance(target) : Infinity;
    const ready = target && distance <= rangeFor(target);
    $('sailing-fish').disabled = !ready;
    $('sailing-course').textContent = target ?
      (ready ? target.name + ' · Ready to cast' : `Sail ${bearingTo(target)} to ${target.name} · ${Math.ceil(distance)} m`) :
      'You’ve fished at every sea spot today. You can return to the pier.';
  }
  const next = frame.herding && world?.points.find(({ id }) => id === frame.herding.nextId);
  const herd = $('herding-guide');
  herd.hidden = !next;
  if (next) {
    const distance = pointDistance(next);
    const guidance = distance <= rangeFor(next) ? '' : ` · ${bearingTo(next)} ${Math.ceil(distance)} m`;
    herd.textContent = `Herding ${frame.herding.completed}/3 · Next stop ${next.name}${guidance}`;
  }
}

function bearingTo(target) {
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const angle = Math.atan2(target.x - frame.x, frame.z - target.z);
  return directions[(Math.round(angle * 4 / Math.PI) + 8) % 8];
}

function updateLakeFishing(now = Date.now()) {
  const job = state.lakeFishing;
  if (!job) {
    lakeGuide.hidden = true;
    frame.lakeFishing = null;
    return;
  }
  if (now >= job.readyAt) {
    const result = completeLakeFishing(state, now);
    if (result.ok) {
      frame.lakeFishing = null;
      lakeGuide.hidden = true;
      apply(result);
    }
    return;
  }
  const progress = Math.max(0, Math.min(1, (now - job.startedAt) / (job.readyAt - job.startedAt)));
  frame.lakeFishing = { pointId: job.pointId, progress };
  lakeGuide.hidden = false;
  const countdown = Math.ceil((job.readyAt - now) / 1000) + ' sec';
  if (lakeTime.textContent !== countdown) lakeTime.textContent = countdown;
  lakeProgress.value = progress;
}

function button(label, action, value = '', primary = false, disabled = false) {
  return '<button type="button" class="' + (primary ? 'primary' : 'secondary') + '" data-action="' +
    text(action) + '" data-value="' + text(value) + '"' + (disabled ? ' disabled' : '') + '>' + text(label) + '</button>';
}

function row(title, detail, operation) {
  return '<div class="action-row"><div><h3>' + text(title) + '</h3><p>' + text(detail) + '</p></div>' + operation + '</div>';
}

function quantity(value) {
  return '<span class="quantity">× ' + text(value || 0) + '</span>';
}

function ingredients(list) {
  return Object.entries(list).map(([id, count]) => ITEMS[id].name + ' × ' + count).join(', ');
}

function canAfford(list) {
  return Object.entries(list).every(([id, count]) => state.stock[id] >= count);
}

function tabs(options, active) {
  return '<div class="tabbar" aria-label="Panel options">' + options.map(([id, label]) =>
    '<button type="button" data-action="tab" data-value="' + id + '" aria-pressed="' + (id === active) +
      '" class="' + (id === active ? 'active' : '') + '">' + label + '</button>').join('') + '</div>';
}

function bagContent() {
  const inventory = Object.entries(ITEMS).map(([id, item]) => {
    const expiry = getStockBatches(state, id).map(({ quantity: portions, expiresDay }) =>
      `${portions} ${portions === 1 ? 'portion' : 'portions'} · Expires at dawn on Day ${expiresDay}`).join(' · ');
    return row(item.name, expiry || '0 portions · Keeps up to two days', quantity(state.stock[id]));
  }).join('');
  const prepared = Object.entries(RECIPES).filter(([id]) => state.dishes[id] > 0).map(([id, recipe]) =>
    row(recipe.name, 'Post Office Café', quantity(state.dishes[id]))).join('');
  return '<p class="panel-intro">Use ingredients on the day you get them or the next day. The oldest portions are used first.</p><div class="compact-grid">' + inventory + '</div><h3 class="section-caption">Prepared dishes</h3><div class="rows">' +
    (prepared || '<p class="empty-note">Prep food in the post office kitchen.</p>') + '</div>';
}

function journalContent(tab) {
  if (tab === 'ranch') {
    const ranch = ranchStatus(state);
    const last = ranch.lastCoopDay === null ? 'No coop visits yet' : 'Last visit on Day ' + ranch.lastCoopDay;
    return '<div class="rows">' +
      row('Pasture XP', 'Herding sessions ' + ranch.flocks + ' · Eggs collected ' + ranch.eggs + ' · Chickens checked out ' + ranch.chickens,
        quantity(ranch.experience)) +
      row('Coop movement speed +' + ranch.bonus + '%', last + '. Each practice adds 5%, up to 50%. The bonus drops by 10% for every two full days away.', '') +
      row('Today’s herding', ranch.tending ? 'Visited ' + ranch.stops + ' / 3 markers' :
        ranch.stops === ranch.totalStops ? 'The sheep are back in the pen' : 'Ask Ahe the shepherd to take the flock out', '') + '</div>';
  }
  if (tab === 'training') {
    const programs = Object.entries(OUTDOORS).map(([id, course]) => {
      const progress = outdoorProgress(state, id);
      const streak = progress.day >= state.day - 1 ? progress.streak : 0;
      return row(course.name, (progress.invited ? 'Invited' : 'Consecutive chats ' + streak + ' / 3 days') +
        ' · Lessons ' + progress.lessons + ' / 5 · Outings ' + progress.outings, '');
    });
    const interests = hobbySummary(state).filter(({ progress }) => progress > 0)
      .map(({ name, progress, metProfessor }) => row(name, progress + ' / 100 XP' + (metProfessor ? ' · Met the professor' : ''), ''));
    return '<div class="rows">' + [...programs, ...interests].join('') + '</div>';
  }
  if (!state.journal.length && !state.lastDay) {
    return '<p class="empty-note">Find your stories from land and sea here, along with a record of your last day at work.</p>';
  }
  const stories = state.journal.slice().reverse().map((entry) =>
    '<article class="letter-paper"><div class="journal-day">Day ' + text(entry.day) + ' · ' + text(entry.category || 'Sea discovery') + '</div><h3>' +
    text(entry.title) + '</h3><p>' + text(entry.body) + '</p></article>').join('');
  const past = state.lastDay ? '<h3 class="section-caption">Last day on the island</h3><p>' +
    text(daySummary(state.lastDay)) + '</p>' : '';
  return stories + past;
}

function shopContent() {
  const selected = tabs([['buy', 'Buy ingredients'], ['trade', 'Barter']], panelTab);
  if (panelTab === 'trade') {
    return selected + '<p class="panel-intro">Trade ingredients you’ve gathered for rice.</p><div class="rows">' +
      Object.values(TRADES).map((offer) => row(ingredients(offer.give) + ' for ' + ingredients(offer.receive),
        'In your bag: ' + ingredients(Object.fromEntries(Object.keys(offer.give).map((id) => [id, state.stock[id]]))),
        button('Trade', 'trade', offer.id, false, !canAfford(offer.give)))).join('') + '</div>';
  }
  return selected + '<p class="panel-intro">You have ' + state.coins + ' shells. Stock is replenished daily.</p><div class="rows">' +
    Object.entries(ITEMS).map(([id, item]) => {
      const remaining = shopRemaining(state, id);
      return row(item.name, 'In stock: ' + remaining + ' · In your bag: ' + state.stock[id],
        button(item.price + ' shells · Buy', 'buy', id, false, !remaining || state.coins < item.price));
    }).join('') + '</div>';
}

function mailContent() {
  if (state.phase !== 'afternoon') {
    return '<p class="empty-note">' + (state.phase === 'morning' ? 'Mail arrives in the afternoon. You can prep food in the kitchen in the meantime.' :
      'The post office has closed for the day. The café is serving dinner.') + '</p>';
  }
  const letters = getLetters(state);
  const letter = letters.find(({ id }) => id === selectedLetter);
  if (!letter) {
    return '<p class="panel-intro">Today’s letters: ' + letters.length + ' · Earned: ' + salary(state) +
      ' shells</p><div class="rows">' + letters.map((entry) => row(entry.title,
        entry.sender + ' · ' + (entry.type === 'daily' ? 'Island mail' : 'Hall of Fame letter') +
        (state.letters[entry.id] ? ' · Answered' : ''), button('Read', 'read-letter', entry.id))).join('') + '</div>';
  }
  const recorded = state.letters[letter.id];
  const isFamous = letter.type === 'famous';
  const letterTop = button('Back to inbox', 'letter-list') + '<article class="letter-paper"><div class="letter-header">' +
    text(letter.sender) + ' · ' + (isFamous ? 'Hall of Fame letter' : 'Island mail') + '</div><h3>' + text(letter.title) +
    '</h3><p>' + text(letter.body) + '</p></article>';
  if (recorded) {
    const response = isFamous ? '<p class="reply-text">' + text(letter.fact) + '</p>' +
      profileLinks(letter) : '<p class="reply-text">Your reply: ' + text(recorded) + '</p>';
    return letterTop + response;
  }
  if (isFamous) return letterTop + famousChoices(letter, 'reply');
  return letterTop + '<p class="letter-question">How would you like to reply?</p><div class="choice-list">' +
    letter.replies.map((choice) => button(choice, 'reply', choice)).join('') + '</div>';
}

function profileLinks(profile) {
  const links = profile.sources || [{ url: profile.source, label: profile.sourceLabel }];
  return '<div class="hall-links">' + links.map(({ url, label }) =>
    '<a href="' + text(url) + '" target="_blank" rel="noopener noreferrer">' + text(label || 'Source') + '</a>'
  ).join('') + '</div>';
}

function famousChoices(letter, action) {
  return '<p class="letter-question">' + text(letter.question) + '</p><div class="choice-list">' +
    letter.choices.map((choice) => button(choice, action, choice)).join('') + '</div>' +
    '<div class="panel-bottom-buttons">' + button('Ask for a clue', action, 'hint') +
    button('Reveal the recipient', action, 'reveal') + '</div>';
}

function hallContent() {
  const profile = HALL_PROFILES.find(({ slug }) => slug === selectedProfile);
  if (profile) {
    const back = button('Back to Hall of Fame', 'hall-list');
    if (!practiceLetter) {
      return back + '<article class="letter-paper"><div class="letter-header">' + text(profile.field) +
        '</div><h3>' + text(profile.name) + '</h3><p>' + text(profile.bio) + '</p>' +
        profileLinks(profile) + '</article>' + button('Read a letter addressed to her', 'hall-practice', profile.slug, true);
    }
    const letter = fameLetter(profile);
    return back + '<article class="letter-paper"><div class="letter-header">' + text(letter.sender) +
      ' · Hall of Fame letter</div><h3>' + text(letter.title) + '</h3><p>' + text(letter.body) + '</p></article>' +
      (practiceComplete ? '<p class="reply-text">' + text(letter.fact) + '</p>' + profileLinks(letter) :
        famousChoices(letter, 'practice-reply'));
  }

  const count = Object.keys(state.fameArchive).length;
  return '<p class="panel-intro">' + HALL_PROFILES.length + ' women · ' + count +
    ' letters read. Browse the profiles or draw an unread letter.</p><input id="hall-search" class="hall-search" type="search" ' +
    'aria-label="Search by name, field, or occupation" placeholder="Search by name, field, or occupation" value="' + text(hallQuery) + '">' +
    '<div class="panel-intro">' + button('Draw an unread letter', 'hall-draw', '', true, count >= HALL_PROFILES.length) +
    '</div><div id="hall-results" class="hall-list">' + hallResults() + '</div>';
}

function hallSearchText(value) {
  return value.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '')
    .replaceAll('ł', 'l').replaceAll('ø', 'o').replace(/['’]/g, '')
    .replace(/[\s-]+/g, ' ').trim();
}

function hallResults() {
  const query = hallSearchText(hallQuery);
  return HALL_PROFILES.filter((profile) => [profile.name, profile.slug, profile.field, profile.occupation]
    .some((value) => hallSearchText(value).includes(query))).map((profile) =>
    '<button class="secondary hall-person" type="button" data-action="hall-profile" data-value="' +
    text(profile.slug) + '"><strong>' + text(profile.name) + '</strong><small>' + text(profile.field) +
    (state.fameArchive[profile.slug] ? ' · Letter read' : '') + '</small></button>'
  ).join('') || '<p class="empty-note">No matching profiles.</p>';
}

function kitchenContent() {
  return '<p class="panel-intro">You can prep food at the counter. Tonight’s expected guests: ' + guestCount(state) +
    '.</p><div class="panel-bottom-buttons">' + button('Open the counter', 'open-counter', '', true) + '</div>';
}

function dinnerContent() {
  if (state.phase !== 'evening') return '<p class="empty-note">The café opens at 18:30. Tonight’s expected guests: ' +
    guestCount(state) + '.</p>';
  return '<p class="panel-intro">Served ' + state.served + ' / ' + guestCount(state) +
    ' guests · Earned tonight: ' + state.dinnerEarned + ' shells</p><div class="panel-bottom-buttons">' +
    button('Open the counter', 'open-counter', '', true) + '</div>';
}

function daySummary(summary) {
  return 'Answered ' + summary.letters + ' letters and served ' + summary.served + ' / ' + summary.guests +
    ' dinner guests. Post office pay: ' + summary.salary + ' shells. Café earnings: ' + summary.dinnerEarned + ' shells.';
}

function dialogueCard(line) {
  return '<article class="letter-paper"><p>' + text(line) + '</p></article>';
}

function npcContent() {
  const course = OUTDOORS[speakingWith.id];
  if (!trainingView || !course) {
    return dialogueCard(speakingWith.dialog[dialogueIndex]) + '<div class="panel-bottom-buttons">' +
      (dialogueIndex + 1 < speakingWith.dialog.length ? button('Keep talking', 'npc-next', '', true) :
        button('Save to Field Notes', 'npc-finish', '', true)) + '</div>';
  }
  const progress = outdoorProgress(state, speakingWith.id);
  const line = trainingLine || (progress.accepted ?
    'Would you like to practice together again?' : course.invite);
  let action;
  if (!progress.accepted) action = button('Learn ' + course.name.toLowerCase(), 'outdoor-accept', '', true);
  else if (progress.lessons < course.lessons.length) {
    action = button('Practice together · ' + progress.lessons + ' / ' + course.lessons.length, 'outdoor-lesson', '', true);
  } else action = button('Go ' + course.name.toLowerCase(), 'outdoor-join', '', true);
  return dialogueCard(line) + '<div class="panel-bottom-buttons">' + button('Catch up', 'npc-smalltalk') +
    button('Maybe another time', 'close') + action + '</div>';
}

function ranchContent() {
  const ranch = ranchStatus(state);
  const options = ranchTrades.map(({ item, quantity: portions }) => row(
    'Trade ' + ITEMS[item].name + ' for cheese', portions + ' × ' + ITEMS[item].name + ' for 1 × Cheese',
    button('Trade', 'ranch-trade', item, false, ranch.trades >= 1 || state.stock[item] < portions)));
  return dialogueCard(hostLine || speakingWith.dialog[0]) +
    '<div class="panel-intro">' + button('Talk to Ahe', 'ranch-talk') + '</div><div class="rows">' +
    row('Tend the flock', ranch.tending ? 'Follow the three markers in order to guide the flock back to the pen.' :
      ranch.stops === ranch.totalStops ? 'The flock is back in the pen for today.' : 'Lead the sheep from the meadow to the watering spot, then back to the pen.',
    button(ranch.tending ? 'Return to the flock' : 'Start herding', ranch.tending ? 'close' : 'start-herd', '', true,
      ranch.stops >= ranch.totalStops)) + options.join('') +
    '</div><p class="section-caption">Cheese costs ' + ITEMS.cheese.price + ' shells at the General Store. Ahe trades one portion per day.</p>';
}

function coopContent() {
  const ranch = ranchStatus(state);
  return dialogueCard(hostLine || speakingWith.dialog[0]) +
    '<div class="panel-intro">' + button('Talk to Shanshan', 'ranch-talk') + '</div><div class="rows">' +
    row('Nesting boxes', ranch.permission ? 'You have permission to collect eggs today.' : 'Ask Shanshan for permission, then gather eggs from the nesting boxes.',
      button(ranch.permission ? 'Visit the nesting boxes' : 'Ask to collect eggs', ranch.permission ? 'close' : 'nest-permission', '', true)) +
    row('Check out chickens', ranch.pending.length + ' caught. Each costs ' + ranch.chickenPrice + ' shells. Approach a chicken and press E to catch it.',
      button(ranch.pending.length ? 'Pay ' + ranch.settlement + ' shells' : 'Check out',
        'settle-hens', '', false, !ranch.pending.length)) +
    '</div><p class="section-caption">Coop movement speed +' + ranch.bonus + '% · Pasture XP ' + ranch.experience + '</p>';
}

function renderPanel() {
  const titles = {
    bag: ['Your items', 'Bag'], shop: [REGION_NAMES.town, 'General Store'],
    post: [REGION_NAMES.town, 'Island Post Office'], dock: [REGION_NAMES.harbor, 'Sailing Pier'],
    day: ['Day ' + state.day + '', 'End of the day'], story: ['Sea discovery', latestStory?.title || 'Sea discovery'],
    npc: [region().title, speakingWith?.name || 'Islander'],
    ranch: ['Highland Pasture', speakingWith?.name || 'Shepherd’s Cottage'],
    coop: ['Shanshan’s Chicken Coop', speakingWith?.name || 'Coop owner'],
  };
  const [kicker, title] = titles[panelType];
  $('panel-kicker').textContent = kicker;
  $('panel-title').textContent = title;
  const previousButton = document.activeElement?.dataset;
  const post = () => tabs([['mail', 'Inbox'], ['hall', 'Women’s Hall of Fame'], ['kitchen', 'Kitchen'], ['dinner', 'Café']], panelTab) +
    { mail: mailContent, hall: hallContent, kitchen: kitchenContent, dinner: dinnerContent }[panelTab]();
  const dock = () => '<p>Sail with WASD. Press E when you reach a marked fishing spot. Return to the harbor to go ashore.</p>' +
    '<div class="panel-bottom-buttons">' + button(frame.sailing ? 'Go ashore' : 'Set sail to fish', 'sail', '', true) + '</div>';
  const day = () => '<p>' + text(daySummary({
    letters: Object.keys(state.letters).length, served: state.served, guests: guestCount(state),
    salary: salary(state), dinnerEarned: state.dinnerEarned,
  })) + '</p><div class="panel-bottom-buttons">' + button('Stay a little longer', 'close') +
    button('Start a new day', 'next-day', '', true) + '</div>';
  const story = () => '<div class="letter-paper"><p>' + text(latestStory?.body) +
    '</p></div><div class="panel-bottom-buttons">' + button('Save to Field Notes', 'close', '', true) + '</div>';
  panelBody.innerHTML = {
    bag: bagContent, shop: shopContent, post, dock, day, story,
    npc: npcContent, ranch: ranchContent, coop: coopContent,
  }[panelType]();
  if (previousButton?.action) {
    const same = [...panelBody.querySelectorAll('button')].find((candidate) =>
      candidate.dataset.action === previousButton.action && candidate.dataset.value === previousButton.value && !candidate.disabled);
    (same || $('close-panel')).focus({ preventScroll: true });
  }
}

function openPanel(type, tab = null) {
  if (!dialog.open) focusedBeforePanel = document.activeElement;
  panelType = type;
  panelTab = tab;
  selectedLetter = null;
  selectedProfile = null;
  keys.clear();
  status(null);
  renderPanel();
  if (!dialog.open) dialog.showModal();
  panelBody.scrollTop = 0;
}

function status(result) {
  panelFeedback.textContent = result?.message || '';
  panelFeedback.classList.toggle('warning', result?.ok === false && !result?.pending);
}

function apply(result, insidePanel = false) {
  if (result.ok && !result.pending) syncState();
  if (insidePanel) {
    if (result.ok && !result.pending) renderPanel();
    status(result);
  } else {
    toast(result.message, !result.ok);
  }
}

function interact(point = nearbyPoint()) {
  if (dialog.open || activityOpen() || !point) return;
  switch (point.type) {
    case 'home':
      keys.clear();
      cabin.open(document.activeElement);
      break;
    case 'post':
      openPanel('post', { morning: 'kitchen', afternoon: 'mail', evening: 'dinner' }[state.phase]);
      break;
    case 'shop':
      openPanel('shop', 'buy');
      break;
    case 'dock':
      openPanel('dock');
      break;
    case 'npc':
      speakingWith = point;
      dialogueIndex = 0;
      trainingLine = '';
      trainingView = Boolean(OUTDOORS[point.id] && outdoorProgress(state, point.id).invited);
      openPanel('npc');
      break;
    case 'ranch':
    case 'coop':
      speakingWith = point;
      hostLine = '';
      if (point.type === 'coop' && visitCoop(state)) persist();
      openPanel(point.type);
      break;
    case 'herd':
      apply(runRanchAction(state, 'guide-herd', point.id));
      break;
    case 'chicken':
      apply(runRanchAction(state, 'catch-hen', point.id));
      break;
    case 'hobbies':
      keys.clear();
      hobbies.open(document.activeElement);
      break;
    case 'contest':
      keys.clear();
      contests.open();
      break;
    case 'forage': {
      if (point.coop && !ranchStatus(state).permission) {
        toast('Ask Shanshan by the gate before gathering eggs from the nesting boxes.', true);
        break;
      }
      const result = forage(state, point);
      if (result.ok && point.coop) {
        const bonus = runRanchAction(state, 'egg-collected', result.quantity);
        result.message += ' ' + bonus.message;
      }
      apply(result);
      break;
    }
    case 'fish': {
      const result = fish(state, point);
      apply(result);
      if (point.mode === 'shore' && result.ok) updateLakeFishing();
      if (result.story) {
        latestStory = result.story;
        openPanel('story');
      }
      break;
    }
  }
}

function nextPhase() {
  forecastDate = 'today';
  const result = advance(state);
  rollRanchDay(state);
  apply(result);
}

function boardBoat() {
  const dock = world.points.find((point) => point.type === 'dock');
  frame.sailing = !frame.sailing;
  frame.x = frame.sailing ? dock.sailX ?? dock.x + 3 : dock.landX ?? dock.x - 1.8;
  frame.z = frame.sailing ? dock.sailZ ?? dock.z + 1 : dock.landZ ?? dock.z;
  frame.heading = frame.sailing ? Math.PI / 2 : -Math.PI / 2;
  dialog.close();
  syncState();
  toast(frame.sailing ? 'Follow the heading to a buoy. When you get close, press E or select “Cast your line.”' : 'The sailboat is moored at the harbor.');
}

$('forecast-tabs').addEventListener('click', (event) => {
  const tab = event.target.closest('[data-forecast]');
  if (tab) {
    forecastDate = tab.dataset.forecast;
    updateForecast();
  }
});
$('bag-button').addEventListener('click', () => openPanel('bag'));
$('diary-button').addEventListener('click', (event) => {
  keys.clear();
  diary.open(event.currentTarget);
});
$('interact').addEventListener('click', () => interact());
$('sailing-fish').addEventListener('click', () => {
  const target = seaTarget();
  if (target && pointDistance(target) <= rangeFor(target)) interact(target);
});
$('advance-button').addEventListener('click', () => state.phase === 'evening' ? openPanel('day') : nextPhase());
$('close-panel').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => {
  if (!activityOpen() && focusedBeforePanel?.isConnected && !focusedBeforePanel.hidden) focusedBeforePanel.focus({ preventScroll: true });
});
panelBody.addEventListener('input', (event) => {
  if (event.target.id !== 'hall-search') return;
  hallQuery = event.target.value;
  $('hall-results').innerHTML = hallResults();
});
panelBody.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const { action, value } = target.dataset;
  const setView = () => {
    status(null);
    renderPanel();
    panelBody.scrollTop = 0;
  };
  switch (action) {
    case 'tab':
      panelTab = value;
      selectedLetter = null;
      selectedProfile = null;
      setView();
      break;
    case 'hall-list': selectedProfile = null; setView(); break;
    case 'hall-profile':
      selectedProfile = value;
      practiceLetter = false;
      setView();
      break;
    case 'hall-draw': {
      const unread = HALL_PROFILES.filter(({ slug }) => !state.fameArchive[slug]);
      if (!unread.length) break;
      selectedProfile = unread[Math.floor(Math.random() * unread.length)].slug;
      practiceLetter = true;
      practiceComplete = false;
      setView();
      break;
    }
    case 'hall-practice':
      practiceLetter = true;
      practiceComplete = false;
      setView();
      break;
    case 'practice-reply': {
      const result = markFamePractice(state, selectedProfile, value);
      practiceComplete = result.ok && !result.pending;
      apply(result, true);
      break;
    }
    case 'read-letter': selectedLetter = value; setView(); break;
    case 'letter-list': selectedLetter = null; setView(); break;
    case 'reply': apply(markLetter(state, selectedLetter, value), true); break;
    case 'buy': apply(buy(state, value), true); break;
    case 'trade': apply(trade(state, value), true); break;
    case 'open-counter':
      keys.clear();
      dialog.close();
      restaurant.open(focusedBeforePanel);
      break;
    case 'npc-next': dialogueIndex += 1; setView(); break;
    case 'npc-smalltalk':
      trainingView = false;
      dialogueIndex = 0;
      trainingLine = '';
      setView();
      break;
    case 'npc-finish': {
      if (!state.journal.some((entry) => entry.id === speakingWith.id)) {
        state.journal.push({ id: speakingWith.id, day: state.day, title: speakingWith.name,
          category: region().title, body: speakingWith.dialog.join('\n') });
        toast('Saved to Field Notes.');
      }
      const course = OUTDOORS[speakingWith.id];
      const progress = course ? outdoorConversation(state, speakingWith.id) : null;
      persist();
      if (progress?.invited) {
        trainingView = true;
        trainingLine = '';
        setView();
      } else dialog.close();
      break;
    }
    case 'outdoor-accept':
      chooseTraining(state, speakingWith.id);
      trainingLine = 'Great. Let’s talk through the first exercise.';
      persist();
      setView();
      break;
    case 'outdoor-lesson': {
      const lesson = takeLesson(state, speakingWith.id);
      if (lesson) {
        trainingLine = lesson;
        persist();
        setView();
      }
      break;
    }
    case 'outdoor-join':
      if (outdoorProgress(state, speakingWith.id).lessons >= OUTDOORS[speakingWith.id].lessons.length) {
        dialog.close();
        outdoor.open(speakingWith.id, focusedBeforePanel);
      }
      break;
    case 'ranch-talk':
      hostLine = hostLine === speakingWith.dialog[1] ? speakingWith.dialog[0] : speakingWith.dialog[1];
      setView();
      break;
    case 'start-herd': {
      const result = runRanchAction(state, action);
      if (result.ok) { dialog.close(); apply(result); }
      else status(result);
      break;
    }
    case 'nest-permission': {
      const result = runRanchAction(state, action);
      hostLine = result.message;
      apply(result, true);
      break;
    }
    case 'ranch-trade':
    case 'settle-hens':
      apply(runRanchAction(state, action, value), true);
      break;
    case 'sail': boardBoat(); break;
    case 'next-day': dialog.close(); nextPhase(); break;
    case 'close': dialog.close(); break;
  }
});

const runKeys = new Set(['ShiftLeft', 'ShiftRight']);
const moveKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']);

window.addEventListener('keydown', (event) => {
  if (dialog.open || activityOpen() || event.metaKey || event.ctrlKey || event.altKey) return;
  if (moveKeys.has(event.code)) {
    event.preventDefault();
    keys.add(event.code);
  }
  if (runKeys.has(event.code)) keys.add(event.code);
  if (event.repeat) return;
  if (event.code === 'KeyE' && activePoint) {
    event.preventDefault();
    interact();
  }
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
window.addEventListener('blur', () => keys.clear());
window.addEventListener('pagehide', () => { if (world) persist(); });
window.addEventListener('resize', () => world?.resize());
worldCanvas.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || !event.isPrimary) return;
  dragging = { id: event.pointerId, x: event.clientX, y: event.clientY };
  worldCanvas.setPointerCapture(event.pointerId);
  worldCanvas.classList.add('dragging');
});
worldCanvas.addEventListener('pointermove', (event) => {
  if (dragging?.id !== event.pointerId) return;
  const yaw = (dragging.x - event.clientX) * .007;
  const pitch = (event.clientY - dragging.y) * .004;
  frame.camera.yaw = (frame.camera.yaw + yaw) % (2 * Math.PI);
  frame.camera.pitch = Math.max(.26, Math.min(Math.PI / 2, frame.camera.pitch + pitch));
  dragging.x = event.clientX;
  dragging.y = event.clientY;
});
worldCanvas.addEventListener('lostpointercapture', () => {
  dragging = null;
  worldCanvas.classList.remove('dragging');
});

function movePlayer(dt) {
  const horizontal = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'));
  const vertical = Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp'));
  frame.moving = Boolean(horizontal || vertical) && !dialog.open && !activityOpen();
  frame.running = false;
  if (!frame.moving) return;

  const { yaw } = frame.camera;
  const wantsRun = !frame.sailing && (keys.has('ShiftLeft') || keys.has('ShiftRight'));
  const coopMultiplier = !frame.sailing && world.inCoop(frame.x, frame.z) ? 1 + ranchStatus(state).bonus / 100 : 1;
  const speed = (frame.sailing ? 9.6 : wantsRun ? 8.6 : 6.25) * coopMultiplier;
  const stride = dt * speed / Math.hypot(horizontal, vertical);
  const dx = (horizontal * Math.cos(yaw) + vertical * Math.sin(yaw)) * stride;
  const dz = (vertical * Math.cos(yaw) - horizontal * Math.sin(yaw)) * stride;
  const next = world.move(frame.x, frame.z, dx, dz, frame.sailing, frame.tide, frame.heading);
  frame.moving = Math.abs(next.x - frame.x) + Math.abs(next.z - frame.z) > .001;
  frame.running = frame.moving && wantsRun;
  frame.x = next.x;
  frame.z = next.z;
  frame.heading = next.heading ?? Math.atan2(dx, dz);
  if (!frame.sailing && world.inCoop(frame.x, frame.z) && visitCoop(state)) persist();
}

function runWorld(reportProgress) {
  world = createWorld(worldCanvas, reportProgress);
  world.resize();
  if (!frame.sailing && world.inCoop(frame.x, frame.z) && visitCoop(state)) persist();
  syncHerd();
  islandMap = createIslandMap(mapCanvas, world);
  updateLakeFishing();
  world.update(frame);
  updateRegionLabels();
  islandMap.draw(frame);
  reportProgress(.97, 'Island view ready');
  let previous = performance.now();
  let lastLocationUpdate = -100;
  let lastSave = previous;
  let previousArrival = false;
  function loop(now) {
    frame.dt = Math.min(.05, (now - previous) / 1000);
    previous = now;
    frame.time = now / 1000;
    frame.arrival = arrival.shot;
    if (arrival.active) {
      if (frame.arrival !== null || previousArrival) world.update(frame);
      previousArrival = frame.arrival !== null;
      requestAnimationFrame(loop);
      return;
    }
    movePlayer(frame.dt);
    sound.update({ ...frame, points: world.points, audioSources: world.soundSources });
    if (state.lakeFishing) updateLakeFishing();
    if (frame.herding) {
      frame.herding.x = frame.x;
      frame.herding.z = frame.z;
    }
    const contestTime = Date.now();
    frame.contest = contests.stageFrame(contestTime);
    if (!activityOpen() || contests.dialog.open) world.update(frame);
    updateRegionLabels();
    islandMap.draw(frame);
    restaurant.render(now);
    hobbies.render(now);
    outdoor.render(now);
    cabin.render(now);
    contests.render(contestTime);
    if (now - lastLocationUpdate >= 95) {
      updateLocation();
      lastLocationUpdate = now;
    }
    if (frame.moving && now - lastSave >= 2000) {
      persist();
      lastSave = now;
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

updateHud();
