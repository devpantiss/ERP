import test from "node:test";
import assert from "node:assert/strict";
import { annualTier, tierProgress, quarterlyScore, targetAchievement, scoreOutcome } from "../src/features/employee-performance/quarterlyScore.js";

function calculate(values, attendance = 100) {
  return quarterlyScore({
    rows: values.map(actual => ({ actual, target: 100 })),
    reports: [{ present: attendance, recordedDays: 100 }],
    range: { elapsed: 1 },
  });
}

test("quarterly bonus starts at 80% independently of employee attendance", () => {
  assert.equal(calculate([79.99]).bonus, 0);
  assert.equal(calculate([80], 0).bonus, 80);
  assert.equal(calculate([92], 50).bonus, 92);
  assert.equal(calculate([113]).bonus, 100);
  assert.equal(calculate([120, 60]).bonus, 80);
  assert.equal(calculate([80], 90).score, 83);
});

test("levels begin at inclusive annual achievement thresholds", () => {
  for (const [value, expected] of [[0, "Silver"], [74.9, "Silver"], [75, "Gold"], [85, "Platinum"], [95, "Diamond"]]) {
    assert.equal(annualTier(value).level.name, expected);
  }
  assert.equal(annualTier(100).next, null);
});

test("attendance is weighted by days and missing data stays pending", () => {
  const model = {
    rows: [{ actual: 90, target: 100 }],
    reports: [{ present: 4, recordedDays: 10 }, { present: 20, recordedDays: 20 }, { present: 0, recordedDays: 15 }],
    range: { elapsed: 2 },
  };
  assert.equal(quarterlyScore(model).attendance, 80);
  const missing = quarterlyScore({ ...model, reports: [] });
  assert.equal(missing.score, null);
  assert.equal(annualTier(null).level, null);
  assert.equal(missing.bonus, 90);
  assert.equal(calculate([null, 90]).bonus, null);
  assert.equal(calculate([]).score, null);
  assert.equal(quarterlyScore({ ...model, rows: [{ actual: 90, target: 100, incomplete: true }] }).bonus, null);
});

test("annual ranking is independent of quarterly achievement and personal attendance", () => {
  const annual = targetAchievement([{ actual: 90, target: 100 }, { actual: 40, target: 50 }]);
  assert.equal(annualTier(annual).level.name, "Platinum");
  assert.equal(annualTier(annual).next.name, "Diamond");
  assert.deepEqual(scoreOutcome(100, 100), { score: 100, bonus: 100 });
  assert.deepEqual(scoreOutcome(100, 0), { score: 70, bonus: 100 });
  assert.equal(annualTier(targetAchievement([])).level, null);
  assert.equal(scoreOutcome(79.9, 100).bonus, 0);
});

test("annual score tracks points within each tier without rounding up a promotion", () => {
  assert.equal(tierProgress(null), null);
  assert.equal(tierProgress(0).required, 75);
  const gold = tierProgress(80.3);
  assert.equal(gold.earned, 5.3);
  assert.equal(gold.required, 10);
  assert.equal(gold.remaining, 4.7);
  assert.equal(tierProgress(84.999).remaining, 0.1);
  assert.equal(tierProgress(85).earned, 0);
  assert.equal(tierProgress(95).next, null);
  assert.equal(tierProgress(100).remaining, 0);
  assert.equal(tierProgress(100).earned, 5);
});
