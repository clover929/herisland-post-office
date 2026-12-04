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
  morning: { name: '上午', time: '08:00', icon: 'leaf', title: '在岛上采集食材', next: '进入下午' },
  afternoon: { name: '下午', time: '14:00', icon: 'mail', title: '去邮局收信', next: '进入晚上' },
  evening: { name: '晚上', time: '18:30', icon: 'dinner', title: '为客人准备晚餐', next: '结束今天' },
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
  const weather = forecast.weather === 'sunny' ? '晴天信多，林间和海边的收获少些。' : '雨天晚餐客人更多，记得备菜。';
  const tide = forecast.tide === 'low' ? '退潮可拾更多蛤蜊。' : '涨潮会淹没外侧滩涂。';
  return weather + tide;
}

function updateForecast() {
  const forecast = forecastDate === 'today' ? getForecast(state) : state.nextForecast;
  $('weather').textContent = forecast.weather === 'sunny' ? '晴天' : '雨天';
  $('weather-icon').setAttribute('href', forecast.weather === 'sunny' ? '#i-sun' : '#i-rain');
  $('tide').textContent = forecast.tide === 'low' ? '退潮' : '涨潮';
  $('forecast-note').textContent = forecastDescription(forecast);
  for (const button of $('forecast-tabs').querySelectorAll('button')) {
    const selected = button.dataset.forecast === forecastDate;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', selected);
  }
}

