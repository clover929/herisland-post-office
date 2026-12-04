import { HALL_PROFILES, fameLetter } from './hall-of-fame.js';
import { guestTopics } from './diner-dialogue.js';
import { orchardDaysRemaining, ORCHARD_GROWTH_DAYS } from './orchard-growth.js';
import { createCabinState } from './cabin-state.js';

const SAVE_KEY = 'herisland-graybox-v1';
const ARRIVAL_INTERVAL = 4000;
const STOCK_LIFETIME = 2;
const LAKE_WAIT_MS = 9000;
const LAKE_EMPTY_CHANCE = .20;
const LAKE_FISH = ['trout', 'perch', 'carp'];

export const ITEMS = {
  rice: { name: '米', price: 4, limit: 8 },
  mushroom: { name: '蘑菇', price: 6, limit: 1 },
  herb: { name: '香草', price: 4, limit: 2 },
  berry: { name: '浆果', price: 5, limit: 1 },
  clam: { name: '蛤蜊', price: 8, limit: 1 },
  fish: { name: '海鱼', price: 10, limit: 1 },
  potato: { name: '土豆', price: 5, limit: 2 },
  egg: { name: '鸡蛋', price: 5, limit: 1 },
  tomato: { name: '番茄', price: 5, limit: 1 },
  chestnut: { name: '栗子', price: 6, limit: 0 },
  pineMushroom: { name: '松茸', price: 12, limit: 0 },
  cheese: { name: '奶酪', price: 14, limit: 1 },
  poultry: { name: '鸡肉', price: 19, limit: 1 },
  trout: { name: '湖鳟鱼', price: 12, limit: 0 },
  perch: { name: '鲈鱼', price: 11, limit: 0 },
  carp: { name: '鲤鱼', price: 9, limit: 0 },
  apple: { name: '苹果', price: 6, limit: 0 },
  cherry: { name: '车厘子', price: 7, limit: 0 },
  lemon: { name: '柠檬', price: 6, limit: 0 },
};

