export const ORCHARD_GROWTH_DAYS = 7;

export function orchardDaysRemaining(day, harvestDay) {
  if (!Number.isInteger(harvestDay) || harvestDay < 1 || harvestDay > day) return 0;
  return Math.max(0, ORCHARD_GROWTH_DAYS - (day - harvestDay));
}

export function orchardGrowth(day, harvestDay) {
  return 1 - orchardDaysRemaining(day, harvestDay) / ORCHARD_GROWTH_DAYS;
}
