import { useEffect, useMemo, useState } from "react";
import { GeoJSON, MapContainer, Marker, TileLayer, Tooltip, useMap } from "react-leaflet";
import L from "leaflet";
import { BriefcaseBusiness, MapPin } from "lucide-react";
import PageHeading from "../../components/common/PageHeading";
import { usePlacementStore } from "../../stores/placementStore";
import { selectJobOpeningRows } from "../../stores/selectors/placementSelectors";
import { filterOpeningsByLocation, getFeatureName, normalizeLocation, getFeatureCenter, getRegionTotals } from "../../features/central-openings/openingLocations";
import "../../features/central-openings/centralOpenings.css";
import OpeningOpportunity from "../../features/central-openings/OpeningOpportunity";
import { demoOpenings } from "../../features/central-openings/demoOpenings";

const LEVELS = {
  district: { label: "District", scope: "Odisha", file: "/map/Orissa.geojson", center: [20.3, 84.8], zoom: 6 },
  state: { label: "State", scope: "India", file: "/map/india_states.geojson", center: [22.8, 79], zoom: 4 },
  country: { label: "Country", scope: "Worldwide", file: "/map/world.geo.json", center: [25, 0], zoom: 2 },
};

function FitRegion({ data, region }) {
  const map = useMap();
  useEffect(() => {
    const features = region ? data.features.filter((feature) => normalizeLocation(getFeatureName(feature)) === normalizeLocation(region)) : data.features;
    const bounds = L.geoJSON({ type: "FeatureCollection", features }).getBounds();
    if (bounds.isValid()) map.fitBounds(bounds, { padding: [24, 24], maxZoom: 8 });
  }, [data, region, map]);
  return null;
}

