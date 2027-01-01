'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface MapPinPickerInnerProps {
  center: { lat: number; lng: number };
  pin: { lat: number; lng: number } | null;
  radiusKm?: number;
  onSelectPin: (coords: { lat: number; lng: number }) => void;
}

export default function MapPinPickerInner({
  center,
  pin,
  radiusKm,
  onSelectPin,
}: MapPinPickerInnerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.CircleMarker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const tileUrl =
      process.env.NEXT_PUBLIC_MAP_TILE_URL ||
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

    const map = L.map(containerRef.current, {
      center: [pin?.lat ?? center.lat, pin?.lng ?? center.lng],
      zoom: 13,
      scrollWheelZoom: false,
    });

    L.tileLayer(tileUrl, {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    map.on('click', (event: L.LeafletMouseEvent) => {
      onSelectPin({
        lat: Number(event.latlng.lat.toFixed(5)),
        lng: Number(event.latlng.lng.toFixed(5)),
      });
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      circleRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!pin) {
      map.setView([center.lat, center.lng], 12);
    }
  }, [center.lat, center.lng, pin]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (markerRef.current) {
      markerRef.current.remove();
      markerRef.current = null;
    }
    if (circleRef.current) {
      circleRef.current.remove();
      circleRef.current = null;
    }

    if (pin) {
      markerRef.current = L.circleMarker([pin.lat, pin.lng], {
        radius: 9,
        color: '#0f4c5c',
        fillColor: '#0d9488',
        fillOpacity: 0.9,
        weight: 2,
      }).addTo(map);

      if (radiusKm && radiusKm > 0) {
        circleRef.current = L.circle([pin.lat, pin.lng], {
          radius: radiusKm * 1000,
          color: '#0d9488',
          fillColor: '#14b8a6',
          fillOpacity: 0.12,
          weight: 1.5,
        }).addTo(map);
      }

      map.panTo([pin.lat, pin.lng]);
    }
  }, [pin, radiusKm]);

  return (
    <div
      ref={containerRef}
      className="h-60 w-full rounded-xl border border-slate-200 bg-slate-100"
      aria-label="Interactive OpenStreetMap locality selector"
    />
  );
}
