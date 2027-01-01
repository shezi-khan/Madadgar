'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  Compass,
  Loader2,
  MapPin,
  Plus,
  Trash2,
} from 'lucide-react';
import { MapPinPicker } from '@/components/location/map-pin-picker';
import {
  getCityCenter,
  getLocalitiesForCity,
  PAKISTAN_CITIES,
} from '@/lib/location/pakistan-areas';
import type {
  AvailabilityStatus,
  ProviderProfile,
  ProviderServiceArea,
  ServiceCategory,
} from '@/types/database';

interface AdditionalAreaDraft {
  city: string;
  locality: string;
  serviceRadiusKm: number;
}

export function ProviderProfileForm({
  categories,
  initialProvider,
  initialCategoryIds = [],
  initialAreas = [],
  defaultDisplayName,
}: {
  categories: ServiceCategory[];
  initialProvider: ProviderProfile | null;
  initialCategoryIds?: string[];
  initialAreas?: ProviderServiceArea[];
  defaultDisplayName: string;
}) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(
    initialProvider?.display_name || defaultDisplayName
  );
  const [headline, setHeadline] = useState(initialProvider?.headline || '');
  const [bio, setBio] = useState(initialProvider?.bio || '');
  const [yearsExperience, setYearsExperience] = useState(
    String(initialProvider?.years_experience ?? 2)
  );
  const [skillsText, setSkillsText] = useState(
    initialProvider?.skills?.join(', ') || ''
  );
  const [selectedCategories, setSelectedCategories] = useState<string[]>(initialCategoryIds);
  const [indicativePrice, setIndicativePrice] = useState(
    initialProvider?.indicative_price ? String(initialProvider.indicative_price) : ''
  );
  const [workingHours, setWorkingHours] = useState(
    initialProvider?.working_hours || 'Mon–Sat, 9:00 AM – 7:00 PM'
  );
  const [country, setCountry] = useState(initialProvider?.country || 'Pakistan');
  const [city, setCity] = useState(initialProvider?.city || 'Islamabad');
  const [locality, setLocality] = useState(initialProvider?.locality || '');
  const [nearbyLandmark, setNearbyLandmark] = useState(
    initialProvider?.nearby_landmark || ''
  );
  const [serviceRadiusKm, setServiceRadiusKm] = useState(
    Number(initialProvider?.service_radius_km ?? 10)
  );
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(
    initialProvider?.latitude != null && initialProvider?.longitude != null
      ? { lat: initialProvider.latitude, lng: initialProvider.longitude }
      : null
  );
  const [availabilityStatus, setAvailabilityStatus] = useState<AvailabilityStatus>(
    initialProvider?.availability_status || 'available'
  );
  const [isPublished, setIsPublished] = useState<boolean>(
    initialProvider ? initialProvider.is_published : true
  );

  const nonPrimaryInitial = initialAreas
    .filter((a) => !a.is_primary)
    .map((a) => ({
      city: a.city,
      locality: a.locality,
      serviceRadiusKm: Number(a.service_radius_km || 10),
    }));

  const [additionalAreas, setAdditionalAreas] =
    useState<AdditionalAreaDraft[]>(nonPrimaryInitial);
  const [draftAreaCity, setDraftAreaCity] = useState('Islamabad');
  const [draftAreaLocality, setDraftAreaLocality] = useState('');
  const [geocoding, setGeocoding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const citySuggestions = getLocalitiesForCity(city);
  const draftSuggestions = getLocalitiesForCity(draftAreaCity);
  const mapCenter = getCityCenter(city, locality);

  function toggleCategory(catId: string) {
    setSelectedCategories((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  }

  function addExtraArea() {
    const cleanCity = draftAreaCity.trim();
    const cleanLoc = draftAreaLocality.trim();
    if (!cleanCity || !cleanLoc) return;
    if (
      additionalAreas.some(
        (a) =>
          a.city.toLowerCase() === cleanCity.toLowerCase() &&
          a.locality.toLowerCase() === cleanLoc.toLowerCase()
      )
    ) {
      setDraftAreaLocality('');
      return;
    }
    setAdditionalAreas((prev) => [
      ...prev,
      { city: cleanCity, locality: cleanLoc, serviceRadiusKm },
    ]);
    setDraftAreaLocality('');
  }

  async function lookupApproximateCoordinates() {
    if (!city.trim()) return;
    setGeocoding(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        city: city.trim(),
        locality: locality.trim(),
        country: country.trim() || 'Pakistan',
      });
      const res = await fetch(`/api/geocode?${qs.toString()}`);
      const json = (await res.json()) as {
        found?: boolean;
        latitude?: number;
        longitude?: number;
        message?: string;
      };
      if (json.found && typeof json.latitude === 'number' && typeof json.longitude === 'number') {
        setPin({ lat: json.latitude, lng: json.longitude });
      } else {
        setError(
          json.message ||
            'Could not auto-locate that locality. You can click directly on the map or continue with text locality matching.'
        );
      }
    } catch {
      setError('Geocoding lookup unavailable. You can still save using manual area matching.');
    } finally {
      setGeocoding(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSaving(true);

    const skills = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length >= 2);

    try {
      const res = await fetch('/api/provider/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName,
          headline,
          bio,
          yearsExperience: Number(yearsExperience || 0),
          skills,
          categoryIds: selectedCategories,
          indicativePrice: indicativePrice.trim() ? Number(indicativePrice) : null,
          currency: 'PKR',
          workingHours,
          country,
          city,
          locality,
          nearbyLandmark,
          latitude: pin?.lat ?? null,
          longitude: pin?.lng ?? null,
          serviceRadiusKm,
          availabilityStatus,
          isPublished,
          additionalAreas,
        }),
      });

      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(json.error || 'Please check all required fields and try again.');
        return;
      }

      setSuccessMsg(
        initialProvider
          ? 'Provider profile and service areas updated.'
          : 'Provider profile submitted! Add work portfolio photos next while awaiting admin listing approval.'
      );
      router.refresh();
      if (!initialProvider) {
        setTimeout(() => router.push('/provider/portfolio'), 900);
      }
    } catch {
      setError('Network error while saving your provider profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
          <span>{error}</span>
        </div>
      ) : null}

      {successMsg ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-teal-200 bg-teal-50 p-4 text-xs text-teal-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700 mt-0.5" />
          <span>{successMsg}</span>
        </div>
      ) : null}

      {/* Section 1: Identity & Trade Categories */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
        <div>
          <h2 className="text-base font-bold text-slate-900">1. Professional Identity &amp; Categories</h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Select only the service categories you genuinely perform.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="prov-name" className="block text-xs font-semibold text-slate-800">
              Public display name *
            </label>
            <input
              id="prov-name"
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="prov-exp" className="block text-xs font-semibold text-slate-800">
              Years of practical experience *
            </label>
            <input
              id="prov-exp"
              type="number"
              min={0}
              max={60}
              required
              value={yearsExperience}
              onChange={(e) => setYearsExperience(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label htmlFor="prov-headline" className="block text-xs font-semibold text-slate-800">
            Professional headline * (min 10 characters)
          </label>
          <input
            id="prov-headline"
            type="text"
            required
            placeholder="e.g., Domestic Electrician, UPS Wiring & Distribution Panel Specialist"
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <span className="block text-xs font-semibold text-slate-800 mb-2">
            Service categories you serve * (choose 1–6)
          </span>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => {
              const checked = selectedCategories.includes(cat.id);
              return (
                <label
                  key={cat.id}
                  className={`flex items-center gap-2.5 rounded-xl border p-3 text-xs font-medium cursor-pointer transition ${
                    checked
                      ? 'border-teal-600 bg-teal-50 text-teal-950'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleCategory(cat.id)}
                    className="h-4 w-4 rounded border-slate-300 text-teal-700"
                  />
                  <span>{cat.name}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="prov-skills" className="block text-xs font-semibold text-slate-800">
            Specific skills * (comma-separated)
          </label>
          <input
            id="prov-skills"
            type="text"
            required
            placeholder="e.g., Breaker replacement, UPS installation, Fault tracing, Earthing"
            value={skillsText}
            onChange={(e) => setSkillsText(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <label htmlFor="prov-bio" className="block text-xs font-semibold text-slate-800">
            Work experience &amp; approach * (min 30 characters)
          </label>
          <textarea
            id="prov-bio"
            rows={4}
            required
            placeholder="Describe the types of jobs you complete, tools you bring, and what customers can expect..."
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="prov-price" className="block text-xs font-semibold text-slate-800">
              Indicative visit/starting fee (PKR, optional)
            </label>
            <input
              id="prov-price"
              type="number"
              min={0}
              placeholder="e.g., 1500"
              value={indicativePrice}
              onChange={(e) => setIndicativePrice(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="prov-hours" className="block text-xs font-semibold text-slate-800">
              Working hours
            </label>
            <input
              id="prov-hours"
              type="text"
              value={workingHours}
              onChange={(e) => setWorkingHours(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="prov-avail" className="block text-xs font-semibold text-slate-800">
              Current availability
            </label>
            <select
              id="prov-avail"
              value={availabilityStatus}
              onChange={(e) => setAvailabilityStatus(e.target.value as AvailabilityStatus)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
            >
              <option value="available">Available for requests</option>
              <option value="busy">Busy (limited slots)</option>
              <option value="unavailable">Unavailable</option>
            </select>
          </div>
        </div>
      </section>

      {/* Section 2: Priority Service-Area Discovery Configuration */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            2. Service Areas &amp; Coverage Radius
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Customers discover you by city, locality, and optional approximate service base. Do not
            enter your exact private home address.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="prov-country" className="block text-xs font-semibold text-slate-800">
              Country *
            </label>
            <input
              id="prov-country"
              type="text"
              required
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="prov-city" className="block text-xs font-semibold text-slate-800">
              Primary city *
            </label>
            <input
              id="prov-city"
              list="pakistan-cities-list"
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
            <datalist id="pakistan-cities-list">
              {PAKISTAN_CITIES.map((c) => (
                <option key={c.city} value={c.city} />
              ))}
            </datalist>
          </div>

          <div>
            <label htmlFor="prov-locality" className="block text-xs font-semibold text-slate-800">
              Primary area / locality *
            </label>
            <input
              id="prov-locality"
              list="primary-localities-list"
              type="text"
              required
              placeholder="e.g., F-10, Satellite Town, Gulberg"
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
            <datalist id="primary-localities-list">
              {citySuggestions.map((loc) => (
                <option key={loc.name} value={loc.name} />
              ))}
            </datalist>
          </div>

          <div>
            <label htmlFor="prov-radius" className="block text-xs font-semibold text-slate-800">
              Service radius (km) *
            </label>
            <input
              id="prov-radius"
              type="number"
              min={1}
              max={100}
              required
              value={serviceRadiusKm}
              onChange={(e) => setServiceRadiusKm(Number(e.target.value || 10))}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 items-end">
          <div>
            <label htmlFor="prov-landmark" className="block text-xs font-semibold text-slate-800">
              Optional nearby public landmark (NOT home address)
            </label>
            <input
              id="prov-landmark"
              type="text"
              placeholder="e.g., Near F-10 Markaz / Commercial Market"
              value={nearbyLandmark}
              onChange={(e) => setNearbyLandmark(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <button
              type="button"
              onClick={() => void lookupApproximateCoordinates()}
              disabled={geocoding || !city.trim()}
              className="inline-flex items-center gap-2 rounded-xl border border-teal-300 bg-teal-50 px-4 py-2.5 text-xs font-semibold text-teal-900 hover:bg-teal-100 disabled:opacity-50"
            >
              {geocoding ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Compass className="h-4 w-4" />
              )}
              <span>Locate Approximate Area on Map</span>
            </button>
          </div>
        </div>

        <MapPinPicker
          center={mapCenter}
          pin={pin}
          radiusKm={serviceRadiusKm}
          onChangePin={setPin}
        />

        {/* Additional localities */}
        <div className="border-t border-slate-100 pt-5 space-y-3">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              Additional Service Localities (Optional)
            </h3>
            <p className="text-xs text-slate-500">
              Add other sectors or neighbourhoods you actively travel to so customers searching
              those areas find you accurately.
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-2.5">
            <div>
              <label htmlFor="extra-city" className="block text-[11px] font-semibold text-slate-700">
                City
              </label>
              <input
                id="extra-city"
                list="pakistan-cities-list"
                type="text"
                value={draftAreaCity}
                onChange={(e) => setDraftAreaCity(e.target.value)}
                className="mt-1 rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div className="flex-1 min-w-[180px]">
              <label htmlFor="extra-loc" className="block text-[11px] font-semibold text-slate-700">
                Locality / Sector
              </label>
              <input
                id="extra-loc"
                list="extra-localities-list"
                type="text"
                placeholder="e.g., G-11, DHA Phase 2"
                value={draftAreaLocality}
                onChange={(e) => setDraftAreaLocality(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <datalist id="extra-localities-list">
                {draftSuggestions.map((l) => (
                  <option key={l.name} value={l.name} />
                ))}
              </datalist>
            </div>
            <button
              type="button"
              onClick={addExtraArea}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Area
            </button>
          </div>

          {additionalAreas.length > 0 ? (
            <ul className="flex flex-wrap gap-2 pt-1">
              {additionalAreas.map((area, idx) => (
                <li
                  key={`${area.city}-${area.locality}`}
                  className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-medium text-teal-900"
                >
                  <MapPin className="h-3 w-3 text-teal-700" />
                  <span>
                    {area.locality}, {area.city}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${area.locality}`}
                    onClick={() =>
                      setAdditionalAreas((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="text-teal-700 hover:text-red-600"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </section>

      {initialProvider?.approval_status === 'approved' ? (
        <label className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(e) => setIsPublished(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-teal-700"
          />
          <span>
            <strong className="font-semibold text-slate-900">Publish profile in public search</strong>{' '}
            — uncheck to temporarily hide your profile from new customers.
          </span>
        </label>
      ) : null}

      <div className="flex items-center justify-end gap-3">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          <span>
            {saving
              ? 'Saving profile...'
              : initialProvider
                ? 'Save Profile & Service Areas'
                : 'Submit Profile & Continue to Portfolio'}
          </span>
        </button>
      </div>
    </form>
  );
}
