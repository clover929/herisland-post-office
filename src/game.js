import { HALL_PROFILES, fameLetter } from './hall-of-fame.js';
import { guestTopics } from './diner-dialogue.js';
import { orchardDaysRemaining, ORCHARD_GROWTH_DAYS } from './orchard-growth.js';
import { createCabinState } from './cabin-state.js';
import { savedGameText } from './legacy-save-text.js';

const SAVE_KEY = 'herisland-graybox-v1';
const ARRIVAL_INTERVAL = 4000;
const STOCK_LIFETIME = 2;
const LAKE_WAIT_MS = 9000;
const LAKE_EMPTY_CHANCE = .20;
const LAKE_FISH = ['trout', 'perch', 'carp'];

export const ITEMS = {
  rice: { name: 'Rice', price: 4, limit: 8 },
  mushroom: { name: 'Mushrooms', price: 6, limit: 1 },
  herb: { name: 'Herbs', price: 4, limit: 2 },
  berry: { name: 'Berries', price: 5, limit: 1 },
  clam: { name: 'Clams', price: 8, limit: 1 },
  fish: { name: 'Sea fish', price: 10, limit: 1 },
  potato: { name: 'Potatoes', price: 5, limit: 2 },
  egg: { name: 'Eggs', price: 5, limit: 1 },
  tomato: { name: 'Tomatoes', price: 5, limit: 1 },
  chestnut: { name: 'Chestnuts', price: 6, limit: 0 },
  pineMushroom: { name: 'Matsutake', price: 12, limit: 0 },
  cheese: { name: 'Cheese', price: 14, limit: 1 },
  poultry: { name: 'Chicken', price: 19, limit: 1 },
  trout: { name: 'Lake trout', price: 12, limit: 0 },
  perch: { name: 'Perch', price: 11, limit: 0 },
  carp: { name: 'Carp', price: 9, limit: 0 },
  apple: { name: 'Apples', price: 6, limit: 0 },
  cherry: { name: 'Cherries', price: 7, limit: 0 },
  lemon: { name: 'Lemons', price: 6, limit: 0 },
};

export const RECIPES = {
  mushroomRice: {
    id: 'mushroomRice', name: 'Mushroom Rice', ingredients: { rice: 2, mushroom: 1 },
    price: 10, unlockDay: 1, duration: 36000, description: 'Sautéed mushrooms simmered with rice.',
    steps: ['Wash and slice the mushrooms.', 'Sauté the mushrooms until fragrant, then add rinsed rice and water. Cover and simmer.', 'Once the rice is cooked, stir and serve it in a bowl.'],
  },
  herbRice: {
    id: 'herbRice', name: 'Herb Rice', ingredients: { rice: 2, herb: 1 },
    price: 8, unlockDay: 1, duration: 30000, description: 'Warm rice tossed with freshly chopped herbs.',
    steps: ['Cook the rice and finely chop the herbs.', 'Fold the herbs into the warm rice and spoon it into a bowl.'],
  },
  potatoSoup: {
    id: 'potatoSoup', name: 'Creamy Potato Soup', ingredients: { potato: 2, herb: 1 },
    price: 11, unlockDay: 1, duration: 40000, description: 'Soft potatoes mashed smooth and simmered with herbs.',
    steps: ['Peel and dice the potatoes, then cover them with water.', 'Simmer until soft, mash until smooth, and stir in the herbs.', 'Bring back to a boil and serve hot.'],
  },
  berryPorridge: {
    id: 'berryPorridge', name: 'Berry Rice Porridge', ingredients: { rice: 1, berry: 1, herb: 1 },
    price: 10, unlockDay: 2, duration: 47000, description: 'Slow-cooked rice porridge with berries and a pinch of chopped herbs.',
    steps: ['Simmer the rice in water until soft and thick.', 'Rinse the berries and chop a few herbs.', 'Stir in the berries and herbs just before taking it off the heat.'],
  },
  clamSoup: {
    id: 'clamSoup', name: 'Clam and Herb Soup', ingredients: { clam: 1, herb: 1, potato: 1 },
    price: 13, unlockDay: 3, duration: 53000, description: 'Potatoes simmered in clam broth with a handful of herbs.',
    steps: ['Purge and rinse the clams, then dice the potatoes.', 'Simmer the clams until they open. Discard any that stay shut.', 'Simmer the potatoes in the clam broth until tender, then add chopped herbs.'],
  },
  fishRice: {
    id: 'fishRice', name: 'Pan-Fried Fish and Herb Rice', ingredients: { fish: 1, herb: 1, rice: 1 },
    price: 14, unlockDay: 4, duration: 56000, description: 'Sea fish seared golden on both sides, served with herbs and warm rice.',
    steps: ['Cook the rice, then debone the fish and pat it dry.', 'Sear the fish in a hot pan until golden on both sides. Sprinkle with herbs.', 'Serve the fish alongside the rice.'],
  },
  tomatoEgg: {
    id: 'tomatoEgg', name: 'Tomato and Scrambled Eggs', ingredients: { tomato: 1, egg: 2 },
    price: 12, unlockDay: 2, duration: 44000, description: 'Soft scrambled eggs folded into juicy tomatoes.',
    steps: ['Beat the eggs and dice the tomatoes.', 'Scramble the eggs until just set, then set them aside.', 'Sauté the tomatoes until soft, then fold the eggs back in.'],
  },
  clamPotatoStew: {
    id: 'clamPotatoStew', name: 'Clam, Tomato and Potato Stew', ingredients: { clam: 1, potato: 1, herb: 1, tomato: 1 },
    price: 18, unlockDay: 5, duration: 69000, description: 'Potatoes soak up tomato and clam broth. A handful of herbs finishes the stew.',
    steps: ['Purge and rinse the clams, then chop the potatoes and tomatoes.', 'Cook the clams until they open. Save the broth and discard any clams that stay shut.', 'Simmer the tomatoes and potatoes in the broth, then add the clams and herbs.'],
  },
  chestnutRice: {
    id: 'chestnutRice', name: 'Matsutake and Chestnut Rice', ingredients: { chestnut: 1, pineMushroom: 1, rice: 1, herb: 1 },
    price: 21, unlockDay: 6, duration: 72000, description: 'Chestnuts and matsutake give the rice a woodland aroma.',
    steps: ['Shell the chestnuts. Brush the matsutake clean and slice them thinly.', 'Lightly sauté the matsutake, then cover and simmer them with the chestnuts and rinsed rice.', 'Once the rice absorbs the broth, fluff it with herbs.'],
  },
  cheeseTrout: {
    id: 'cheeseTrout', name: 'Lake Trout Gratin', ingredients: { trout: 1, cheese: 1, potato: 1, tomato: 1, herb: 1 },
    price: 30, unlockDay: 7, duration: 88000, description: 'Lake trout baked over potatoes and tomatoes with melted cheese.',
    steps: ['Debone the trout and thinly slice the potatoes and tomatoes.', 'Layer the potatoes and tomatoes and top them with seasoned trout.', 'Scatter cheese and herbs on top. Bake until the trout is cooked and the cheese is golden.'],
  },
  roastPoultry: {
    id: 'roastPoultry', name: 'Roast Chicken with Chestnuts and Matsutake', ingredients: { poultry: 1, chestnut: 1, pineMushroom: 1, cheese: 1, herb: 1 },
    price: 41, unlockDay: 8, duration: 90000, description: 'Chicken roasted with chestnuts and matsutake, finished with herbs.',
    steps: ['Shell the chestnuts, slice the matsutake, and season the chicken with herbs.', 'Roast the chestnuts, matsutake, and chicken together until the chicken is cooked through.', 'Sprinkle on a little cheese and return to the oven briefly. Let the chicken rest before carving.'],
  },
};

