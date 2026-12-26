export const levels = [
  { name: "Silver", minimum: 0 },
  { name: "Gold", minimum: 75 },
  { name: "Platinum", minimum: 85 },
  { name: "Diamond", minimum: 95 },
];

export const targetWeight = 70;
export const bonusThreshold = 80;

// Remove floating-point noise at exact bonus and level cutoffs.
const normalize = value => Number(value.toFixed(10));

export function quarterlyScore({ rows, reports, range }) {
  const elapsed = reports.slice(0, range.elapsed);
  const days = elapsed.reduce((total, month) => total + month.recordedDays, 0);
  const present = elapsed.reduce((total, month) => total + month.present, 0);
  const attendance = days ? present / days * 100 : null;

  const fulfillment = targetAchievement(rows);
  return { attendance, present, days, fulfillment, ...scoreOutcome(fulfillment, attendance) };
}

export function targetAchievement(rows) {
  const planned = rows.filter(row => row.target > 0);
  const complete = planned.length && planned.every(row => !row.incomplete && Number.isFinite(row.actual));
  return complete ? normalize(planned.reduce((sum, { actual, target }) =>
    sum + Math.min(1, Math.max(0, actual / target)), 0) / planned.length * 100) : null;
}

export function annualTier(achievement) {
  return {
    level: achievement == null ? null : levels.findLast(item => achievement >= item.minimum),
    next: achievement == null ? null : levels.find(item => item.minimum > achievement) ?? null,
  };
}

export function scoreOutcome(fulfillment, attendance) {
  const score = attendance == null || fulfillment == null ? null
    : normalize((fulfillment * targetWeight + attendance * (100 - targetWeight)) / 100);
  const bonus = fulfillment == null ? null : fulfillment >= bonusThreshold ? fulfillment : 0;
  return { score, bonus };
}
