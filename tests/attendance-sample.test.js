import test from "node:test";
import assert from "node:assert/strict";
import { sampleAttendance, sampleStart } from "../src/features/candidate-roster/attendanceSample.js";

test("sample attendance stays outside LMS identities and totals match daily session completions", () => {
  const batch = { id: "BTH-0001" };
  const today = "2026-01-30";
  assert.equal(sampleStart(today), "2026-01-01");
  const daily = sampleAttendance(batch, today, false, today);
  assert.equal(daily.length, 12);
  assert.ok(daily.every(row => row.id.startsWith("preview-")));
  assert.deepEqual(new Set(daily.map(row => row.record?.status)), new Set(["COMPLETE", "PARTIAL", undefined]));
  const before = sampleAttendance(batch, "2026-01-29", true, today);
  const scores = sampleAttendance(batch, today, true, today);
  daily.forEach(({ record }, i) => {
    const done = record?.sessions.filter(s => s.checkedOutAt).length || 0;
    assert.equal(scores[i].score.completed, before[i].score.completed + done);
    assert.equal(scores[i].score.possible, 90);
    assert.equal(scores[i].score.days, before[i].score.days + Number(done > 0));
  });
});