function updateHud() {
  const phase = dayPlan[state.phase];
  $('day-label').textContent = '第 ' + state.day + ' 天';
  $('clock-label').textContent = phase.name + ' · ' + phase.time;
  $('clock-icon').setAttribute('href', state.phase === 'evening' ? '#i-moon' : '#i-sun');
  $('coins').textContent = state.coins;
  $('itinerary-progress').textContent = phase.name;
  $('task-icon').setAttribute('href', '#i-' + phase.icon);
  $('task-heading').textContent = phase.title;
  $('advance-text').textContent = phase.next;
  for (const step of $('phase-strip').children) step.classList.toggle('active', step.dataset.phase === state.phase);
  const descriptions = {
    morning: '去高坡果园采果，或在静水湖畔钓鱼。青松山的松茸长在松树下。',
    afternoon: '已处理 ' + Object.keys(state.letters).length + ' / ' + getLetters(state).length + ' 封来信。每封信有 2 贝币工钱。',
    evening: '已招待 ' + state.served + ' / ' + guestCount(state) + ' 位客人。厨房和餐厅都在邮局。',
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
  if (frame.sailing) return place('sea', '帆船上');
  const nearHome = world?.points.find((point) => point.type === 'home' && distance(point) < 3.2);
  if (nearHome) return place('town', nearHome.name);
  if (x > 12 && z > 4) return place('harbor', '港口');
  if (world?.inCoop(x, z)) return place('ranch', '杉杉的鸡舍');
  const nearbyHobby = world?.points.find((point) => point.type === 'hobbies' && distance(point) < 2.8);
  if (nearbyHobby) return place('town', nearbyHobby.name);
  const orchard = world?.orchardRegion?.(x, z);
  if (orchard) return place('orchard', orchard);
  if (world?.inPasture(x, z)) return place('ranch', '羊群草场');
  const ranchHouse = world?.points.find((point) => point.type === 'ranch' && distance(point) < 5);
  if (ranchHouse) return place('ranch', '牧羊人小屋旁');
  if (world?.inSports?.(x, z)) {
    const stage = world.points.find((point) => point.type === 'contest');
    return place('sports', stage && distance(stage) < 5 ? '露天舞台前' : '青松山北侧');
  }
  if (z < -59) return place('mountain', '山地步道');
  if (x < -5 && z > 11) return place('beach', '沙滩');
  if (z < -37 && x < -38) return place('cliff', '西岸海崖');
  if (z < -46 && x < -25) return place('hill', '丘陵步道');
  if (x < -25 && Math.hypot(x + 31, z + 43) < 7) return place('waterfall', '瀑布旁');
  if (x < -11 && Math.hypot(x + 20, z + 41) < 15) return place('lake', '湖畔');
  if (x >= -11 && z < -30) return place('river', '河畔');
  if (z < -21 && z > -31 && x > -19 && x < -5) return place('garden', '菜园旁');
  if (z < -8 && x < -5) return place('forest', '森林');
  if (x < -8 && z < 5) return place('town', '商店旁');
  return place('town', Math.hypot(x, z - 1) < 8 ? '邮局旁' : '小镇');
}

function updateRegionLabels() {
  const area = region();
  for (const [id, label] of [
    ['region-heading', area.title],
    ['region-name', area.location === '邮局旁' ? '岛屿邮局' : area.location],
    ['map-location', `你在${area.title}`],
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
      post: '进入邮局', shop: '进入商店', dock: frame.sailing ? '靠岸下船' : '码头 · 出港钓鱼',
      forage: '采集' + (ITEMS[point.item]?.name || ''), fish: '抛竿海钓',
      npc: '和' + point.name + '聊聊',
    };
    const nestLocked = point.coop && !ranchStatus(state).permission;
    const days = point.area === 'orchard' ? forageStatus(state, point).days : 0;
    const orchardAction = point.area === 'orchard' ? (days ?
      ITEMS[point.item].name + ' · ' + days + ' 天后成熟' : '采摘' + ITEMS[point.item].name) : '';
    $('interact-text').textContent = nestLocked ? '先与杉杉商量采蛋' :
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
      (ready ? target.name + ' · 可以抛竿' : `向${bearingTo(target)}驶往${target.name} · ${Math.ceil(distance)} 米`) :
      '今日海上钓点已钓完，可回码头。';
  }
  const next = frame.herding && world?.points.find(({ id }) => id === frame.herding.nextId);
  const herd = $('herding-guide');
  herd.hidden = !next;
  if (next) {
    const distance = pointDistance(next);
    const guidance = distance <= rangeFor(next) ? '' : ` · ${bearingTo(next)} ${Math.ceil(distance)} 米`;
    herd.textContent = `放牧 ${frame.herding.completed} / 3 · 下一站 ${next.name}${guidance}`;
  }
}

function bearingTo(target) {
  const directions = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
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
  const countdown = Math.ceil((job.readyAt - now) / 1000) + ' 秒';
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
  return Object.entries(list).map(([id, count]) => ITEMS[id].name + ' × ' + count).join('、');
}

function canAfford(list) {
  return Object.entries(list).every(([id, count]) => state.stock[id] >= count);
}

function tabs(options, active) {
  return '<div class="tabbar" aria-label="面板选项">' + options.map(([id, label]) =>
    '<button type="button" data-action="tab" data-value="' + id + '" aria-pressed="' + (id === active) +
      '" class="' + (id === active ? 'active' : '') + '">' + label + '</button>').join('') + '</div>';
}

function bagContent() {
  const inventory = Object.entries(ITEMS).map(([id, item]) => {
    const expiry = getStockBatches(state, id).map(({ quantity: portions, expiresDay }) =>
      portions + ' 份 · 第 ' + expiresDay + ' 天清晨到期').join(' ｜ ');
    return row(item.name, expiry || '当前 0 份 · 最多存放两天', quantity(state.stock[id]));
  }).join('');
  const prepared = Object.entries(RECIPES).filter(([id]) => state.dishes[id] > 0).map(([id, recipe]) =>
    row(recipe.name, '邮局餐厅', quantity(state.dishes[id]))).join('');
  return '<p class="panel-intro">食材在获得当天和次日可用，使用时优先扣除最早到期的一批。</p><div class="compact-grid">' + inventory + '</div><h3 class="section-caption">做好的菜</h3><div class="rows">' +
    (prepared || '<p class="empty-note">可以在邮局厨房备菜。</p>') + '</div>';
}

function journalContent(tab) {
  if (tab === 'ranch') {
    const ranch = ranchStatus(state);
    const last = ranch.lastCoopDay === null ? '还没去过鸡舍' : '上次到访第 ' + ranch.lastCoopDay + ' 天';
    return '<div class="rows">' +
      row('牧场经验', '已放牧 ' + ranch.flocks + ' 次 · 收集鸡蛋 ' + ranch.eggs + ' 枚 · 结算鸡 ' + ranch.chickens + ' 只',
        quantity(ranch.experience)) +
      row('鸡舍内移速 +' + ranch.bonus + '%', last + '。每次实践 +5%，最多 +50%。每连续两整天缺席扣 10%。', '') +
      row('今日放牧', ranch.tending ? '已走过 ' + ranch.stops + ' / 3 处标记' :
        ranch.stops === ranch.totalStops ? '羊群已回圈' : '可以找牧羊人阿禾带羊出发', '') + '</div>';
  }
  if (tab === 'training') {
    const programs = Object.entries(OUTDOORS).map(([id, course]) => {
      const progress = outdoorProgress(state, id);
      const streak = progress.day >= state.day - 1 ? progress.streak : 0;
      return row(course.name, (progress.invited ? '获得邀请' : '连续交流 ' + streak + ' / 3 天') +
        ' · 练习 ' + progress.lessons + ' / 5 次 · 参加 ' + progress.outings + ' 次', '');
    });
    const interests = hobbySummary(state).filter(({ progress }) => progress > 0)
      .map(({ name, progress, metProfessor }) => row(name, progress + ' / 100 经验' + (metProfessor ? ' · 已与教授交流' : ''), ''));
    return '<div class="rows">' + [...programs, ...interests].join('') + '</div>';
  }
  if (!state.journal.length && !state.lastDay) {
    return '<p class="empty-note">在岛上和海上遇见的故事，以及最近一天的经营记录，会留在这里。</p>';
  }
  const stories = state.journal.slice().reverse().map((entry) =>
    '<article class="letter-paper"><div class="journal-day">第 ' + text(entry.day) + ' 天 · ' + text(entry.category || '海上发现') + '</div><h3>' +
    text(entry.title) + '</h3><p>' + text(entry.body) + '</p></article>').join('');
  const past = state.lastDay ? '<h3 class="section-caption">最近一天</h3><p>' +
    text(daySummary(state.lastDay)) + '</p>' : '';
  return stories + past;
}

function shopContent() {
  const selected = tabs([['buy', '买食材'], ['trade', '以物换物']], panelTab);
  if (panelTab === 'trade') {
    return selected + '<p class="panel-intro">带来采到的食材，可以换做饭用的米。</p><div class="rows">' +
      Object.values(TRADES).map((offer) => row(ingredients(offer.give) + ' 换 ' + ingredients(offer.receive),
        '背包里有 ' + ingredients(Object.fromEntries(Object.keys(offer.give).map((id) => [id, state.stock[id]]))),
        button('交换', 'trade', offer.id, false, !canAfford(offer.give)))).join('') + '</div>';
  }
  return selected + '<p class="panel-intro">你有 ' + state.coins + ' 贝币。商店每天补一次货。</p><div class="rows">' +
    Object.entries(ITEMS).map(([id, item]) => {
      const remaining = shopRemaining(state, id);
      return row(item.name, '剩余 ' + remaining + ' 份 · 背包里有 ' + state.stock[id] + ' 份',
        button(item.price + ' 贝币购买', 'buy', id, false, !remaining || state.coins < item.price));
    }).join('') + '</div>';
}

function mailContent() {
  if (state.phase !== 'afternoon') {
    return '<p class="empty-note">' + (state.phase === 'morning' ? '邮局下午开始收信。现在可以先去厨房备菜。' :
      '今天的邮局已经打烊，餐厅正在接待客人。') + '</p>';
  }
  const letters = getLetters(state);
  const letter = letters.find(({ id }) => id === selectedLetter);
  if (!letter) {
    return '<p class="panel-intro">今日来信 ' + letters.length + ' 封 · 已领工钱 ' + salary(state) +
      ' 贝币</p><div class="rows">' + letters.map((entry) => row(entry.title,
        entry.sender + ' · ' + (entry.type === 'daily' ? '岛民来信' : '名人馆来信') +
        (state.letters[entry.id] ? ' · 已处理' : ''), button('读信', 'read-letter', entry.id))).join('') + '</div>';
  }
  const recorded = state.letters[letter.id];
  const isFamous = letter.type === 'famous';
  const letterTop = button('回到信箱', 'letter-list') + '<article class="letter-paper"><div class="letter-header">' +
    text(letter.sender) + ' · ' + (isFamous ? '名人馆来信' : '岛民来信') + '</div><h3>' + text(letter.title) +
    '</h3><p>' + text(letter.body) + '</p></article>';
  if (recorded) {
    const response = isFamous ? '<p class="reply-text">' + text(letter.fact) + '</p>' +
      profileLinks(letter) : '<p class="reply-text">你的回信　' + text(recorded) + '</p>';
    return letterTop + response;
  }
  if (isFamous) return letterTop + famousChoices(letter, 'reply');
  return letterTop + '<p class="letter-question">你想怎么回信？</p><div class="choice-list">' +
    letter.replies.map((choice) => button(choice, 'reply', choice)).join('') + '</div>';
}

function profileLinks(profile) {
  const links = profile.sources || [{ url: profile.source, label: profile.sourceLabel }];
  return '<div class="hall-links">' + links.map(({ url, label }) =>
    '<a href="' + text(url) + '" target="_blank" rel="noopener noreferrer">' + text(label || '资料来源') + '</a>'
  ).join('') + '</div>';
}

function famousChoices(letter, action) {
  return '<p class="letter-question">' + text(letter.question) + '</p><div class="choice-list">' +
    letter.choices.map((choice) => button(choice, action, choice)).join('') + '</div>' +
    '<div class="panel-bottom-buttons">' + button('问一条线索', action, 'hint') +
    button('请寄信人介绍', action, 'reveal') + '</div>';
}

function hallContent() {
  const profile = HALL_PROFILES.find(({ slug }) => slug === selectedProfile);
  if (profile) {
    const back = button('回到名人馆', 'hall-list');
    if (!practiceLetter) {
      return back + '<article class="letter-paper"><div class="letter-header">' + text(profile.field) +
        '</div><h3>' + text(profile.name) + '</h3><p>' + text(profile.bio) + '</p>' +
        profileLinks(profile) + '</article>' + button('重读这封信', 'hall-practice', profile.slug, true);
    }
    const letter = fameLetter(profile);
    return back + '<article class="letter-paper"><div class="letter-header">' + text(letter.sender) +
      ' · 名人馆来信</div><h3>' + text(letter.title) + '</h3><p>' + text(letter.body) + '</p></article>' +
      (practiceComplete ? '<p class="reply-text">' + text(letter.fact) + '</p>' + profileLinks(letter) :
        famousChoices(letter, 'practice-reply'));
  }

  const count = Object.keys(state.fameArchive).length;
  return '<p class="panel-intro">' + HALL_PROFILES.length + ' 位女性 · 已读信 ' + count +
    ' 封。可以随时查阅资料，也可抽一封未读的信。</p><input id="hall-search" class="hall-search" type="search" ' +
    'aria-label="搜索姓名、领域或职业" placeholder="搜索姓名、领域或职业" value="' + text(hallQuery) + '">' +
    '<div class="panel-intro">' + button('抽一封未读的信', 'hall-draw', '', true, count >= HALL_PROFILES.length) +
    '</div><div id="hall-results" class="hall-list">' + hallResults() + '</div>';
}

function hallResults() {
  const query = hallQuery.trim().toLowerCase();
  return HALL_PROFILES.filter((profile) => [profile.name, profile.slug, profile.field, profile.occupation]
    .some((value) => value.toLowerCase().includes(query))).map((profile) =>
    '<button class="secondary hall-person" type="button" data-action="hall-profile" data-value="' +
    text(profile.slug) + '"><strong>' + text(profile.name) + '</strong><small>' + text(profile.field) +
    (state.fameArchive[profile.slug] ? ' · 已读信' : '') + '</small></button>'
  ).join('') || '<p class="empty-note">没有找到匹配的人物。</p>';
}

function kitchenContent() {
  return '<p class="panel-intro">可以在操作台提前备菜。今晚预计有 ' + guestCount(state) +
    ' 位客人。</p><div class="panel-bottom-buttons">' + button('进入操作台', 'open-counter', '', true) + '</div>';
}

function dinnerContent() {
  if (state.phase !== 'evening') return '<p class="empty-note">餐厅 18:30 开门，今晚预计有 ' +
    guestCount(state) + ' 位客人。</p>';
  return '<p class="panel-intro">已招待 ' + state.served + ' / ' + guestCount(state) +
    ' 位客人 · 今晚进账 ' + state.dinnerEarned + ' 贝币</p><div class="panel-bottom-buttons">' +
    button('进入操作台', 'open-counter', '', true) + '</div>';
}

function daySummary(summary) {
  return '处理了 ' + summary.letters + ' 封信，招待了 ' + summary.served + ' / ' + summary.guests +
    ' 位晚餐客人。邮局工钱 ' + summary.salary + ' 贝币，餐厅进账 ' + summary.dinnerEarned + ' 贝币。';
}

function dialogueCard(line) {
  return '<article class="letter-paper"><p>' + text(line) + '</p></article>';
}

function npcContent() {
  const course = OUTDOORS[speakingWith.id];
  if (!trainingView || !course) {
    return dialogueCard(speakingWith.dialog[dialogueIndex]) + '<div class="panel-bottom-buttons">' +
      (dialogueIndex + 1 < speakingWith.dialog.length ? button('继续聊', 'npc-next', '', true) :
        button('记进手记', 'npc-finish', '', true)) + '</div>';
  }
  const progress = outdoorProgress(state, speakingWith.id);
  const line = trainingLine || (progress.accepted ?
    '想再一起练一会儿吗？' : course.invite);
  let action;
  if (!progress.accepted) action = button('我想学' + course.name, 'outdoor-accept', '', true);
  else if (progress.lessons < course.lessons.length) {
    action = button('继续交流练习 · ' + progress.lessons + ' / ' + course.lessons.length, 'outdoor-lesson', '', true);
  } else action = button('加入' + course.name, 'outdoor-join', '', true);
  return dialogueCard(line) + '<div class="panel-bottom-buttons">' + button('聊聊近况', 'npc-smalltalk') +
    button('下次再来', 'close') + action + '</div>';
}

function ranchContent() {
  const ranch = ranchStatus(state);
  const options = ranchTrades.map(({ item, quantity: portions }) => row(
    '用' + ITEMS[item].name + '换奶酪', portions + ' 份' + ITEMS[item].name + '换 1 份奶酪',
    button('交换', 'ranch-trade', item, false, ranch.trades >= 1 || state.stock[item] < portions)));
  return dialogueCard(hostLine || speakingWith.dialog[0]) +
    '<div class="panel-intro">' + button('和阿禾聊聊', 'ranch-talk') + '</div><div class="rows">' +
    row('照看羊群', ranch.tending ? '按顺序走到三个标记，引羊回圈。' :
      ranch.stops === ranch.totalStops ? '今天的羊群已经回圈。' : '从草甸到饮水处，最后回到羊栏。',
    button(ranch.tending ? '回去放牧' : '开始放牧', ranch.tending ? 'close' : 'start-herd', '', true,
      ranch.stops >= ranch.totalStops)) + options.join('') +
    '</div><p class="section-caption">小镇商店奶酪售价 ' + ITEMS.cheese.price + ' 贝币。阿禾每天可交换 1 份。</p>';
}

function coopContent() {
  const ranch = ranchStatus(state);
  return dialogueCard(hostLine || speakingWith.dialog[0]) +
    '<div class="panel-intro">' + button('和杉杉聊聊', 'ranch-talk') + '</div><div class="rows">' +
    row('固定鸡窝', ranch.permission ? '今天已经获得采蛋许可。' : '经杉杉同意后，去院里的固定鸡窝采蛋。',
      button(ranch.permission ? '去看鸡窝' : '商量采集鸡蛋', ranch.permission ? 'close' : 'nest-permission', '', true)) +
    row('抓鸡结算', ranch.pending.length + ' 只待结算，每只 ' + ranch.chickenPrice + ' 贝币。靠近走动的鸡按 E。',
      button(ranch.pending.length ? '结算 ' + ranch.settlement + ' 贝币' : '结算价格',
        'settle-hens', '', false, !ranch.pending.length)) +
    '</div><p class="section-caption">鸡舍内移速 +' + ranch.bonus + '% · 牧场经验 ' + ranch.experience + '</p>';
}

function renderPanel() {
  const titles = {
    bag: ['随身物品', '背包'], shop: [REGION_NAMES.town, '岛上商店'],
    post: [REGION_NAMES.town, '岛屿邮局'], dock: [REGION_NAMES.harbor, '码头帆船'],
    day: ['第 ' + state.day + ' 天', '今天收工'], story: ['海上发现', latestStory?.title || '海上发现'],
    npc: [region().title, speakingWith?.name || '岛民'],
    ranch: ['高地牧场', speakingWith?.name || '牧羊人小屋'],
    coop: ['山脚鸡舍', speakingWith?.name || '鸡舍主人'],
  };
  const [kicker, title] = titles[panelType];
  $('panel-kicker').textContent = kicker;
  $('panel-title').textContent = title;
  const previousButton = document.activeElement?.dataset;
  const post = () => tabs([['mail', '信箱'], ['hall', '女性名人馆'], ['kitchen', '厨房'], ['dinner', '餐厅']], panelTab) +
    { mail: mailContent, hall: hallContent, kitchen: kitchenContent, dinner: dinnerContent }[panelTab]();
  const dock = () => '<p>用 WASD 驾驶帆船，靠近水面上有标记的钓点后按 E。回到港口可以下船。</p>' +
    '<div class="panel-bottom-buttons">' + button(frame.sailing ? '靠岸下船' : '登船出港钓鱼', 'sail', '', true) + '</div>';
  const day = () => '<p>' + text(daySummary({
    letters: Object.keys(state.letters).length, served: state.served, guests: guestCount(state),
    salary: salary(state), dinnerEarned: state.dinnerEarned,
  })) + '</p><div class="panel-bottom-buttons">' + button('再待一会儿', 'close') +
    button('开始新的一天', 'next-day', '', true) + '</div>';
  const story = () => '<div class="letter-paper"><p>' + text(latestStory?.body) +
    '</p></div><div class="panel-bottom-buttons">' + button('收进手记', 'close', '', true) + '</div>';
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
        toast('找院门旁的杉杉商量，就可以去固定鸡窝采蛋。', true);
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
  toast(frame.sailing ? '按航向提示驶往浮标。靠近后按 E 或点「抛竿海钓」。' : '帆船已停在港口。');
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
        toast('对话已收入手记。');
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
      trainingLine = '好。我们先从第一项练习聊起。';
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
  reportProgress(.97, '岛屿画面已绘制');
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