export const RECIPES = {
  mushroomRice: {
    id: 'mushroomRice', name: '蘑菇饭', ingredients: { rice: 2, mushroom: 1 },
    price: 10, unlockDay: 1, duration: 36000, description: '蘑菇炒香后和米一起焖煮。',
    steps: ['把蘑菇洗净切片。', '炒出蘑菇香气，加入淘过的米和水焖煮。', '米饭熟透后拌匀盛碗。'],
  },
  herbRice: {
    id: 'herbRice', name: '香草饭', ingredients: { rice: 2, herb: 1 },
    price: 8, unlockDay: 1, duration: 30000, description: '热饭拌上刚切碎的香草。',
    steps: ['把米煮熟，香草切细。', '趁米饭温热时拌入香草，再盛入碗里。'],
  },
  potatoSoup: {
    id: 'potatoSoup', name: '土豆浓汤', ingredients: { potato: 2, herb: 1 },
    price: 11, unlockDay: 1, duration: 40000, description: '土豆煮软压成细泥，再煮成一碗香草浓汤。',
    steps: ['土豆去皮切小块，倒入清水。', '小火煮软后压成细泥，拌入香草。', '再煮开一次，趁热盛碗。'],
  },
  berryPorridge: {
    id: 'berryPorridge', name: '浆果米粥', ingredients: { rice: 1, berry: 1, herb: 1 },
    price: 10, unlockDay: 2, duration: 47000, description: '小火熬米粥，起锅时拌入浆果和少许切碎的香草。',
    steps: ['米加水小火熬至软糯。', '洗净浆果，切一些香草。', '离火前拌入浆果和香草。'],
  },
  clamSoup: {
    id: 'clamSoup', name: '香草蛤蜊汤', ingredients: { clam: 1, herb: 1, potato: 1 },
    price: 13, unlockDay: 3, duration: 53000, description: '蛤蜊汤煮软土豆，再加一把香草。',
    steps: ['蛤蜊吐沙洗净，土豆切丁。', '加水煮至蛤蜊开口，捞去未开口的蛤蜊。', '用蛤蜊汤煮软土豆，再加入切碎的香草。'],
  },
  fishRice: {
    id: 'fishRice', name: '香草煎鱼配饭', ingredients: { fish: 1, herb: 1, rice: 1 },
    price: 14, unlockDay: 4, duration: 56000, description: '海鱼煎到两面金黄，佐以香草和热饭。',
    steps: ['煮好米饭，给鱼去骨并擦干。', '热锅把鱼煎至两面金黄，撒上香草。', '把鱼放在盛好的米饭旁。'],
  },
  tomatoEgg: {
    id: 'tomatoEgg', name: '番茄炒蛋', ingredients: { tomato: 1, egg: 2 },
    price: 12, unlockDay: 2, duration: 44000, description: '嫩鸡蛋裹上炒出的番茄汁。',
    steps: ['打散鸡蛋，把番茄切成小块。', '鸡蛋炒到刚刚凝固，先盛出。', '炒软番茄，再倒回鸡蛋一起拌匀。'],
  },
  clamPotatoStew: {
    id: 'clamPotatoStew', name: '番茄蛤蜊炖土豆', ingredients: { clam: 1, potato: 1, herb: 1, tomato: 1 },
    price: 18, unlockDay: 5, duration: 69000, description: '土豆吸足番茄与蛤蜊的汤汁，最后撒香草。',
    steps: ['蛤蜊吐沙洗净，土豆和番茄切块。', '蛤蜊先煮开口，留下汤汁，把未开口的丢掉。', '取汤汁炖熟番茄和土豆，再加入蛤蜊和香草。'],
  },
  chestnutRice: {
    id: 'chestnutRice', name: '松茸栗子饭', ingredients: { chestnut: 1, pineMushroom: 1, rice: 1, herb: 1 },
    price: 21, unlockDay: 6, duration: 72000, description: '栗子和松茸一起入锅，煮出带山林香气的米饭。',
    steps: ['栗子剥壳，松茸刷净切薄片。', '把松茸稍炒，和栗子、淘好的米一起焖。', '等米粒吸足汤汁，拌香草翻松。'],
  },
  cheeseTrout: {
    id: 'cheeseTrout', name: '奶酪焗湖鳟', ingredients: { trout: 1, cheese: 1, potato: 1, tomato: 1, herb: 1 },
    price: 30, unlockDay: 7, duration: 88000, description: '湖鳟铺在土豆和番茄上，烤到奶酪融化。',
    steps: ['给湖鳟去骨，土豆和番茄切薄片。', '用土豆和番茄打底，放上调过味的湖鳟。', '撒奶酪和香草，烤至鱼肉熟透、奶酪上色。'],
  },
  roastPoultry: {
    id: 'roastPoultry', name: '栗子松茸烤鸡', ingredients: { poultry: 1, chestnut: 1, pineMushroom: 1, cheese: 1, herb: 1 },
    price: 41, unlockDay: 8, duration: 90000, description: '嫩鸡和栗子、松茸同烤，出炉前撒香草。',
    steps: ['栗子剥壳，松茸切片，鸡肉用香草调味。', '把栗子、松茸和鸡肉一起入炉，烤至鸡肉熟透。', '撒少量奶酪短焗，出炉后稍放片刻再分切。'],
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
    id: 'yao', name: '阿遥', greeting: '我能坐在靠窗的位置吗？想再看一会儿海。',
    notes: ['今天浪把我的脚印抹掉了三次。', '邮局的猫趴在窗台上，跟我对视了好久。'],
    waiting: '不着急。外面那层薄雾正慢慢散呢。',
    thanks: '吃饱了正好沿海边走回去。谢谢你。',
  },
  {
    id: 'lin', name: '林婶', greeting: '今天我顺着饭香走过来了。',
    notes: ['我试着把面包烤得浅一点。孩子说闻着像夏天。', '你门口那盆香草发新叶了，记得让它晒晒太阳。'],
    waiting: '我坐着歇歇，刚好等脚跟暖起来。',
    thanks: '碗捧在手里真暖。明天路过我给你捎面包。',
  },
  {
    id: 'mo', name: '茉茉', greeting: '今晚我给自己留了两个小时，可以慢慢吃。',
    notes: ['今天在海边遇到一个人画云，她说画不完也没关系。', '我想试试把剪下来的布头缝成杯垫。'],
    waiting: '放心做，我还没把窗外那朵云看够。',
    thanks: '这顿饭吃得真舒服。我下次还想坐这里。',
  },
  {
    id: 'he', name: '小禾', greeting: '外头起风了，我想吃口热的。',
    notes: ['今天有人把我认成我姐姐，我俩笑了一路。', '我发现一条回家的小路，两侧的草比膝盖还高。'],
    waiting: '厨房那边有好香的味道。我等着就好。',
    thanks: '谢谢，连手指都暖和起来了。',
  },
  {
    id: 'ti', name: '晓缇', greeting: '我可以把记事本也放在桌上吗？',
    notes: ['我记下了雨停的时间，因为那时候忽然听见了好多鸟叫。', '想在信封里夹张画，可总觉得画得太随意。'],
    waiting: '我可以趁这会儿把刚想到的句子记下来。',
    thanks: '我会记得今天这顿晚饭，还会记得窗外的光。',
  },
  {
    id: 'xue', name: '映雪', greeting: '码头刚收工，你这儿还有座吗？',
    notes: ['今天帮一位第一次坐船的人选了靠海的座位。', '码头新刷的漆在下午看起来像淡紫色。'],
    waiting: '今天在码头站了一整天，等菜的时候总算能坐会儿。',
    thanks: '谢谢，明天我要早点下班再来。',
  },
  {
    id: 'lu', name: '阿鹭', greeting: '我把湿雨伞放在门边，先来看看今天吃什么。',
    notes: ['我买了双黄色雨靴。后来发现它们是陪我出门的好理由。', '海边只剩两串脚印，其中一串大概是猫的。'],
    waiting: '我去看看伞收好没。你慢慢来。',
    thanks: '吃完这一碗，我好像不怕外头的风了。',
  },
  {
    id: 'zhi', name: '栀栀', greeting: '我刚从港口出来，有点饿了。',
    notes: ['师傅今天让我自己系第一根缆绳，居然没松。', '有只猫一路跟到码头，连我蹲下来它也跟着蹲。'],
    waiting: '从这里可以看见桅杆。小时候我以为那是一排针。',
    thanks: '下次出海前我还想来吃一碗。',
  },
];

