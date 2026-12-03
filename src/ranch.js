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
    if (record.tending) return result(false, '羊群正在等你带路。');
    if (record.stops >= checkpoints.length) return result(false, '今天已经把羊群赶回圈里了。');
    record.tending = true;
    return result(true, '从草甸出发，再到坡脚的饮水处，最后回羊圈。走近标记按 E。');
  }
  if (action === 'guide-herd') {
    if (!record.tending || checkpoints[record.stops] !== value) return result(false, '请先到当前放牧标记。');
    record.stops += 1;
    if (record.stops === checkpoints.length) {
      record.tending = false;
      record.flocks += 1;
      reward(record);
      return result(true, '羊群平安回圈。牧场经验 +10。');
    }
    return result(true, '羊群跟上了。到下一个标记继续。');
  }
  if (action === 'ranch-trade') {
    const trade = ranchTrades.find(({ item }) => item === value);
    if (!trade || record.trades >= 1) return result(false, '阿禾今天备的奶酪已经换完了。');
    if (!exchangeStock(state, { [trade.item]: trade.quantity }, { cheese: 1 })) {
      return result(false, '带一份' + ITEMS[trade.item].name + '来就能换。');
    }
    record.trades += 1;
    return result(true, '换到 1 份山地奶酪。');
  }
  if (action === 'nest-permission') {
    visitCoop(state);
    record.permission = true;
    return result(true, '杉杉说：「鸡蛋在院子里的固定鸡窝。去拿吧，记得把草垫放回去。」');
  }
  if (action === 'egg-collected') {
    visitCoop(state);
    record.eggs += Number(value) || 1;
    reward(record);
    return result(true, '牧场经验 +10。');
  }
  if (action === 'catch-hen') {
    if (!hens.has(value) || state.used[value]) return result(false, '这只鸡已经在等杉杉结算了。');
    visitCoop(state);
    state.used[value] = true;
    record.pending.push(value);
    return result(true, '抓到一只鸡。找杉杉确认价格后可以带走鸡肉。');
  }
  if (action === 'settle-hens') {
    const count = record.pending.length;
    if (!count) return result(false, '先到鸡舍院子里抓鸡。');
    if (state.coins < count * chickenPrice) return result(false, '贝币还不够。杉杉先帮你留在鸡舍。');
    visitCoop(state);
    state.coins -= count * chickenPrice;
    addStock(state, 'poultry', count);
    record.pending = [];
    record.chickens += count;
    reward(record, count);
    return result(true, '花了 ' + count * chickenPrice + ' 贝币，带走 ' + count + ' 份鸡肉。牧场经验 +' + count * 10 + '。');
  }
  return result(false, '请先和牧场或鸡舍主人聊聊。');
}
