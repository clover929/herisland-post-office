import { ITEMS, addStock, exchangeStock } from './game.js';

const checkpoints = ['herd-meadow', 'herd-creek', 'herd-fold'];
const chickenPrice = 6;
const hens = new Set(['hen-white', 'hen-russet', 'hen-speckled']);
export const ranchTrades = [
  { item: 'potato', quantity: 1 },
  { item: 'herb', quantity: 1 },
];

function data(state) {
  state.ranch ??= {
    experience: 0, bonus: 0, lastCoopDay: null, missedDays: 0, checkedThrough: state.day - 1,
    day: state.day, permission: false, trades: 0, tending: false, stops: 0, pending: [],
    flocks: 0, eggs: 0, chickens: 0,
  };
  const record = state.ranch;
  if (record.day !== state.day) {
    Object.assign(record, { day: state.day, permission: false, trades: 0, tending: false, stops: 0, pending: [] });
  }
  return record;
}

function reward(record, count = 1) {
  record.experience += count * 10;
  record.bonus = Math.min(50, record.bonus + count * 5);
}

export function rollRanchDay(state) {
  const record = data(state);
  for (let day = record.checkedThrough + 1; day < state.day; day++) {
    if (record.lastCoopDay === day) {
      record.missedDays = 0;
    } else if (record.lastCoopDay !== null) {
      record.missedDays += 1;
      if (record.missedDays % 2 === 0) record.bonus = Math.max(0, record.bonus - 10);
    }
  }
  record.checkedThrough = state.day - 1;
}

export function visitCoop(state) {
  const record = data(state);
  if (record.lastCoopDay === state.day) return false;
  record.lastCoopDay = state.day;
  record.missedDays = 0;
  return true;
}

export function ranchStatus(state) {
  const record = data(state);
  return { ...record, nextId: record.tending ? checkpoints[record.stops] : null,
    totalStops: checkpoints.length, chickenPrice, settlement: record.pending.length * chickenPrice };
}

const result = (ok, message) => ({ ok, message });

export function runRanchAction(state, action, value) {
  const record = data(state);
  if (action === 'start-herd') {
    if (record.tending) return result(false, 'The flock is waiting for you to lead the way.');
    if (record.stops >= checkpoints.length) return result(false, 'You have already brought the flock back to the pen today.');
    record.tending = true;
    return result(true, 'Start in the meadow, stop at the trough at the foot of the slope, then return to the pen. Walk up to each marker and press E.');
  }
  if (action === 'guide-herd') {
    if (!record.tending || checkpoints[record.stops] !== value) return result(false, 'Go to the current herding marker first.');
    record.stops += 1;
    if (record.stops === checkpoints.length) {
      record.tending = false;
      record.flocks += 1;
      reward(record);
      return result(true, 'The flock is safely back in the pen. +10 Pasture XP.');
    }
    return result(true, 'The sheep are right behind you. Head to the next marker.');
  }
  if (action === 'ranch-trade') {
    const trade = ranchTrades.find(({ item }) => item === value);
    if (!trade || record.trades >= 1) return result(false, 'Ahe has traded all of today\'s cheese.');
    if (!exchangeStock(state, { [trade.item]: trade.quantity }, { cheese: 1 })) {
      return result(false, 'Bring one serving of ' + ITEMS[trade.item].name + ' to make the trade.');
    }
    record.trades += 1;
    return result(true, 'You traded for 1 serving of mountain cheese.');
  }
  if (action === 'nest-permission') {
    visitCoop(state);
    record.permission = true;
    return result(true, 'Shanshan says, “The eggs are in the nests in the yard. Go ahead, and remember to put the straw back when you are done.”');
  }
  if (action === 'egg-collected') {
    visitCoop(state);
    record.eggs += Number(value) || 1;
    reward(record);
    return result(true, '+10 Pasture XP.');
  }
  if (action === 'catch-hen') {
    if (!hens.has(value) || state.used[value]) return result(false, 'That hen is already waiting for you to settle up with Shanshan.');
    visitCoop(state);
    state.used[value] = true;
    record.pending.push(value);
    return result(true, 'You caught a hen. Settle up with Shanshan to take your chicken home.');
  }
  if (action === 'settle-hens') {
    const count = record.pending.length;
    if (!count) return result(false, 'Catch a hen in the coop yard first.');
    if (state.coins < count * chickenPrice) return result(false, 'You need more shells. Shanshan will keep the hens in the coop for now.');
    visitCoop(state);
    state.coins -= count * chickenPrice;
    addStock(state, 'poultry', count);
    record.pending = [];
    record.chickens += count;
    reward(record, count);
    return result(true, 'Paid ' + count * chickenPrice + ' shells for ' + count + (count === 1 ? ' serving' : ' servings') +
      ' of chicken. Pasture XP +' + count * 10 + '.');
  }
  return result(false, 'Talk to the shepherd or the coop keeper first.');
}
