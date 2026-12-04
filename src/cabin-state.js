import { findHobby } from './hobby-courses.js';

export const CABIN_OUTFITS = [
  { id: 'original', name: '杏色邮差装', colors: ['#dba663', '#332a22', '#79543e'] },
  { id: 'sea', name: '潮汐蓝', colors: ['#6a879a', '#304c63', '#e2d1ab'] },
  { id: 'moss', name: '松林绿', colors: ['#738b65', '#435847', '#c1a267'] },
  { id: 'berry', name: '莓果红', colors: ['#ac6372', '#672f47', '#e2b699'] },
];

export const CABIN_CATS = [
  { id: 'gray', name: '灰猫' },
  { id: 'tabby', name: '虎斑猫' },
];

const slots = 4;
const outfitIds = new Set(CABIN_OUTFITS.map(({ id }) => id));
const catIds = new Set(CABIN_CATS.map(({ id }) => id));

export function createCabinState(saved, day = 1) {
  const validDay = (value) => Number.isSafeInteger(value) && value > 0 && value <= day ? value : 0;
  return {
    outfit: outfitIds.has(saved?.outfit) ? saved.outfit : CABIN_OUTFITS[0].id,
    fedOn: Object.fromEntries(CABIN_CATS.map(({ id }) => [id, validDay(saved?.fedOn?.[id])])),
    litterCleanedOn: validDay(saved?.litterCleanedOn),
    wall: Array.from({ length: slots }, (_, index) => findHobby(saved?.wall?.[index])?.id ?? null),
  };
}

export function cabinView(state) {
  const { outfit, fedOn, litterCleanedOn, wall } = state.cabin;
  return {
    outfit,
    cats: CABIN_CATS.map((cat) => ({ ...cat, fed: fedOn[cat.id] === state.day })),
    litterClean: litterCleanedOn === state.day,
    wall: wall.map((id) => findHobby(id) ?? null),
  };
}

export function changeCabin(state, action, value, slot) {
  const cabin = state.cabin;
  switch (action) {
    case 'outfit': {
      if (!outfitIds.has(value) || cabin.outfit === value) return null;
      cabin.outfit = value;
      return `已换上「${CABIN_OUTFITS.find(({ id }) => id === value).name}」。`;
    }
    case 'feed': {
      if (!catIds.has(value) || cabin.fedOn[value] === state.day) return null;
      cabin.fedOn[value] = state.day;
      return `${CABIN_CATS.find(({ id }) => id === value).name}吃过今天的猫粮了。`;
    }
    case 'clean':
      if (cabin.litterCleanedOn === state.day) return null;
      cabin.litterCleanedOn = state.day;
      return '猫砂盆已经清理干净。';
    case 'wall': {
      if (!Number.isInteger(slot) || slot < 0 || slot >= slots) return null;
      const hobby = findHobby(value);
      if (value && !hobby) return null;
      const next = hobby?.id ?? null;
      if (cabin.wall[slot] === next) return null;
      cabin.wall[slot] = next;
      return hobby ? `已摆好「${hobby.name}」的展品。` : '已收起这个展示位的物品。';
    }
    default: return null;
  }
}