export const TRADES = {
  mushroomForRice: { id: 'mushroomForRice', give: { mushroom: 1 }, receive: { rice: 2 } },
  berryForRice: { id: 'berryForRice', give: { berry: 1 }, receive: { rice: 2 } },
  herbForRice: { id: 'herbForRice', give: { herb: 2 }, receive: { rice: 2 } },
  fishForRice: { id: 'fishForRice', give: { fish: 1 }, receive: { rice: 3 } },
  clamForRice: { id: 'clamForRice', give: { clam: 1 }, receive: { rice: 2 } },
  potatoForRice: { id: 'potatoForRice', give: { potato: 2 }, receive: { rice: 2 } },
  troutForRice: { id: 'troutForRice', give: { trout: 1 }, receive: { rice: 3 } },
  perchForRice: { id: 'perchForRice', give: { perch: 1 }, receive: { rice: 3 } },
  carpForRice: { id: 'carpForRice', give: { carp: 1 }, receive: { rice: 2 } },
};

const DINERS = [
  {
    id: 'yao', name: 'Ayao', greeting: 'May I sit by the window? I’d like to watch the sea a little longer.',
    notes: ['The waves erased my footprints three times today.', 'The post office cat lay on the windowsill and watched me for ages.'],
    waiting: 'Take your time. The mist outside is just starting to lift.',
    thanks: 'I’m full now. A walk home by the sea sounds perfect. Thank you.',
  },
  {
    id: 'lin', name: 'Aunt Lin', greeting: 'I followed the smell of dinner here.',
    notes: ['I baked my bread a little lighter today. My daughter said it smelled like summer.', 'Your herbs by the door have new leaves. Give them a little sun.'],
    waiting: 'I’ll sit and let my feet warm up while I wait.',
    thanks: 'This bowl feels so warm in my hands. I’ll bring you some bread when I pass tomorrow.',
  },
  {
    id: 'mo', name: 'Momo', greeting: 'I’ve set aside two hours for myself tonight. I can take my time over dinner.',
    notes: ['I met someone painting clouds by the sea today. She said it was fine if she never finished.', 'I’d like to try sewing my fabric scraps into a coaster.'],
    waiting: 'Take your time. I’m still watching that cloud outside.',
    thanks: 'That was such a comforting dinner. I’d love to sit here again next time.',
  },
  {
    id: 'he', name: 'Xiaohe', greeting: 'The wind’s picked up outside. I could use something hot.',
    notes: ['Someone mistook me for my sister today. We laughed all the way home.', 'I found a shortcut home with grass past my knees on either side.'],
    waiting: 'Something smells wonderful in the kitchen. I’m happy to wait.',
    thanks: 'Thank you. Even my fingers are warm now.',
  },
  {
    id: 'ti', name: 'Xiaoti', greeting: 'May I put my notebook on the table too?',
    notes: ['I wrote down when the rain stopped. All of a sudden the air was full of birdsong.', 'I want to slip a drawing into a letter, but it feels a little rushed.'],
    waiting: 'I can use the time to write down a line I just thought of.',
    thanks: 'I’ll remember this meal and the light outside the window.',
  },
  {
    id: 'xue', name: 'Yingxue', greeting: 'I just got off work at the pier. Is there still a seat?',
    notes: ['I helped someone on her first boat ride find a seat with a sea view.', 'The fresh paint at the pier looks pale lilac in the afternoon.'],
    waiting: 'I’ve been on my feet at the pier all day. It’s nice to sit while dinner cooks.',
    thanks: 'Thanks. I’ll finish work earlier tomorrow and come back.',
  },
  {
    id: 'lu', name: 'Alu', greeting: 'I left my wet umbrella by the door. What’s on the menu today?',
    notes: ['I bought yellow rain boots. They turned out to be a good reason to go outside.', 'There were only two trails of footprints by the sea. I think one belonged to a cat.'],
    waiting: 'I’ll go check on my umbrella. Take your time.',
    thanks: 'After a bowl of that, I think I can face the wind outside.',
  },
  {
    id: 'zhi', name: 'Zhizhi', greeting: 'I’ve just come from the harbor and I’m a little hungry.',
    notes: ['My mentor let me tie my first mooring line myself. It actually held!', 'A cat followed me all the way to the pier. When I crouched, it crouched too.'],
    waiting: 'You can see the masts from here. As a kid, I thought they were a row of needles.',
    thanks: 'I’d like another bowl before my next trip out.',
  },
];