const DAILY = [
  {
    id: 'first-swim', sender: '阿遥', title: '一个人下水也可以吗？',
    body: '我给自己买了件海蓝色泳衣。朋友临时去不了，但我还是想游。到了沙滩边又有点不好意思，一个人下水会显得很奇怪吗？',
    replies: ['挑一处有救生员的地方，去享受你的海。', '可以先在岸边走走，等自己想下水的时候。'],
  },
  {
    id: 'the-bread', sender: '林婶', title: '今天的面包烤得特别好',
    body: '开炉时闻到一点焦香，原本以为又烤坏了。切开一看，里面的气孔像岛上的小路。我留了半块给隔壁刚下船的姑娘。',
    replies: ['能收到热面包，她今天一定很开心。', '下次我也想尝尝有岛屿小路的面包。'],
  },
  {
    id: 'at-the-counter', sender: '茉茉', title: '我喜欢我的短头发',
    body: '在镇上剪了头发，邻居问我是不是失恋了。其实我只是觉得短发好洗。那一刻我没答话，走回家才想到，喜欢就是理由。',
    replies: ['下次想答的话，就说「因为我喜欢」。', '你也可以笑一笑，把这个理由留给自己。'],
  },
  {
    id: 'own-evening', sender: '小禾', title: '想留一个晚上给自己',
    body: '家里常常默认我会帮忙照看小朋友。我心疼姐姐，可我也想有一个不用看钟的晚上，煮碗面、坐在窗边发会儿呆。',
    replies: ['提前和姐姐商量，给自己划出一个晚上。', '你能心疼姐姐，也能说出自己需要休息。'],
  },
  {
    id: 'bird-window', sender: '晓缇', title: '窗台的小客人',
    body: '今早有一只鸟站在窗台，我不敢动，只能端着凉掉的茶看它。它跳了四步，啄了啄花盆，飞走了。下午我还在想那四步。',
    replies: ['四步够写一封很好看的信了。', '明天也给窗台留一小段时间吧。'],
  },
  {
    id: 'first-question', sender: '映雪', title: '开口之前',
    body: '今天码头开会，有个问题我憋了半天。主持人收本子的时候，另一个女孩问了同一件事。我突然发现，也许还有更多人在等那个问题。',
    replies: ['下次可以先把问题写在本子上，找个时机读出来。', '如果你愿意，散会后去和她聊聊吧。'],
  },
  {
    id: 'rain-boots', sender: '阿鹭', title: '送你一点雨后的颜色',
    body: '我穿着黄色雨靴走过整条街，积水把邮局门框照成了淡紫色。想送你这段颜色，就把它写进了信里。',
    replies: ['收到，我会留意邮局前的那片积水。', '下次雨停后，我也想去走一走。'],
  },
  {
    id: 'new-apprentice', sender: '栀栀', title: '比想象中晚一点开始',
    body: '我决定去学修船。同事说这时候重新当学徒太迟了。我试着想象自己明年还留在原地，发现那样更难过。',
    replies: ['可以先问问老师傅，一堂课需要准备什么。', '你有权向自己想过的生活走一点。'],
  },
];

