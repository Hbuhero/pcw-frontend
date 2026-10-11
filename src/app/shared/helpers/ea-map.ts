import type * as Leaflet from 'leaflet';

type LeafletModule = typeof Leaflet;

export function eaIsDark(): boolean {
  return document.documentElement.getAttribute('data-theme') !== 'light';
}

/** Callers pass the loaded Leaflet module so they can keep importing it lazily. */
/** Basemap that follows the theme: CARTO dark matter in dark, positron in light. */
export function eaTileLayer(L: LeafletModule): Leaflet.TileLayer {
  const style = eaIsDark() ? 'dark_all' : 'light_all';
  return L.tileLayer(`https://{s}.basemaps.cartocdn.com/${style}/{z}/{x}/{y}{r}.png`, {
    maxZoom: 19,
    subdomains: 'abcd',
    attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
  });
}

/** The kit map-pin glyph in an accent-tinted round marker. */
export function eaPinIcon(L: LeafletModule): Leaflet.DivIcon {
  const accent = 'var(--accent)';
  return L.divIcon({
    className: 'ea-map-pin',
    iconSize: [30, 30],
    iconAnchor: [15, 28],
    html: `<div style="width:30px;height:30px;border-radius:999px;display:flex;align-items:center;justify-content:center;
      background:color-mix(in oklab, ${accent} 22%, transparent);border:1.5px solid ${accent};backdrop-filter:blur(6px)">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="${accent}" stroke-width="2.4" stroke-linecap="round"
        stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg></div>`,
  });
}

/** Geofence circle style: accent at 20% fill with a 2px accent stroke. */
export function eaGeofenceStyle(): Leaflet.CircleMarkerOptions {
  const accent = 'var(--accent)';
  return {color: accent, weight: 2, fillColor: accent, fillOpacity: 0.2};
}
