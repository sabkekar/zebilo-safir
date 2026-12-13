import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

interface LeafletOrderMapProps {
  lat: number;
  lng: number;
  customerLabel?: string;
}

export const LeafletOrderMap: React.FC<LeafletOrderMapProps> = ({
  lat,
  lng,
  customerLabel = 'موقعیت مشتری',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(el, {
      center: [lat, lng],
      zoom: 16,
      zoomControl: false,
      attributionControl: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(map);

    const pinIcon = L.divIcon({
      className: 'safir-map-pin',
      html: `<div style="width:38px;height:38px;display:flex;align-items:center;justify-content:center;">
        <svg viewBox="0 0 36 44" width="34" height="42" xmlns="http://www.w3.org/2000/svg">
          <path d="M18 0C8.06 0 0 8.06 0 18c0 12.6 18 26 18 26s18-13.4 18-26C36 8.06 27.94 0 18 0z" fill="#0F7B33" stroke="#FFFFFF" stroke-width="2.5"/>
          <circle cx="18" cy="17" r="6" fill="#FFFFFF"/>
        </svg>
      </div>`,
      iconSize: [38, 42],
      iconAnchor: [19, 40],
    });

    L.marker([lat, lng], { icon: pinIcon, title: customerLabel }).addTo(map);
    mapRef.current = map;

    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      clearTimeout(timer);
      map.remove();
      mapRef.current = null;
    };
  }, [lat, lng, customerLabel]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full bg-[#EFF7F1]"
      aria-label="نقشه موقعیت مشتری"
    />
  );
};