const firstCorrespondents = ['jane-goodall', 'wang-zhenyi', 'tu-youyou', 'marie-curie'];
const profilesBySlug = new Map(HALL_PROFILES.map((profile) => [profile.slug, profile]));
const letterRotation = [
  ...firstCorrespondents.map((slug) => profilesBySlug.get(slug)),
  ...HALL_PROFILES.filter(({ slug }) => !firstCorrespondents.includes(slug)),
];
const profilesByLetter = new Map(HALL_PROFILES.map(profile => [fameLetter(profile).id, profile]));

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
      greeting: diner.greeting, orderLine: '我想要一份' + recipe.name + '。',
      chatLine: diner.notes[(progress.chats || 0) % diner.notes.length],
      waitingLine: diner.waiting,
      readyLine: '好香，我闻到了' + recipe.name + '的味道。',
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
    return fail('寄信人补充了一条线索。' + letter.hints[0], { pending: true });
  }
  return null;
}

function recordProfile(state, slug) {
  state.fameArchive ??= {};
  state.fameArchive[slug] = true;
}

export function markFamePractice(state, slug, choice) {
  const profile = profilesBySlug.get(slug);
  if (!profile) return fail('名人馆里没有找到这封信。');
  const letter = fameLetter(profile);
  const hint = checkFameReply(letter, choice);
  if (hint) return hint;
  recordProfile(state, slug);
  return success('这封信已收入名人馆。');
}

export function markLetter(state, id, choiceOrReply) {
  if (state.phase !== 'afternoon') return fail('下午是邮局收信的时间。');
  if (Object.hasOwn(state.letters, id)) return fail('这封信已经处理过了。');
  const letter = getLetters(state).find(candidate => candidate.id === id);
  if (!letter) return fail('今天的信箱里没有这封信。');

  if (letter.type === 'famous') {
    const hint = checkFameReply(letter, choiceOrReply);
    if (hint) return hint;
  } else if (!letter.replies.includes(choiceOrReply)) {
    return fail('请选一段回信。');
  }

  state.letters[id] = letter.type === 'famous' ? letter.answer : choiceOrReply;
  state.coins += 2;
  if (letter.type === 'famous') {
    recordProfile(state, letter.slug);
    return success('信件已寄出，收到 2 贝币工钱。', { coins: 2, fact: letter.fact, answer: letter.answer });
  }
  return success('回信已寄出，收到 2 贝币工钱。', { coins: 2 });
}