export default function CentralOpenings() {
  const { drives, fetchDrives, loading, error } = usePlacementStore();
  const [level, setLevel] = useState("district");
  const [region, setRegion] = useState("");
  const [mapState, setMapState] = useState({ data: null, error: null });
  const [retry, setRetry] = useState(0);
  const config = LEVELS[level];

  useEffect(() => { fetchDrives(); }, [fetchDrives]);
  useEffect(() => {
    const controller = new AbortController();
    fetch(config.file, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Map boundaries could not be loaded.");
        return response.json();
      })
      .then((data) => setMapState({ data: { ...data, features: data.features.filter((feature) => getFeatureName(feature) !== "Antarctica") }, error: null }))
      .catch((failure) => {
        if (failure.name !== "AbortError") setMapState({ data: null, error: "Map boundaries could not be loaded. You can still select a location below." });
      });
    return () => controller.abort();
  }, [config.file, retry]);

  const openings = useMemo(() => [...selectJobOpeningRows(drives), ...demoOpenings], [drives]);
  const scopeOpenings = useMemo(() => filterOpeningsByLocation(openings, level), [openings, level]);
  const regionTotals = useMemo(() => getRegionTotals(scopeOpenings, level), [scopeOpenings, level]);
  const markers = useMemo(() => (mapState.data?.features || []).flatMap((feature) => {
    const name = getFeatureName(feature);
    const totals = regionTotals[normalizeLocation(name)];
    const position = totals?.vacancies > 0 ? getFeatureCenter(feature) : null;
    return position ? [{ name, position, ...totals }] : [];
  }), [mapState.data, regionTotals]);
  const rows = useMemo(() => filterOpeningsByLocation(openings, level, region), [openings, level, region]);
  const locations = [...new Set([
    ...(mapState.data?.features.map(getFeatureName) || []),
    ...scopeOpenings.map((opening) => opening[level]).filter((name) => !mapState.data?.features.some((feature) => normalizeLocation(getFeatureName(feature)) === normalizeLocation(name))),
  ])].sort((a, b) => a.localeCompare(b));
  const vacancies = rows.reduce((total, opening) => total + opening.vacancies, 0);

  function changeLevel(nextLevel) {
    setLevel(nextLevel);
    setRegion("");
    setMapState({ data: null, error: null });
  }

  return (
    <div className="central-openings">
      <PageHeading title="Central Placement Openings" eyebrow="Placement opportunities" description="Explore active job openings by location across all projects." />

      {error && <div className="openings-notice" role="alert">{error} <button type="button" onClick={() => fetchDrives()}>Retry openings</button></div>}
      <div className="openings-split">
        <section className="openings-map-panel" aria-label={`${config.scope} openings map`}>
          <header className="openings-panel-heading openings-map-header">
            <div className="openings-map-heading"><h2>Explore {config.scope}</h2><p>Select a {level} to see matching openings.</p></div>
      <div className="openings-toolbar" aria-label="Location filters">
        <div className="openings-levels" aria-label="Geographic level">
          {Object.entries(LEVELS).map(([key, value]) => <button key={key} type="button" aria-pressed={level === key} onClick={() => changeLevel(key)}>{value.label}</button>)}
        </div>
        <label className="openings-location"><MapPin size={16} aria-hidden="true" /><span className="sr-only">Select {config.label.toLowerCase()}</span>
          <select value={region} onChange={(event) => setRegion(event.target.value)}>
            <option value="">All {level === "country" ? "countries" : `${level}s`} · {config.scope}</option>
            {locations.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
        {region && <button type="button" className="openings-clear" onClick={() => setRegion("")}>Clear selection</button>}
      </div>
          </header>
          <div className="openings-map">
            {mapState.error ? <div className="openings-map-status" role="alert">{mapState.error}<button type="button" onClick={() => { setMapState({ data: null, error: null }); setRetry((value) => value + 1); }}>Retry map</button></div> : !mapState.data ? <div className="openings-map-status" role="status">Loading map…</div> : (
              <MapContainer key={level} center={config.center} zoom={config.zoom} scrollWheelZoom={false}>
                <TileLayer className="openings-dark-tiles" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' />
                <FitRegion data={mapState.data} region={region} />
                <GeoJSON key={`${level}-${JSON.stringify(regionTotals)}-${region}`} data={mapState.data} style={(feature) => {
                  const name = getFeatureName(feature);
                  const count = regionTotals[normalizeLocation(name)]?.vacancies || 0;
                  return { fillColor: "var(--role-primary)", fillOpacity: normalizeLocation(name) === normalizeLocation(region) ? 0.8 : count ? 0.45 : 0.06, color: "var(--role-accent)", weight: normalizeLocation(name) === normalizeLocation(region) ? 3 : 1 };
                }} onEachFeature={(feature, layer) => {
                  const name = getFeatureName(feature);
                  const count = regionTotals[normalizeLocation(name)]?.vacancies || 0;
                  const tooltip = document.createElement("span");
                  tooltip.textContent = `${name} · ${count} vacancies`;
                  layer.bindTooltip(tooltip, { sticky: true });
                  layer.on("click", () => setRegion(name));
                }} />
                {markers.map((marker) => (
                  <Marker
                    key={`${marker.name}-${marker.vacancies}-${marker.openings}`}
                    position={marker.position}
                    title={`${marker.name}: ${marker.vacancies} vacancies. Select to view openings.`}
                    alt={`${marker.vacancies} vacancies in ${marker.name}`}
                    icon={L.divIcon({
                      className: `openings-vacancy-marker${normalizeLocation(region) === normalizeLocation(marker.name) ? " is-selected" : ""}`,
                      html: `<span>${marker.vacancies}</span>`,
                      iconSize: [44, 44],
                      iconAnchor: [22, 22],
                    })}
                    eventHandlers={{ click: () => setRegion(marker.name) }}
                  >
                    <Tooltip direction="top" offset={[0, -22]} className="openings-marker-tooltip">
                      <strong>{marker.name}</strong>
                      <span>{marker.vacancies} vacancies · {marker.openings} {marker.openings === 1 ? "opening" : "openings"}</span>
                      <small>Select to explore opportunities</small>
                    </Tooltip>
                  </Marker>
                ))}
              </MapContainer>
            )}
          </div>
          <footer className="openings-map-caption"><span className="openings-map-dot" /> Markers show total vacancies in each region<span>Use the location selector for keyboard navigation.</span></footer>
        </section>
        <section className="openings-results" aria-labelledby="openings-results-title" aria-busy={loading}>
          <header className="openings-results-hero">
            <div className="openings-results-eyebrow"><span><MapPin size={13} aria-hidden="true" /> Opportunity explorer</span><span className="openings-live-dot" aria-hidden="true" /></div>
            <div className="openings-results-title-row"><h2 id="openings-results-title">{region || config.scope}</h2><span className="openings-count">{rows.length} {rows.length === 1 ? "opening" : "openings"}</span></div>
            <p>Find your next opportunity, closer to you.</p>
            <div className="openings-results-stats" aria-live="polite">
              <div><strong>{vacancies}<span>↗</span></strong><span>Available positions</span></div>
              <div><strong>{new Set(rows.map((opening) => opening.company)).size}</strong><span>Hiring employers</span></div>
            </div>
          </header>
          <div className="openings-list-label"><span>Available opportunities</span><span>Explore & discover</span></div>
          <div className="openings-table-scroll">
            <table className="openings-table">
              <caption className="sr-only">Active job openings in {region || config.scope}</caption>
              <thead className="sr-only"><tr><th scope="col">Job opportunity and available positions</th></tr></thead>
              <tbody>{loading ? <tr><td role="status">Loading openings…</td></tr> : rows.map((opening) => (
                <tr key={opening.id}><td><OpeningOpportunity opening={opening} /></td></tr>
              ))}</tbody>
            </table>
            {!loading && !rows.length && <div className="openings-empty"><BriefcaseBusiness size={28} aria-hidden="true" /><h3>{error ? "Openings unavailable" : "No active openings here"}</h3><p>{error ? "Retry loading the openings above." : "Choose another location or geographic level to explore opportunities."}</p>{region && <button type="button" onClick={() => setRegion("")}>Show all in {config.scope}</button>}</div>}
          </div>
        </section>
      </div>
    </div>
  );
}
