import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { getDisplayStatus } from '../utils/workflow';

const TONE_HEX = {
  teal: '#0A7C74',
  emerald: '#177A4C',
  amber: '#D97706',
  red: '#DC2626',
};

export function IssueMap({ complaints = [], center = [11.1271, 78.6569], height = 410, onSelect }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, { scrollWheelZoom: false }).setView(center, 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!mapRef.current || !layerRef.current) return;
    mapRef.current.setView(center, 12, { animate: true });
  }, [center[0], center[1]]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!layerRef.current) return;
    layerRef.current.clearLayers();

    complaints.forEach((c) => {
      if (typeof c.lat !== 'number' || typeof c.lng !== 'number') return;
      const ds = getDisplayStatus(c);
      const color = TONE_HEX[ds.tone] || '#1E2A44';

      const marker = L.circleMarker([c.lat, c.lng], {
        radius: ds.tone === 'red' ? 10 : 8,
        fillColor: color,
        color: '#FDFCFA',
        weight: 2.5,
        opacity: 1,
        fillOpacity: 0.92,
      });

      marker.bindTooltip(
        `<div style="font-family:Plus Jakarta Sans,sans-serif;font-size:12px;">
          <strong>${c.reference}</strong> · ${ds.label}<br/>
          ${c.title}
        </div>`,
        { direction: 'top', offset: [0, -8] }
      );

      marker.on('click', () => onSelect?.(c.id));
      marker.addTo(layerRef.current);
    });
  }, [complaints, onSelect]);

  return (
    <div style={{ position: 'relative' }}>
      <div
        ref={containerRef}
        style={{ width: '100%', height, borderRadius: 14, border: '1px solid var(--border)' }}
        aria-label="Interactive issue map"
      />
      <div
        style={{
          position: 'absolute',
          bottom: 12,
          left: 12,
          zIndex: 500,
          background: 'rgba(253, 252, 250, 0.94)',
          border: '1px solid var(--border)',
          borderRadius: 10,
          padding: '6px 10px',
          display: 'flex',
          gap: 10,
          fontSize: 11,
          fontWeight: 600,
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#0A7C74' }}>
          <i style={{ width: 8, height: 8, borderRadius: '50%', background: '#0A7C74', display: 'inline-block' }} /> Active
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#177A4C' }}>
          <i style={{ width: 8, height: 8, borderRadius: '50%', background: '#177A4C', display: 'inline-block' }} /> Resolved
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#D97706' }}>
          <i style={{ width: 8, height: 8, borderRadius: '50%', background: '#D97706', display: 'inline-block' }} /> In Review
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#DC2626' }}>
          <i style={{ width: 8, height: 8, borderRadius: '50%', background: '#DC2626', display: 'inline-block' }} /> Overdue
        </span>
      </div>
    </div>
  );
}