export function forageStatus(state, point) {
  if (!point || !Object.hasOwn(ITEMS, point.item)) return fail('这里没有可采集的食材。');
  if (point.area === 'orchard') {
    const days = orchardDaysRemaining(state.day, state.orchardHarvests?.[point.id]);
    if (days) return fail(ITEMS[point.item].name + '正在长大，' + days + ' 天后可以采摘。', { days });
    return success('这棵树的' + ITEMS[point.item].name + '已经成熟。');
  }
  if (state.used[point.id]) return fail('今天已经采过这里了，明早会重新长出。');
  if (point.lowOnly && state.forecast.tide !== 'low') return fail('潮水盖住了这片滩涂，退潮时再来。');
  if (point.sunClosed && isSunny(state)) return fail('晴天散步的人多，这一处已被采完。');
  return success('可以采集' + ITEMS[point.item].name + '。');
}

export function forage(state, point) {
  const status = forageStatus(state, point);
  if (!status.ok) return status;
  const quantity = point.amount || 1;
  if (!addStock(state, point.item, quantity)) return fail('这处食材还不能采集。');
  if (point.area === 'orchard') {
    state.orchardHarvests ??= {};
    state.orchardHarvests[point.id] = state.day;
    return success('采到了 ' + quantity + ' 份' + ITEMS[point.item].name +
      '。这棵树 ' + ORCHARD_GROWTH_DAYS + ' 天后再次成熟。', { item: point.item, quantity });
  }
  state.used[point.id] = true;
  return success('采到了 ' + quantity + ' 份' + ITEMS[point.item].name + '。', { item: point.item, quantity });
}

export function shopRemaining(state, item) {
  return Math.max(0, (ITEMS[item]?.limit || 0) - (state.bought[item] || 0));
}

export function buy(state, item) {
  if (!Object.hasOwn(ITEMS, item)) return fail('商店今天没有这件货。');
  const product = ITEMS[item];
  if (!product.limit) return fail('这里今天不卖' + product.name + '。');
  if (!shopRemaining(state, item)) return fail(product.name + '今天卖完了。');
  if (state.coins < product.price) return fail('贝币不足，可以采集一些食材来交换。');
  state.coins -= product.price;
  addStock(state, item);
  state.bought[item] = (state.bought[item] || 0) + 1;
  return success('买了 1 份' + product.name + '。', { item, quantity: 1, coins: -product.price });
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
  if (!Object.hasOwn(TRADES, tradeId)) return fail('这笔交换无法达成。');
  const offer = TRADES[tradeId];
  if (!exchangeStock(state, offer.give, offer.receive)) return fail('食材还没凑齐，可以去岛上采集。');
  return success('换到了 ' + offer.receive.rice + ' 份米。', { received: offer.receive });
}

export function skillAvailable(state, recipeId) {
  return Object.hasOwn(RECIPES, recipeId) && state.day >= RECIPES[recipeId].unlockDay;
}

function isCookingJob(job) {
  return job && Object.hasOwn(RECIPES, job.recipeId) && Number.isFinite(job.startedAt) &&
    Number.isFinite(job.readyAt) && job.readyAt >= job.startedAt;
}

export function startCooking(state, recipeId, now = Date.now()) {
  if (!Object.hasOwn(RECIPES, recipeId)) return fail('食谱本里没有这道菜。');
  const recipe = RECIPES[recipeId];
  if (state.cooking) return fail('灶上已经有一道菜了。', { readyAt: state.cooking.readyAt });
  if (!skillAvailable(state, recipeId)) return fail('第 ' + recipe.unlockDay + ' 天可以学会这道菜。');
  if (!hasStock(state, recipe.ingredients)) return fail('食材还没凑齐。');
  for (const [item, quantity] of Object.entries(recipe.ingredients)) consumeStock(state, item, quantity);
  state.cooking = { recipeId, startedAt: now, readyAt: now + recipe.duration };
  return success(recipe.name + '已经下锅。', { ...state.cooking });
}

