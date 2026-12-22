import { useState } from 'react'
import { ExternalLink, LocateFixed, MapPinned } from 'lucide-react'
import type { LocationFix } from '../services/attendance'
import './check-in-location.css'

export function CheckInLocation({ fix }: { fix: LocationFix }) {
  const [expanded, setExpanded] = useState(false)
  const [mapVersion, setMapVersion] = useState(0)
  const { latitude, longitude, accuracy, place } = fix
  // Keep the marker at full precision. Only round the text shown alongside it.
  const marker = `${latitude},${longitude}`
  const bbox = [longitude - .00038, latitude - .00028, longitude + .00038, latitude + .00028].join(',')
  const params = new URLSearchParams({ bbox, layer: 'mapnik', marker })
  const mapUrl = `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=19/${latitude}/${longitude}`

  return <div className="checkin-location">
    <div className="checkin-place">
      <div>
        <strong>{place || 'Coordinates only'}</strong>
        <span>{latitude.toFixed(6)}, {longitude.toFixed(6)} · ±{Math.ceil(accuracy)} m</span>
      </div>
      <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        <MapPinned size={16} aria-hidden="true" />{expanded ? 'Hide map' : 'Show map'}
      </button>
    </div>
    {expanded ? <>
      <iframe key={mapVersion} title={`Check-in map at ${place || marker}`}
        src={`https://www.openstreetmap.org/export/embed.html?${params}`} />
      <div className="checkin-map-actions">
        <button type="button" onClick={() => setMapVersion(version => version + 1)}>
          <LocateFixed size={16} aria-hidden="true" />Recenter
        </button>
        <a href={mapUrl} target="_blank" rel="noopener noreferrer">
          Open in OpenStreetMap <ExternalLink size={14} aria-hidden="true" />
        </a>
      </div>
    </> : <small>Showing the map shares coordinates with OpenStreetMap.</small>}
  </div>
}
