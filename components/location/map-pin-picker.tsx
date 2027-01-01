'use client';

import dynamic from 'next/dynamic';
import { MapPin, X } from 'lucide-react';

const DynamicMapInner = dynamic(
  () => import('@/components/location/map-pin-picker-inner'),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-60 w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-500">
        Loading interactive OpenStreetMap...
      </div>
    ),
  }
);

export function MapPinPicker({
  center,
  pin,
  radiusKm,
  onChangePin,
  helperText = 'Click on the map to mark an approximate neighbourhood center or nearby landmark (never mark your private home door).',
}: {
  center: { lat: number; lng: number };
  pin: { lat: number; lng: number } | null;
  radiusKm?: number;
  onChangePin: (coords: { lat: number; lng: number } | null) => void;
  helperText?: string;
}) {
  return (
    <div className="space-y-2">
      <DynamicMapInner
        center={center}
        pin={pin}
        radiusKm={radiusKm}
        onSelectPin={(coords) => onChangePin(coords)}
      />
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <p className="flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-teal-700 shrink-0" />
          <span>
            {pin
              ? `Selected approximate point: ${pin.lat.toFixed(4)}, ${pin.lng.toFixed(4)}`
              : helperText}
          </span>
        </p>
        {pin ? (
          <button
            type="button"
            onClick={() => onChangePin(null)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
          >
            <X className="h-3 w-3" />
            Clear pin
          </button>
        ) : null}
      </div>
    </div>
  );
}