export function completeCooking(state, now = Date.now()) {
  const job = state.cooking;
  if (!job) return fail('灶上没有正在做的菜。');
  if (now < job.readyAt) {
    const remainingMs = job.readyAt - now;
    return fail('还要 ' + Math.ceil(remainingMs / 1000) + ' 秒。', {
      pending: true, remainingMs, readyAt: job.readyAt,
    });
  }
  const { recipeId } = job;
  state.dishes[recipeId] = (state.dishes[recipeId] || 0) + 1;
  state.cooking = null;
  return success(RECIPES[recipeId].name + '做好了。', { recipeId });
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
  if (state.phase !== 'evening') return fail('餐厅傍晚开张。');
  const guest = findArrivedGuest(state, guestId, now);
  if (!guest) return fail('这位客人还没到店。');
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
  if (state.phase !== 'evening') return fail('餐厅傍晚开张。');
  const guest = findArrivedGuest(state, guestId, now);
  if (!guest) return fail('这位客人还没到店。');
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
  if (state.phase !== 'evening') return fail('餐厅傍晚开张。');
  const guest = findArrivedGuest(state, guestId, now);
  if (!guest) return fail('这位客人还没到店。');
  if (!guest.conversation) return fail('先和客人聊一句吧。');
  const index = guest.conversation.choices.findIndex(({ id }) => id === String(choiceId));
  if (index < 0) return fail('请选择一条回复。');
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
  if (state.phase !== 'evening') return fail('餐厅傍晚开张。');
  const guest = findArrivedGuest(state, guestId, now);
  if (!guest) return fail('这位客人还没到店。');
  if (guest.served) return fail('这桌已经上过菜了。');
  if (!guest.asked) return fail('先问问这位客人想吃什么。');
  const { recipeId } = guest;
  if (!state.dishes[recipeId]) return fail('这位客人点的' + RECIPES[recipeId].name + '还没做好。');
  const recipe = RECIPES[recipeId];
  updateOrder(state, guestId, { served: true });
  state.dishes[recipeId] -= 1;
  state.served += 1;
  state.coins += recipe.price;
  state.dinnerEarned += recipe.price;
  return success('为' + guest.name + '端上一份' + recipe.name + '，收到 ' + recipe.price + ' 贝币。', {
    recipeId, guestId, coins: recipe.price,
  });
}

export function serve(state, recipeId, now = Date.now()) {
  if (state.phase !== 'evening') return fail('餐厅傍晚开张。');
  const guest = getGuests(state, now).find(candidate =>
    candidate.arrived && candidate.asked && !candidate.served && candidate.recipeId === recipeId);
  return guest ? serveOrder(state, guest.id, now) : fail('还没有客人点这道菜。');
}

const FISHING_STORIES = [
  {
    title: '潮汐来信',
    body: '木匣里有一封旧信，纸上画着海港，还有两团猫爪印。信里写着：「给下一位邮局主人。每当天气转坏，我就把门口的灯留到很晚，照给还在海上的人看。」留下字条的是从前的灯塔守望人。',
  },
  {
    title: '漂回来的船票',
    body: '从漂浮的小木盒里捞出一张发白的船票，背面写着：「终于有一天，我搭的是开回家的这一班。」你回到港口，把船票夹进窗边的地图。',
  },
  {
    title: '给返航的人',
    body: '木匣里的彩线绕着一支铅笔。有人在匣盖上刻下了座位图，把最好看海的位置留给了第一次出海的人。',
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
    return fail('请到静水湖的岸边抛竿。');
  }
  const current = state.lakeFishing;
  if (current) {
    const remainingMs = Math.max(0, current.readyAt - now);
    return fail(remainingMs ? '鱼竿还在等鱼咬钩。' : '这一竿已经可以收了。', {
      pending: true, readyAt: current.readyAt, remainingMs,
    });
  }
  if (state.lakeFishingLastDay === state.day || state.used?.[point.id]) {
    return fail('静水湖今天已经钓过了，明天可以再来。');
  }
  const streak = state.lakeFishingLastDay === state.day - 1 ? (state.lakeFishingStreak || 1) + 1 : 1;
  return success('可以在静水湖抛竿。', {
    streak, blankChance: streak >= 3 ? LAKE_EMPTY_CHANCE : 0, durationMs: LAKE_WAIT_MS,
  });
}

