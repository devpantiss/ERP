import test from "node:test";
import assert from "node:assert/strict";
import { filterOpeningsByLocation, getFeatureName } from "./openingLocations.js";

const openings = [
  { id: 1, district: "Khordha", state: "Odisha", country: "India", status: "Open" },
  { id: 2, district: "Angul", state: "Odisha", country: "India", status: "Closed" },
  { id: 3, district: "Pune", state: "Maharashtra", country: "India", status: "Open" },
  { id: 4, district: "Dubai", state: "Dubai", country: "United Arab Emirates", status: "Open" },
];
const ids = (level, region) => filterOpeningsByLocation(openings, level, region).map((row) => row.id);

test("district view scopes to Odisha, handles boundary aliases, and excludes closed openings", () => {
  assert.deepEqual(ids("district"), [1]);
  assert.deepEqual(ids("district", " KHURDA "), [1]);
  assert.deepEqual(ids("district", "Angul"), []);
});
test("state selection scopes to India and supports historical state names", () => {
  assert.deepEqual(ids("state"), [1, 3]);
  assert.deepEqual(ids("state", "Orissa"), [1]);
  assert.deepEqual(ids("state", "Maharashtra"), [3]);
});
test("country selection supports international openings and empty results", () => {
  assert.deepEqual(ids("country"), [1, 3, 4]);
  assert.deepEqual(ids("country", "india"), [1, 3]);
  assert.deepEqual(ids("country", "United Arab Emirates"), [4]);
  assert.deepEqual(ids("country", "France"), []);
});
test("reads the district, state and world boundary property names", () => {
  assert.equal(getFeatureName({ properties: { Dist_Name: "Angul", State_Name: "Orissa" } }), "Angul");
  assert.equal(getFeatureName({ properties: { NAME_1: "Orissa" } }), "Orissa");
  assert.equal(getFeatureName({ properties: { admin: "India" } }), "India");
});

import { demoOpenings } from "./demoOpenings.js";

test("sample openings populate every geography with unique valid opportunities", () => {
  assert.equal(new Set(demoOpenings.map((row) => row.id)).size, demoOpenings.length);
  assert.ok(demoOpenings.every((row) => row.vacancies > 0 && row.salary > 0 && row.isDemo));
  assert.ok(filterOpeningsByLocation(demoOpenings, "district", "Angul").length > 1);
  assert.ok(filterOpeningsByLocation(demoOpenings, "state", "Maharashtra").length > 0);
  assert.ok(filterOpeningsByLocation(demoOpenings, "country", "France").length > 0);
});

import { getFeatureCenter, getRegionTotals } from "./openingLocations.js";

test("region markers aggregate vacancies across openings and normalize map names", () => {
  const totals = getRegionTotals(demoOpenings, "state");
  assert.equal(totals.odisha.vacancies, 227);
  assert.equal(totals.odisha.openings, 12);
  assert.equal(totals.dubai, undefined);
  assert.equal(getRegionTotals(demoOpenings, "country")["united arab emirates"].vacancies, 43);
});
test("marker centers use the largest polygon and handle missing geometry", () => {
  assert.deepEqual(getFeatureCenter({ geometry: { type: "MultiPolygon", coordinates: [
    [[[80, 80], [81, 80], [81, 81], [80, 81], [80, 80]]],
    [[[10, 10], [20, 10], [20, 20], [10, 20], [10, 10]]],
  ] } }), [15, 15]);
  assert.equal(getFeatureCenter({}), null);
});
