'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LocateFixed, Loader2, MapPin, Search, X } from 'lucide-react';
import {
  getLocalitiesForCity,
  PAKISTAN_CITIES,
} from '@/lib/location/pakistan-areas';
import type { ServiceCategory } from '@/types/database';

export interface SearchFilterValues {
  category?: string;
  city?: string;
  locality?: string;
  lat?: number;
  lng?: number;
  radius?: number;
  minRating?: number;
  availability?: 'all' | 'available' | 'busy';
  q?: string;
  sort?: 'recommended' | 'nearest' | 'highest_rated' | 'most_reviewed' | 'recently_active';
}

export function AreaSearchBar({
  categories,
  initialValues,
  compact = false,
}: {
  categories: ServiceCategory[];
  initialValues?: SearchFilterValues;
  compact?: boolean;
}) {
  const router = useRouter();
  const [category, setCategory] = useState(initialValues?.category || '');
  const [city, setCity] = useState(initialValues?.city || '');
  const [locality, setLocality] = useState(initialValues?.locality || '');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    typeof initialValues?.lat === 'number' && typeof initialValues?.lng === 'number'
      ? { lat: initialValues.lat, lng: initialValues.lng }
      : null
  );
  const [radius, setRadius] = useState(initialValues?.radius ?? 15);
  const [minRating, setMinRating] = useState(initialValues?.minRating ?? 0);
  const [availability, setAvailability] = useState(initialValues?.availability || 'all');
  const [query, setQuery] = useState(initialValues?.q || '');
  const [sort, setSort] = useState(initialValues?.sort || 'recommended');
  const [locating, setLocating] = useState(false);
  const [geoNotice, setGeoNotice] = useState<string | null>(null);

  const suggestedLocalities = getLocalitiesForCity(city);

  function requestBrowserLocation() {
    setGeoNotice(null);
    if (!('geolocation' in navigator)) {
      setGeoNotice(
        'Browser location is unavailable on this device. Select your city and locality manually above.'
      );
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({
          lat: Number(position.coords.latitude.toFixed(5)),
          lng: Number(position.coords.longitude.toFixed(5)),
        });
        setLocating(false);
        setGeoNotice('Using your approximate browser location for distance calculation.');
      },
      () => {
        setLocating(false);
        setGeoNotice(
          'Location permission declined — no problem! Search continues using your selected city and locality.'
        );
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60_000 }
    );
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (city.trim()) params.set('city', city.trim());
    if (locality.trim()) params.set('locality', locality.trim());
    if (coords) {
      params.set('lat', String(coords.lat));
      params.set('lng', String(coords.lng));
    }
    if (radius !== 15) params.set('radius', String(radius));
    if (minRating > 0) params.set('minRating', String(minRating));
    if (availability !== 'all') params.set('availability', availability);
    if (query.trim()) params.set('q', query.trim());
    if (sort !== 'recommended') params.set('sort', sort);

    router.push(`/search?${params.toString()}`);
  }

  return (
    <form
      onSubmit={handleSearch}
      className="rounded-3xl border border-slate-200 bg-white p-4 shadow-md sm:p-5"
      aria-label="Search providers by service category and area"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <label htmlFor="search-category" className="block text-[11px] font-semibold text-slate-700">
            Service Category
          </label>
          <select
            id="search-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900"
          >
            <option value="">All technical services</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-3">
          <label htmlFor="search-city" className="block text-[11px] font-semibold text-slate-700">
            City
          </label>
          <input
            id="search-city"
            list="search-cities-datalist"
            type="text"
            placeholder="e.g., Islamabad, Rawalpindi, Lahore"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900"
          />
          <datalist id="search-cities-datalist">
            {PAKISTAN_CITIES.map((c) => (
              <option key={c.city} value={c.city} />
            ))}
          </datalist>
        </div>

        <div className="lg:col-span-4">
          <label htmlFor="search-locality" className="block text-[11px] font-semibold text-slate-700">
            Area / Locality / Sector
          </label>
          <div className="relative mt-1">
            <MapPin
              className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="search-locality"
              list="search-localities-datalist"
              type="text"
              placeholder="e.g., F-10, Satellite Town, DHA Phase 6"
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2.5 text-sm text-slate-900"
            />
            <datalist id="search-localities-datalist">
              {suggestedLocalities.map((l) => (
                <option key={l.name} value={l.name} />
              ))}
            </datalist>
          </div>
        </div>

        <div className="lg:col-span-2 flex items-end">
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Search</span>
          </button>
        </div>
      </div>

      {/* Location opt-in + advanced filters */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={requestBrowserLocation}
            disabled={locating}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-teal-600 hover:text-teal-800"
          >
            {locating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-700" />
            ) : (
              <LocateFixed className="h-3.5 w-3.5 text-teal-700" />
            )}
            <span>{coords ? 'Location active' : 'Use my location (optional)'}</span>
          </button>

          {coords ? (
            <button
              type="button"
              onClick={() => {
                setCoords(null);
                setGeoNotice(null);
              }}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-slate-500 hover:bg-slate-100"
            >
              <X className="h-3 w-3" />
              Clear GPS
            </button>
          ) : null}
        </div>

        {!compact ? (
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <label className="flex items-center gap-1.5 text-slate-600">
              <span>Skill/Name:</span>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="UPS, geyser..."
                className="w-28 rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-900"
              />
            </label>

            <label className="flex items-center gap-1.5 text-slate-600">
              <span>Radius:</span>
              <select
                value={radius}
                onChange={(e) => setRadius(Number(e.target.value))}
                className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900"
              >
                <option value={5}>5 km</option>
                <option value={10}>10 km</option>
                <option value={15}>15 km</option>
                <option value={25}>25 km</option>
                <option value={40}>40 km</option>
              </select>
            </label>

            <label className="flex items-center gap-1.5 text-slate-600">
              <span>Rating:</span>
              <select
                value={minRating}
                onChange={(e) => setMinRating(Number(e.target.value))}
                className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900"
              >
                <option value={0}>Any rating</option>
                <option value={3.5}>3.5+ stars</option>
                <option value={4}>4.0+ stars</option>
                <option value={4.5}>4.5+ stars</option>
              </select>
            </label>

            <label className="flex items-center gap-1.5 text-slate-600">
              <span>Status:</span>
              <select
                value={availability}
                onChange={(e) => setAvailability(e.target.value as 'all' | 'available' | 'busy')}
                className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900"
              >
                <option value="all">All active</option>
                <option value="available">Available now</option>
                <option value="busy">Busy</option>
              </select>
            </label>

            <label className="flex items-center gap-1.5 text-slate-600">
              <span>Sort:</span>
              <select
                value={sort}
                onChange={(e) =>
                  setSort(
                    e.target.value as
                      | 'recommended'
                      | 'nearest'
                      | 'highest_rated'
                      | 'most_reviewed'
                      | 'recently_active'
                  )
                }
                className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900"
              >
                <option value="recommended">Best Area &amp; Trust Match</option>
                <option value="nearest">Nearest (with GPS)</option>
                <option value="highest_rated">Highest Rated</option>
                <option value="most_reviewed">Most Reviewed</option>
                <option value="recently_active">Recently Active</option>
              </select>
            </label>
          </div>
        ) : null}
      </div>

      {geoNotice ? (
        <p className="mt-2 text-xs text-teal-800 bg-teal-50/80 rounded-xl px-3 py-1.5">
          {geoNotice}
        </p>
      ) : null}
    </form>
  );
}