const DAILY = [
  {
    id: 'first-swim', sender: 'Ayao', title: 'Is it okay to go swimming on my own?',
    body: 'I bought myself a sea-blue swimsuit. My friend had to cancel, but I still wanted to swim. When I got to the beach I felt a little self-conscious. Would it look strange to go in on my own?',
    replies: ['Find a spot with a lifeguard and enjoy the sea.', 'You can walk along the shore until you feel ready to get in.'],
  },
  {
    id: 'the-bread', sender: 'Aunt Lin', title: 'The bread came out especially well today',
    body: 'I opened the oven and caught a little whiff of toast. I thought I’d ruined the loaf again. When I cut it open, the air pockets looked like little paths across the island. I saved half for the young woman next door who just got off the boat.',
    replies: ['A warm loaf must have made her day.', 'Next time I’d love a slice of bread with island paths in it.'],
  },
  {
    id: 'at-the-counter', sender: 'Momo', title: 'I like my short hair',
    body: 'I got a haircut in town and a neighbor asked if I’d been through a breakup. I just wanted hair that was easy to wash. I didn’t say anything then, but on the way home it occurred to me that liking it was reason enough.',
    replies: ['If you feel like answering next time, try saying, “Because I like it.”', 'You could smile and keep that reason for yourself, too.'],
  },
  {
    id: 'own-evening', sender: 'Xiaohe', title: 'An evening to myself',
    body: 'My family often assumes I’ll help watch the kids. I care about my sister, but I’d like one evening without watching the clock, when I can make noodles and sit by the window with my thoughts.',
    replies: ['Talk with your sister ahead of time and set aside an evening for yourself.', 'You can care about your sister and still tell her you need a break.'],
  },
  {
    id: 'bird-window', sender: 'Xiaoti', title: 'A little visitor on the windowsill',
    body: 'A bird landed on my windowsill this morning. I hardly dared move, so I held my cold tea and watched. It hopped four steps, pecked at the flowerpot, and flew away. I was still thinking about those four steps in the afternoon.',
    replies: ['Four steps are enough for a lovely letter.', 'Give yourself a little more time by the window tomorrow.'],
  },
  {
    id: 'first-question', sender: 'Yingxue', title: 'Before speaking up',
    body: 'I sat on a question for half the meeting at the pier today. When the chair started packing up, another woman asked the very same thing. I suddenly wondered how many of us had been waiting to hear it asked.',
    replies: ['Next time you could write the question down and read it out at a good moment.', 'If you’d like, you could talk to her after the meeting.'],
  },
  {
    id: 'rain-boots', sender: 'Alu', title: 'A little color after the rain',
    body: 'I walked the whole street in yellow rain boots. In a puddle, the post office doorframe looked pale lilac. I wanted to give you a little of that color, so I put it in this letter.',
    replies: ['I got it. I’ll look for that puddle outside the post office.', 'I’d like to go for a walk next time the rain stops, too.'],
  },
  {
    id: 'new-apprentice', sender: 'Zhizhi', title: 'Starting a little later than I imagined',
    body: 'I’ve decided to learn boat repair. A colleague said it was too late to become an apprentice again. I pictured myself still in the same place next year, and that felt harder.',
    replies: ['Ask the boatbuilder what to bring to your first lesson.', 'You’re allowed to take a step toward the life you want.'],
  },
];

const firstCorrespondents = ['jane-goodall', 'wang-zhenyi', 'tu-youyou', 'marie-curie'];
const profilesBySlug = new Map(HALL_PROFILES.map((profile) => [profile.slug, profile]));
const letterRotation = [
  ...firstCorrespondents.map((slug) => profilesBySlug.get(slug)),
  ...HALL_PROFILES.filter(({ slug }) => !firstCorrespondents.includes(slug)),
];
const profilesByLetter = new Map(HALL_PROFILES.map(profile => [fameLetter(profile).id, profile]));

function localizeSavedGameText(state) {
  for (const letter of DAILY) {
    if (Object.hasOwn(state.letters, letter.id)) {
      state.letters[letter.id] = savedGameText(state.letters[letter.id]);
    }
  }
  for (const entry of Array.isArray(state.journal) ? state.journal : []) {
    if (!entry || typeof entry !== 'object') continue;
    entry.title = savedGameText(entry.title);
    entry.category = savedGameText(entry.category);
    entry.body = savedGameText(entry.body);
  }
  for (const dialogue of Object.values(state.dinerChats ?? {})) {
    if (dialogue?.active) dialogue.active.opener = savedGameText(dialogue.active.opener);
    for (const turn of Array.isArray(dialogue?.history) ? dialogue.history : []) {
      if (!turn || typeof turn !== 'object') continue;
      turn.prompt = savedGameText(turn.prompt);
      turn.reply = savedGameText(turn.reply);
      turn.followup = savedGameText(turn.followup);
    }
  }
}

function randomForecast(random) {
  const weather = random() < 0.52 ? 'sunny' : 'rain';
  const tide = random() < (weather === 'rain' ? 0.66 : 0.36) ? 'high' : 'low';
  return { weather, tide };
}

function emptyStock() {
  return Object.fromEntries(Object.keys(ITEMS).map(item => [item, 0]));
}

function batch(quantity, acquiredDay) {
  return { quantity, acquiredDay, expiresDay: acquiredDay + STOCK_LIFETIME };
}

