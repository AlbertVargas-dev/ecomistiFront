import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

export const CENTRO_AREQUIPA = [-16.409047, -71.537451]

export const ICONO_PIN = L.divIcon({
  className: '',
  html: `<div style="width:24px;height:24px;border-radius:9999px 9999px 9999px 0;transform:rotate(-45deg);background:#15803d;border:2.5px solid #ffffff;box-shadow:0 2px 6px rgba(23,23,23,0.22);"></div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 24],
})
