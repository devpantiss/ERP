const ALIASES = { orissa: "odisha", khurda: "khordha", balasore: "baleshwar", kendujhar: "keonjhar", jagatsinghpur: "jagatsinghapur" };

export function normalizeLocation(value = "") {
  const name = value.trim().toLowerCase();
  return ALIASES[name] || name;
}

export function getFeatureName(feature) {
  const properties = feature.properties || {};
  return properties.Dist_Name || properties.NAME_1 || properties.State_Name || properties.admin || properties.name || "";
}

export function filterOpeningsByLocation(openings, level, region = "") {
  return openings.filter((opening) => {
    if (opening.status !== "Open") return false;
    if (level === "district" && (normalizeLocation(opening.country) !== "india" || normalizeLocation(opening.state) !== "odisha")) return false;
    if (level === "state" && normalizeLocation(opening.country) !== "india") return false;
    return !region || normalizeLocation(opening[level]) === normalizeLocation(region);
  });
}

export function getRegionTotals(openings, level) {
  return filterOpeningsByLocation(openings, level).reduce((totals, opening) => {
    const name = normalizeLocation(opening[level]);
    if (!name) return totals;
    const previous = totals[name] || { vacancies: 0, openings: 0 };
    totals[name] = { vacancies: previous.vacancies + opening.vacancies, openings: previous.openings + 1 };
    return totals;
  }, {});
}

export function getFeatureCenter(feature) {
  const geometry = feature.geometry;
  if (!geometry || !["Polygon", "MultiPolygon"].includes(geometry.type)) return null;
  const rings = geometry.type === "Polygon" ? [geometry.coordinates[0]] : geometry.coordinates.map((polygon) => polygon[0]);
  // Use the largest landmass so overseas territories do not pull country markers offshore.
  const area = (ring) => Math.abs(ring.reduce((sum, point, index) => {
    const next = ring[(index + 1) % ring.length];
    return sum + point[0] * next[1] - next[0] * point[1];
  }, 0));
  const ring = rings.filter((points) => points?.length).sort((a, b) => area(b) - area(a))[0];
  if (!ring) return null;
  const lngs = ring.map((point) => point[0]);
  const lats = ring.map((point) => point[1]);
  return [(Math.min(...lats) + Math.max(...lats)) / 2, (Math.min(...lngs) + Math.max(...lngs)) / 2];
}
