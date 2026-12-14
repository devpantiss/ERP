import test from "node:test";
import assert from "node:assert/strict";
import { mockDb } from "../src/mock-db/index.js";
import { selectProjectOverviewMetrics } from "../src/stores/selectors/projectSelectors.js";

test("project overview cards count only recorded candidates, batches, placements and candidate attendance in scope", () => {
  assert.deepEqual(selectProjectOverviewMetrics("PRJ-0001", [mockDb.centers.byId["CTR-0001"]]), {
    candidates: 2, batches: 1, placed: 0, attendance: 100,
  });
  assert.deepEqual(selectProjectOverviewMetrics("PRJ-0003", [mockDb.centers.byId["CTR-0001"], mockDb.centers.byId["CTR-0003"]]), {
    candidates: 2, batches: 1, placed: 1, attendance: null,
  });
  assert.deepEqual(selectProjectOverviewMetrics("PRJ-0001", []), {
    candidates: 0, batches: 0, placed: 0, attendance: null,
  });
});
