import { findHobby } from './hobby-courses.js';

export const CABIN_OUTFITS = [
  { id: 'original', name: 'Apricot Postal Uniform', colors: ['#dba663', '#332a22', '#79543e'] },
  { id: 'sea', name: 'Tide Blue', colors: ['#6a879a', '#304c63', '#e2d1ab'] },
  { id: 'moss', name: 'Pine Green', colors: ['#738b65', '#435847', '#c1a267'] },
  { id: 'berry', name: 'Berry Red', colors: ['#ac6372', '#672f47', '#e2b699'] },
];

export const CABIN_CATS = [
  { id: 'gray', name: 'Gray Cat' },
  { id: 'tabby', name: 'Tabby' },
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
      return `Now wearing ${CABIN_OUTFITS.find(({ id }) => id === value).name}.`;
    }
    case 'feed': {
      if (!catIds.has(value) || cabin.fedOn[value] === state.day) return null;
      cabin.fedOn[value] = state.day;
      return `${CABIN_CATS.find(({ id }) => id === value).name} has eaten for today.`;
    }
    case 'clean':
      if (cabin.litterCleanedOn === state.day) return null;
      cabin.litterCleanedOn = state.day;
      return 'The litter box is clean.';
    case 'wall': {
      if (!Number.isInteger(slot) || slot < 0 || slot >= slots) return null;
      const hobby = findHobby(value);
      if (value && !hobby) return null;
      const next = hobby?.id ?? null;
      if (cabin.wall[slot] === next) return null;
      cabin.wall[slot] = next;
      return hobby ? `Put the ${hobby.name} item on display.` : 'Put away the item in this spot.';
    }
    default: return null;
  }
}