function restoreStock(state, originalStock, ledger) {
  const stock = emptyStock();
  const stockBatches = {};
  const hasLedger = ledger && typeof ledger === 'object' && !Array.isArray(ledger);
  for (const item of Object.keys(ITEMS)) {
    const recorded = hasLedger ? ledger[item] : null;
    let current = Array.isArray(recorded) ? recorded
      .filter((entry) => Number.isSafeInteger(entry?.quantity) && entry.quantity > 0 &&
        Number.isSafeInteger(entry.acquiredDay) && entry.acquiredDay > 0 && entry.acquiredDay <= state.day)
      .map((entry) => batch(entry.quantity, entry.acquiredDay))
      .filter(({ expiresDay }) => expiresDay > state.day) : [];
    if (!hasLedger && Number.isSafeInteger(originalStock?.[item]) && originalStock[item] > 0) {
      current = [batch(originalStock[item], state.day)];
    }
    current.sort((a, b) => a.acquiredDay - b.acquiredDay);
    if (current.length) stockBatches[item] = current;
    stock[item] = current.reduce((total, entry) => total + entry.quantity, 0);
  }
  state.stock = stock;
  state.stockBatches = stockBatches;
}

function ensureLedger(state) {
  if (!state.stockBatches) restoreStock(state, state.stock);
}

export function getStockBatches(state, item) {
  if (!Object.hasOwn(ITEMS, item)) return [];
  if (!state.stockBatches) {
    const quantity = state.stock?.[item];
    return Number.isSafeInteger(quantity) && quantity > 0 ? [batch(quantity, state.day)] : [];
  }
  return (state.stockBatches[item] || [])
    .filter(({ expiresDay }) => expiresDay > state.day)
    .map((entry) => ({ ...entry }));
}

function setBatches(state, item, batches) {
  if (batches.length) state.stockBatches[item] = batches;
  else delete state.stockBatches[item];
  state.stock[item] = batches.reduce((total, entry) => total + entry.quantity, 0);
}

export function addStock(state, item, quantity = 1) {
  if (!Object.hasOwn(ITEMS, item) || !Number.isSafeInteger(quantity) || quantity < 1) return false;
  ensureLedger(state);
  const batches = getStockBatches(state, item);
  const newest = batches.at(-1);
  if (newest?.acquiredDay === state.day) newest.quantity += quantity;
  else batches.push(batch(quantity, state.day));
  setBatches(state, item, batches);
  return true;
}

export function consumeStock(state, item, quantity = 1) {
  if (!Object.hasOwn(ITEMS, item) || !Number.isSafeInteger(quantity) || quantity < 1) return false;
  ensureLedger(state);
  const batches = getStockBatches(state, item);
  if (batches.reduce((total, entry) => total + entry.quantity, 0) < quantity) return false;
  let remaining = quantity;
  for (const entry of batches) {
    const count = Math.min(remaining, entry.quantity);
    entry.quantity -= count;
    remaining -= count;
    if (!remaining) break;
  }
  setBatches(state, item, batches.filter((entry) => entry.quantity > 0));
  return true;
}

function expireStock(state) {
  const expired = {};
  for (const [item, batches] of Object.entries(state.stockBatches)) {
    const fresh = batches.filter(({ expiresDay }) => expiresDay > state.day);
    if (fresh.length !== batches.length) {
      expired[item] = batches.filter(({ expiresDay }) => expiresDay <= state.day)
        .reduce((total, entry) => total + entry.quantity, 0);
      setBatches(state, item, fresh);
    }
  }
  return expired;
}

export function createGame(random = Math.random) {
  const state = {
    day: 1, phase: 'morning', coins: 18,
    stock: emptyStock(), stockBatches: {},
    dishes: {}, used: {}, orchardHarvests: {}, letters: {}, bought: {}, served: 0, fishingCount: 0,
    cooking: null, orders: {}, dinnerStartedAt: null, dinnerRecipes: null, dinerChats: {},
    fameArchive: {}, legacyMailDay: null,
    totalFishing: 0, treasureCount: 0, dinnerEarned: 0, journal: [],
    lakeFishing: null, lakeFishingLastDay: null, lakeFishingStreak: 0,
    forecast: randomForecast(random), nextForecast: randomForecast(random), lastDay: null,
    cabin: createCabinState(),
  };
  for (const [item, quantity] of Object.entries({ rice: 4, mushroom: 1, herb: 2, potato: 2 })) {
    addStock(state, item, quantity);
  }
  return state;
}

export function loadGame() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (saved && Number.isInteger(saved.day) && saved.day > 0 &&
        ['morning', 'afternoon', 'evening'].includes(saved.phase) &&
        saved.stock && saved.forecast && saved.nextForecast) {
      const state = { ...createGame(), ...saved };
      state.cabin = createCabinState(saved.cabin, state.day);
      restoreStock(state, saved.stock, saved.stockBatches);
      restoreLakeFishing(state, !Object.hasOwn(saved, 'lakeFishingLastDay'));
      const harvested = saved.orchardHarvests;
      state.orchardHarvests = Object.fromEntries(Object.entries(harvested || {}).filter(([id, day]) =>
        /^orchard-(apple|cherry|lemon)-[1-3]-[1-3]$/.test(id) && Number.isInteger(day) && day > 0 && day <= state.day));
      for (const item of ['apple', 'cherry', 'lemon']) {
        const original = 'orchard-' + item;
        const tree = original + '-3-2';
        if (state.used[original] && !state.orchardHarvests[tree]) state.orchardHarvests[tree] = state.day;
      }
      if (!saved.fameArchive || typeof saved.fameArchive !== 'object' || Array.isArray(saved.fameArchive)) {
        state.fameArchive = {};
        for (const id of Object.keys(state.letters)) {
          const profile = profilesByLetter.get(id);
          if (profile) state.fameArchive[profile.slug] = true;
        }
      }
      if (!Object.hasOwn(saved, 'legacyMailDay') && state.phase === 'afternoon') {
        state.legacyMailDay = state.day;
      }
      if (!isCookingJob(state.cooking)) state.cooking = null;
      if (state.phase === 'evening' && !Number.isFinite(state.dinnerStartedAt)) {
        state.dinnerStartedAt = Date.now() - (guestCount(state) - 1) * ARRIVAL_INTERVAL;
      }
      if (state.phase === 'evening' && (!Array.isArray(saved.dinnerRecipes) ||
          saved.dinnerRecipes.length !== 6 || !saved.dinnerRecipes.every((id) => Object.hasOwn(RECIPES, id)))) {
        state.dinnerRecipes = dinnerMenu(state, true);
      }
      if (!saved.orders || typeof saved.orders !== 'object' || Array.isArray(saved.orders)) {
        state.orders = {};
        // Old saves counted dinners without tracking the guests. Keep those
        // seats filled so an upgrade cannot double the same day's earnings.
        for (const guest of getGuests(state).slice(0, state.served)) {
          state.orders[guest.id] = { asked: true, served: true, chats: 0 };
        }
      }
      localizeSavedGameText(state);
      return state;
    }
  } catch {
    // A private browser session may restrict storage.
  }
  return createGame();
}