export function startLakeFishing(state, point, now = Date.now(), random = Math.random) {
  const status = lakeFishingStatus(state, point, now);
  if (!status.ok) return status;
  if (!Number.isFinite(now)) return fail('暂时无法计时，请再抛一次竿。');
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
  return success('浮标落下了，等它轻轻一颤。', { ...cast, durationMs });
}

export function completeLakeFishing(state, now = Date.now()) {
  const current = state.lakeFishing;
  if (!current) return fail('湖畔没有正在等待的鱼竿。');
  if (!Number.isFinite(now)) return fail('暂时无法读到计时。');
  if (now < current.readyAt) {
    const remainingMs = current.readyAt - now;
    return fail('还要等 ' + Math.ceil(remainingMs / 1000) + ' 秒。', {
      pending: true, remainingMs, readyAt: current.readyAt,
    });
  }
  const { item, streak } = current;
  state.lakeFishing = null;
  if (!item) return success('收竿了。这一竿没有鱼。', { item: null, quantity: 0, empty: true, streak });
  addStock(state, item);
  return success('收竿钓到 1 条' + ITEMS[item].name + '。', { item, quantity: 1, empty: false, streak });
}

export function fish(state, point, random = Math.random, now = Date.now()) {
  if (!point || typeof point.id !== 'string') return fail('把帆船驶近一个垂钓点。');
  if (point.mode === 'shore') return startLakeFishing(state, point, now, random);
  if (state.used[point.id]) return fail('今天已经在这里钓过了，换一处试试。');
  state.used[point.id] = true;
  state.fishingCount += 1;
  state.totalFishing += 1;

  const treasure = state.totalFishing === 2 || (state.totalFishing > 2 && random() < 0.22);
  if (treasure) {
    const story = FISHING_STORIES[state.treasureCount];
    state.treasureCount += 1;
    state.coins += 8;
    if (story) state.journal.push({ day: state.day, ...story });
    return success('钓到了一个宝箱，里面有 8 贝币。' + (story ? '「' + story.title + '」已记进手记。' : ''),
      { treasure: true, coins: 8, story });
  }

  const quantity = state.forecast.tide === 'low' && random() < 0.3 ? 2 : 1;
  addStock(state, 'fish', quantity);
  return success('钓到了 ' + quantity + ' 份海鱼。', { item: 'fish', quantity });
}

export function advance(state, random = Math.random, now = Date.now()) {
  if (state.phase === 'morning') {
    state.phase = 'afternoon';
    return success('邮局开门了，今天有 ' + getLetters(state).length + ' 封信。');
  }
  if (state.phase === 'afternoon') {
    state.phase = 'evening';
    state.dinnerStartedAt = now;
    state.dinnerRecipes = dinnerMenu(state);
    return success('餐厅开张了，今晚预计有 ' + guestCount(state) + ' 位客人。');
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
  const discarded = Object.entries(expired).map(([item, quantity]) => ITEMS[item].name + ' ' + quantity + ' 份');
  return success('第 ' + state.day + ' 天。新的采集点已补充。' +
    (discarded.length ? '已清理过期食材：' + discarded.join('、') + '。' : '先看看今天的天气吧。'),
  { expired });
}