export function saveGame(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function getForecast(state) {
  return state.forecast;
}

function isSunny(state) {
  return state.forecast.weather === 'sunny';
}

export function guestCount(state) {
  return 3 + (isSunny(state) ? 0 : 2) + (state.forecast.tide === 'high' ? 1 : 0);
}

const legacySpecials = ['berryPorridge', 'clamSoup', 'fishRice', 'tomatoEgg', 'clamPotatoStew'];

function dinnerMenu(state, legacy = false) {
  const staples = ['mushroomRice', 'herbRice'];
  const pantryDish = 'potatoSoup';
  const choices = [staples[0], staples[1], pantryDish, staples[1], staples[0], pantryDish];
  const specials = Object.values(RECIPES).filter(recipe =>
    recipe.unlockDay <= state.day && !staples.includes(recipe.id) && recipe.id !== pantryDish &&
    (!legacy || legacySpecials.includes(recipe.id)));
  if (specials.length) choices[2] = specials[(state.day - 2) % specials.length].id;
  return choices;
}

export function getGuests(state, now = Date.now()) {
  const dishes = state.dinnerRecipes ?? dinnerMenu(state);
  const offset = ((state.day - 1) * 3) % DINERS.length;
  return Array.from({ length: guestCount(state) }, (_, seat) => {
    const diner = DINERS[(offset + seat) % DINERS.length];
    const progress = state.orders?.[diner.id] || {};
    const recipeId = dishes[seat];
    const recipe = RECIPES[recipeId];
    const arrivesAt = Number.isFinite(state.dinnerStartedAt)
      ? state.dinnerStartedAt + seat * ARRIVAL_INTERVAL : null;
    const dialogue = state.dinerChats?.[diner.id];
    return {
      id: diner.id, name: diner.name, recipeId, seat,
      asked: Boolean(progress.asked), served: Boolean(progress.served),
      arrived: state.phase === 'evening' && (arrivesAt === null || now >= arrivesAt),
      arrivesAt,
      greeting: diner.greeting, orderLine: `I’d like the ${recipe.name}, please.`,
      chatLine: diner.notes[(progress.chats || 0) % diner.notes.length],
      waitingLine: diner.waiting,
      readyLine: `The ${recipe.name} smells wonderful!`,
      thanks: diner.thanks,
      conversation: visibleConversation(diner.id, dialogue?.active),
      dialogueHistory: dialogue?.history || [],
    };
  });
}

export function getLetters(state) {
  const dayIndex = state.day - 1;
  const dailyCount = isSunny(state) ? 3 : 2;
  const famousCount = isSunny(state) ? 2 : 1;
  const daily = Array.from({ length: dailyCount }, (_, i) => ({
    ...DAILY[(dayIndex * 3 + i) % DAILY.length], type: 'daily',
  }));
  const legacyInbox = state.day === state.legacyMailDay;
  const profiles = legacyInbox ? letterRotation.slice(0, firstCorrespondents.length) : letterRotation;
  const famousStart = legacyInbox ? dayIndex * 2 + Math.floor(dayIndex / 2) : dayIndex;
  const famous = Array.from({ length: famousCount }, (_, i) => ({
    ...fameLetter(profiles[(famousStart + i) % profiles.length], dayIndex), type: 'famous',
  }));
  return [...daily, ...famous];
}

export function salary(state) {
  return Object.keys(state.letters).length * 2;
}

const success = (message, fields = {}) => ({ ok: true, message, ...fields });
const fail = (message, fields = {}) => ({ ok: false, message, ...fields });

function checkFameReply(letter, choice) {
  if (choice === 'hint') return success(letter.hints.join(' '), { pending: true });
  if (choice !== 'reveal' && choice !== letter.answer) {
    return fail('The sender shared another clue. ' + letter.hints[0], { pending: true });
  }
  return null;
}

function recordProfile(state, slug) {
  state.fameArchive ??= {};
  state.fameArchive[slug] = true;
}

export function markFamePractice(state, slug, choice) {
  const profile = profilesBySlug.get(slug);
  if (!profile) return fail('This letter could not be found in the Hall of Fame.');
  const letter = fameLetter(profile);
  const hint = checkFameReply(letter, choice);
  if (hint) return hint;
  recordProfile(state, slug);
  return success('Letter saved to the Hall of Fame.');
}

export function markLetter(state, id, choiceOrReply) {
  if (state.phase !== 'afternoon') return fail('The post office receives letters in the afternoon.');
  if (Object.hasOwn(state.letters, id)) return fail('You have already answered this letter.');
  const letter = getLetters(state).find(candidate => candidate.id === id);
  if (!letter) return fail('This letter is missing from today’s inbox.');

  if (letter.type === 'famous') {
    const hint = checkFameReply(letter, choiceOrReply);
    if (hint) return hint;
  } else if (!letter.replies.includes(choiceOrReply)) {
    return fail('Choose a reply.');
  }

  state.letters[id] = letter.type === 'famous' ? letter.answer : choiceOrReply;
  state.coins += 2;
  if (letter.type === 'famous') {
    recordProfile(state, letter.slug);
    return success('Letter sent. You earned 2 shells.', { coins: 2, fact: letter.fact, answer: letter.answer });
  }
  return success('Reply sent. You earned 2 shells.', { coins: 2 });
}

export function forageStatus(state, point) {
  if (!point || !Object.hasOwn(ITEMS, point.item)) return fail('There’s nothing to gather here.');
  if (point.area === 'orchard') {
    const days = orchardDaysRemaining(state.day, state.orchardHarvests?.[point.id]);
    if (days) return fail(`${ITEMS[point.item].name} will be ready to pick in ${days} days.`, { days });
    return success(`The ${ITEMS[point.item].name.toLowerCase()} on this tree are ripe.`);
  }
  if (state.used[point.id]) return fail('You’ve gathered here today. More will grow by tomorrow morning.');
  if (point.lowOnly && state.forecast.tide !== 'low') return fail('The tide has covered these flats. Return at low tide.');
  if (point.sunClosed && isSunny(state)) return fail('People out for a walk have picked this spot clean.');
  return success(`You can gather ${ITEMS[point.item].name.toLowerCase()} here.`);
}

export function forage(state, point) {
  const status = forageStatus(state, point);
  if (!status.ok) return status;
  const quantity = point.amount || 1;
  if (!addStock(state, point.item, quantity)) return fail('You can’t gather this ingredient yet.');
  if (point.area === 'orchard') {
    state.orchardHarvests ??= {};
    state.orchardHarvests[point.id] = state.day;
    return success('Gathered ' + quantity + ' × ' + ITEMS[point.item].name +
      `. This tree will bear ripe fruit again in ${ORCHARD_GROWTH_DAYS} days.`, { item: point.item, quantity });
  }
  state.used[point.id] = true;
  return success(`Gathered ${quantity} × ${ITEMS[point.item].name}.`, { item: point.item, quantity });
}

export function shopRemaining(state, item) {
  return Math.max(0, (ITEMS[item]?.limit || 0) - (state.bought[item] || 0));
}

export function buy(state, item) {
  if (!Object.hasOwn(ITEMS, item)) return fail('The store doesn’t stock this ingredient today.');
  const product = ITEMS[item];
  if (!product.limit) return fail(`The store isn’t selling ${product.name.toLowerCase()} today.`);
  if (!shopRemaining(state, item)) return fail(`Sold out today: ${product.name}.`);
  if (state.coins < product.price) return fail('You need more shells. You can also gather ingredients to trade.');
  state.coins -= product.price;
  addStock(state, item);
  state.bought[item] = (state.bought[item] || 0) + 1;
  return success(`Bought 1 × ${product.name}.`, { item, quantity: 1, coins: -product.price });
}

export function hasStock(state, requirements) {
  return Object.entries(requirements).every(([item, quantity]) => Number.isSafeInteger(quantity) && quantity > 0 &&
    getStockBatches(state, item).reduce((total, entry) => total + entry.quantity, 0) >= quantity);
}

export function exchangeStock(state, give, receive) {
  if (!hasStock(state, give) || !Object.entries(receive).every(([item, quantity]) =>
    Object.hasOwn(ITEMS, item) && Number.isSafeInteger(quantity) && quantity > 0)) return false;
  for (const [item, quantity] of Object.entries(give)) consumeStock(state, item, quantity);
  for (const [item, quantity] of Object.entries(receive)) addStock(state, item, quantity);
  return true;
}

export function trade(state, tradeId) {
  if (!Object.hasOwn(TRADES, tradeId)) return fail('This trade isn’t available.');
  const offer = TRADES[tradeId];
  if (!exchangeStock(state, offer.give, offer.receive)) return fail('You need more ingredients. Look for them around the island.');
  return success(`Received ${offer.receive.rice} × Rice.`, { received: offer.receive });
}

export function skillAvailable(state, recipeId) {
  return Object.hasOwn(RECIPES, recipeId) && state.day >= RECIPES[recipeId].unlockDay;
}

function isCookingJob(job) {
  return job && Object.hasOwn(RECIPES, job.recipeId) && Number.isFinite(job.startedAt) &&
    Number.isFinite(job.readyAt) && job.readyAt >= job.startedAt;
}

export function startCooking(state, recipeId, now = Date.now()) {
  if (!Object.hasOwn(RECIPES, recipeId)) return fail('This dish is missing from the recipe book.');
  const recipe = RECIPES[recipeId];
  if (state.cooking) return fail('There’s already a dish on the stove.', { readyAt: state.cooking.readyAt });
  if (!skillAvailable(state, recipeId)) return fail(`This recipe unlocks on Day ${recipe.unlockDay}.`);
  if (!hasStock(state, recipe.ingredients)) return fail('You need more ingredients.');
  for (const [item, quantity] of Object.entries(recipe.ingredients)) consumeStock(state, item, quantity);
  state.cooking = { recipeId, startedAt: now, readyAt: now + recipe.duration };
  return success(`${recipe.name} is on the stove.`, { ...state.cooking });
}

export function completeCooking(state, now = Date.now()) {
  const job = state.cooking;
  if (!job) return fail('There’s nothing cooking on the stove.');
  if (now < job.readyAt) {
    const remainingMs = job.readyAt - now;
    return fail(`${Math.ceil(remainingMs / 1000)} seconds remaining.`, {
      pending: true, remainingMs, readyAt: job.readyAt,
    });
  }
  const { recipeId } = job;
  state.dishes[recipeId] = (state.dishes[recipeId] || 0) + 1;
  state.cooking = null;
  return success(`${RECIPES[recipeId].name} is ready.`, { recipeId });
}

export const cook = startCooking;

function findArrivedGuest(state, guestId, now) {
  return getGuests(state, now).find(guest => guest.id === guestId && guest.arrived);
}

function updateOrder(state, guestId, changes) {
  state.orders ??= {};
  state.orders[guestId] = { ...state.orders[guestId], ...changes };
}

export function askOrder(state, guestId, now = Date.now()) {
  if (state.phase !== 'evening') return fail('The café opens in the evening.');
  const guest = findArrivedGuest(state, guestId, now);
  if (!guest) return fail('This guest hasn’t arrived yet.');
  if (guest.served) return fail(guest.thanks);
  updateOrder(state, guestId, { asked: true });
  return success(guest.orderLine, { recipeId: guest.recipeId, guestId });
}

function visibleConversation(guestId, active) {
  const topic = guestTopics[guestId]?.[active?.topic];
  if (!topic) return null;
  return {
    prompt: active.opener ? active.opener + ' ' + topic.prompt : topic.prompt,
    choices: topic.choices.map(({ reply }, index) => ({ id: String(index), text: reply })),
  };
}

export function chatGuest(state, guestId, now = Date.now()) {
  if (state.phase !== 'evening') return fail('The café opens in the evening.');
  const guest = findArrivedGuest(state, guestId, now);
  if (!guest) return fail('This guest hasn’t arrived yet.');
  if (guest.conversation) return success(guest.conversation.prompt, { guestId, conversation: guest.conversation });
  const history = guest.dialogueHistory;
  const topic = history.length % guestTopics[guestId].length;
  let opener = '';
  if (guest.served) opener = guest.thanks;
  else if (guest.asked && state.cooking?.recipeId === guest.recipeId && now < state.cooking.readyAt) {
    opener = guest.waitingLine;
  } else if (guest.asked && state.dishes[guest.recipeId] > 0) opener = guest.readyLine;
  const active = { topic, opener };
  state.dinerChats ??= {};
  state.dinerChats[guestId] = { active, history };
  const previousChats = state.orders?.[guestId]?.chats || 0;
  updateOrder(state, guestId, { chats: previousChats + 1 });
  const conversation = visibleConversation(guestId, active);
  return success(conversation.prompt, { guestId, conversation });
}

export function replyGuest(state, guestId, choiceId, now = Date.now()) {
  if (state.phase !== 'evening') return fail('The café opens in the evening.');
  const guest = findArrivedGuest(state, guestId, now);
  if (!guest) return fail('This guest hasn’t arrived yet.');
  if (!guest.conversation) return fail('Start a conversation with the guest first.');
  const index = guest.conversation.choices.findIndex(({ id }) => id === String(choiceId));
  if (index < 0) return fail('Choose a reply.');
  const dialogue = state.dinerChats[guestId];
  const selected = guestTopics[guestId][dialogue.active.topic].choices[index];
  const turn = {
    day: state.day, prompt: guest.conversation.prompt,
    reply: selected.reply, followup: selected.followup,
  };
  dialogue.history.push(turn);
  dialogue.active = null;
  return success(turn.followup, { guestId, turn });
}

export function serveOrder(state, guestId, now = Date.now()) {
  if (state.phase !== 'evening') return fail('The café opens in the evening.');
  const guest = findArrivedGuest(state, guestId, now);
  if (!guest) return fail('This guest hasn’t arrived yet.');
  if (guest.served) return fail('This guest has already been served.');
  if (!guest.asked) return fail('Ask for the guest’s order first.');
  const { recipeId } = guest;
  if (!state.dishes[recipeId]) return fail(`The guest’s ${RECIPES[recipeId].name} isn’t ready yet.`);
  const recipe = RECIPES[recipeId];
  updateOrder(state, guestId, { served: true });
  state.dishes[recipeId] -= 1;
  state.served += 1;
  state.coins += recipe.price;
  state.dinnerEarned += recipe.price;
  return success(`Served ${recipe.name} to ${guest.name} and earned ${recipe.price} shells.`, {
    recipeId, guestId, coins: recipe.price,
  });
}

export function serve(state, recipeId, now = Date.now()) {
  if (state.phase !== 'evening') return fail('The café opens in the evening.');
  const guest = getGuests(state, now).find(candidate =>
    candidate.arrived && candidate.asked && !candidate.served && candidate.recipeId === recipeId);
  return guest ? serveOrder(state, guest.id, now) : fail('No guest has ordered this dish yet.');
}

const FISHING_STORIES = [
  {
    title: 'A Letter from the Tide',
    body: 'An old letter in the wooden box bears a sketch of the harbor and two smudged paw prints. It reads, “To the next keeper of the post office. Whenever the weather turns, I leave the door light on late for anyone still at sea.” The former lighthouse keeper left the note.',
  },
  {
    title: 'The Ticket That Drifted Home',
    body: 'You fish a faded ticket out of a floating wooden box. The back reads, “At last, I’m on the one that takes me home.” At the harbor you slip the ticket into the map by the window.',
  },
  {
    title: 'For Those Sailing Home',
    body: 'In the wooden box, colored thread is wound around a pencil. Someone carved a seating plan into the lid, saving the best view of the sea for people on their first voyage.',
  },
];

function restoreLakeFishing(state, legacy) {
  const trial = state.lakeFishing;
  const validDate = (day) => Number.isSafeInteger(day) && day > 0 && day <= state.day;
  const validCount = (count) => Number.isSafeInteger(count) && count > 0 && count <= state.day;
  if (!validDate(state.lakeFishingLastDay)) state.lakeFishingLastDay = null;
  if (!validCount(state.lakeFishingStreak)) state.lakeFishingStreak = 0;
  if (legacy && state.used?.['fish-lake']) {
    state.lakeFishingLastDay = state.day;
    state.lakeFishingStreak = 1;
  }
  if (!trial || typeof trial.pointId !== 'string' || !trial.pointId || !validDate(trial.day) ||
      !validCount(trial.streak) || !Number.isFinite(trial.startedAt) || !Number.isFinite(trial.readyAt) ||
      trial.readyAt <= trial.startedAt || (trial.item !== null && !LAKE_FISH.includes(trial.item))) {
    state.lakeFishing = null;
  } else {
    if (trial.day >= (state.lakeFishingLastDay || 0)) {
      state.lakeFishingLastDay = trial.day;
      state.lakeFishingStreak = trial.streak;
    }
    if (trial.day === state.day) {
      state.used ??= {};
      state.used[trial.pointId] = true;
    }
  }
  if (state.lakeFishingLastDay === null || state.day > state.lakeFishingLastDay + 1) state.lakeFishingStreak = 0;
}

export function lakeFishingStatus(state, point, now = Date.now()) {
  if (point?.mode !== 'shore' || typeof point.id !== 'string' || !point.id) {
    return fail('Go to the shore of Stillwater Lake to cast your line.');
  }
  const current = state.lakeFishing;
  if (current) {
    const remainingMs = Math.max(0, current.readyAt - now);
    return fail(remainingMs ? 'You’re still waiting for a bite.' : 'Your line is ready to reel in.', {
      pending: true, readyAt: current.readyAt, remainingMs,
    });
  }
  if (state.lakeFishingLastDay === state.day || state.used?.[point.id]) {
    return fail('You’ve fished at Stillwater Lake today. Come back tomorrow.');
  }
  const streak = state.lakeFishingLastDay === state.day - 1 ? (state.lakeFishingStreak || 1) + 1 : 1;
  return success('You can cast your line at Stillwater Lake.', {
    streak, blankChance: streak >= 3 ? LAKE_EMPTY_CHANCE : 0, durationMs: LAKE_WAIT_MS,
  });
}

export function startLakeFishing(state, point, now = Date.now(), random = Math.random) {
  const status = lakeFishingStatus(state, point, now);
  if (!status.ok) return status;
  if (!Number.isFinite(now)) return fail('The timer could not start. Try casting again.');
  const { streak, blankChance, durationMs } = status;
  const blank = blankChance > 0 && random() < blankChance;
  const item = blank ? null : LAKE_FISH[Math.min(LAKE_FISH.length - 1, Math.floor(random() * LAKE_FISH.length))];
  const cast = { pointId: point.id, day: state.day, startedAt: now, readyAt: now + durationMs, streak, blankChance };
  state.lakeFishing = { ...cast, item };
  state.lakeFishingLastDay = cast.day;
  state.lakeFishingStreak = streak;
  state.used ??= {};
  state.used[point.id] = true;
  state.fishingCount += 1;
  return success('Your float is in the water. Watch for a little tug.', { ...cast, durationMs });
}

export function completeLakeFishing(state, now = Date.now()) {
  const current = state.lakeFishing;
  if (!current) return fail('You don’t have a line in the lake.');
  if (!Number.isFinite(now)) return fail('The timer is unavailable.');
  if (now < current.readyAt) {
    const remainingMs = current.readyAt - now;
    return fail(`${Math.ceil(remainingMs / 1000)} seconds remaining.`, {
      pending: true, remainingMs, readyAt: current.readyAt,
    });
  }
  const { item, streak } = current;
  state.lakeFishing = null;
  if (!item) return success('You reeled in an empty line.', { item: null, quantity: 0, empty: true, streak });
  addStock(state, item);
  return success(`Caught 1 × ${ITEMS[item].name}.`, { item, quantity: 1, empty: false, streak });
}

export function fish(state, point, random = Math.random, now = Date.now()) {
  if (!point || typeof point.id !== 'string') return fail('Sail closer to a fishing spot.');
  if (point.mode === 'shore') return startLakeFishing(state, point, now, random);
  if (state.used[point.id]) return fail('You’ve fished here today. Try a different spot.');
  state.used[point.id] = true;
  state.fishingCount += 1;
  state.totalFishing += 1;

  const treasure = state.totalFishing === 2 || (state.totalFishing > 2 && random() < 0.22);
  if (treasure) {
    const story = FISHING_STORIES[state.treasureCount];
    state.treasureCount += 1;
    state.coins += 8;
    if (story) state.journal.push({ day: state.day, ...story });
    return success('You found a treasure chest with 8 shells.' + (story ? ` “${story.title}” was saved to Field Notes.` : ''),
      { treasure: true, coins: 8, story });
  }

  const quantity = state.forecast.tide === 'low' && random() < 0.3 ? 2 : 1;
  addStock(state, 'fish', quantity);
  return success(`Caught ${quantity} × Sea fish.`, { item: 'fish', quantity });
}

export function advance(state, random = Math.random, now = Date.now()) {
  if (state.phase === 'morning') {
    state.phase = 'afternoon';
    return success(`The post office is open. Letters in today’s inbox: ${getLetters(state).length}.`);
  }
  if (state.phase === 'afternoon') {
    state.phase = 'evening';
    state.dinnerStartedAt = now;
    state.dinnerRecipes = dinnerMenu(state);
    return success(`The café is open. Tonight’s expected guests: ${guestCount(state)}.`);
  }
  state.lastDay = {
    day: state.day, guests: guestCount(state), served: state.served, letters: Object.keys(state.letters).length,
    salary: salary(state), dinnerEarned: state.dinnerEarned,
  };
  ensureLedger(state);
  state.day += 1;
  if (state.lakeFishingLastDay !== null && state.day > state.lakeFishingLastDay + 1) {
    state.lakeFishingStreak = 0;
  }
  const expired = expireStock(state);
  state.phase = 'morning';
  state.forecast = state.nextForecast;
  state.nextForecast = randomForecast(random);
  state.used = {};
  state.letters = {};
  state.bought = {};
  state.served = 0;
  state.orders = {};
  state.dinnerStartedAt = null;
  state.dinnerRecipes = null;
  state.fishingCount = 0;
  state.dinnerEarned = 0;
  const discarded = Object.entries(expired).map(([item, quantity]) => `${quantity} × ${ITEMS[item].name}`);
  return success(`Day ${state.day}. Foraging spots have replenished. ` +
    (discarded.length ? `Expired ingredients cleared: ${discarded.join(', ')}.` : 'Check today’s weather before heading out.'),
  { expired });
}
