'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, ImagePlus, Loader2, X } from 'lucide-react';
import {
  getLocalitiesForCity,
  PAKISTAN_CITIES,
} from '@/lib/location/pakistan-areas';
import { MAX_REQUEST_IMAGES, validateImageFile } from '@/lib/validation/schemas';
import type { ServiceCategory } from '@/types/database';

export function CreateRequestForm({
  providerId,
  providerName,
  categories,
  defaultCity,
  defaultLocality,
  isAuthenticated,
  isOwnProfile,
}: {
  providerId: string;
  providerName: string;
  categories: ServiceCategory[];
  defaultCity: string;
  defaultLocality: string;
  isAuthenticated: boolean;
  isOwnProfile: boolean;
}) {
  const router = useRouter();
  const [categoryId, setCategoryId] = useState(categories[0]?.id || '');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [city, setCity] = useState(defaultCity || 'Islamabad');
  const [locality, setLocality] = useState(defaultLocality || '');
  const [preferredDate, setPreferredDate] = useState('');
  const [preferredTime, setPreferredTime] = useState('Morning (9 AM – 12 PM)');
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const localities = getLocalitiesForCity(city);

  if (isOwnProfile) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-xs text-slate-600">
        This is your own public provider profile. Switch to{' '}
        <Link href="/provider/dashboard" className="font-semibold text-teal-700 underline">
          Provider Workspace
        </Link>{' '}
        to manage incoming customer requests.
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-5">
        <h3 className="text-sm font-bold text-slate-900">Request Service from {providerName}</h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">
          Sign in to describe your repair task, attach up to 5 problem photos, and track job
          progress end to end.
        </p>
        <Link
          href={`/login?next=/providers/${providerId}`}
          className="mt-4 inline-flex w-full items-center justify-center rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-800"
        >
          Sign in to Request Service
        </Link>
      </div>
    );
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const selected = Array.from(e.target.files || []);
    if (files.length + selected.length > MAX_REQUEST_IMAGES) {
      setError(`You can attach at most ${MAX_REQUEST_IMAGES} photographs.`);
      return;
    }
    for (const f of selected) {
      const check = validateImageFile(f);
      if (!check.valid) {
        setError(check.error || 'Invalid image file.');
        return;
      }
    }
    setFiles((prev) => [...prev, ...selected]);
    e.target.value = '';
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.set('providerId', providerId);
      formData.set('categoryId', categoryId);
      formData.set('title', title);
      formData.set('description', description);
      formData.set('city', city);
      formData.set('locality', locality);
      if (preferredDate) formData.set('preferredDate', preferredDate);
      if (preferredTime) formData.set('preferredTime', preferredTime);
      for (const file of files) {
        formData.append('images', file);
      }

      const res = await fetch('/api/requests', {
        method: 'POST',
        body: formData,
      });

      const json = (await res.json().catch(() => ({}))) as {
        request?: { id: string };
        error?: string;
      };

      if (!res.ok || !json.request) {
        setError(json.error || 'Unable to submit service request.');
        return;
      }

      router.push(`/dashboard/requests/${json.request.id}`);
      router.refresh();
    } catch {
      setError('Network error while submitting your service request.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
    >
      <div>
        <h3 className="text-base font-bold text-slate-900">Request Service</h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Send task details directly to {providerName}. Photos remain private to you and this
          assigned provider.
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
          <span>{error}</span>
        </div>
      ) : null}

      <div>
        <label htmlFor="req-category" className="block text-xs font-semibold text-slate-800">
          Service category *
        </label>
        <select
          id="req-category"
          required
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
        >
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="req-title" className="block text-xs font-semibold text-slate-800">
          Task summary *
        </label>
        <input
          id="req-title"
          type="text"
          required
          minLength={5}
          maxLength={120}
          placeholder="e.g., Main distribution board breaker tripping repeatedly"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
        />
      </div>

      <div>
        <label htmlFor="req-desc" className="block text-xs font-semibold text-slate-800">
          Problem description * (min 20 characters)
        </label>
        <textarea
          id="req-desc"
          rows={3}
          required
          minLength={20}
          maxLength={2000}
          placeholder="Explain symptoms, appliance brand/model if relevant, and access notes..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
        />
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label htmlFor="req-city" className="block text-xs font-semibold text-slate-800">
            City *
          </label>
          <input
            id="req-city"
            list="req-cities-list"
            type="text"
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <datalist id="req-cities-list">
            {PAKISTAN_CITIES.map((c) => (
              <option key={c.city} value={c.city} />
            ))}
          </datalist>
        </div>

        <div>
          <label htmlFor="req-locality" className="block text-xs font-semibold text-slate-800">
            Locality / Sector *
          </label>
          <input
            id="req-locality"
            list="req-localities-list"
            type="text"
            required
            placeholder="e.g., F-10/3"
            value={locality}
            onChange={(e) => setLocality(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <datalist id="req-localities-list">
            {localities.map((l) => (
              <option key={l.name} value={l.name} />
            ))}
          </datalist>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label htmlFor="req-date" className="block text-xs font-semibold text-slate-800">
            Preferred date
          </label>
          <input
            id="req-date"
            type="date"
            value={preferredDate}
            onChange={(e) => setPreferredDate(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
        </div>

        <div>
          <label htmlFor="req-time" className="block text-xs font-semibold text-slate-800">
            Preferred window
          </label>
          <select
            id="req-time"
            value={preferredTime}
            onChange={(e) => setPreferredTime(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
          >
            <option value="Morning (9 AM – 12 PM)">Morning (9 AM – 12 PM)</option>
            <option value="Afternoon (12 PM – 4 PM)">Afternoon (12 PM – 4 PM)</option>
            <option value="Evening (4 PM – 8 PM)">Evening (4 PM – 8 PM)</option>
            <option value="Urgent / Flexible">Urgent / Flexible</option>
          </select>
        </div>
      </div>

      <div>
        <span className="block text-xs font-semibold text-slate-800 mb-1.5">
          Problem photographs (optional, up to 5 JPEG/PNG/WebP, max 5 MB each)
        </span>
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-xs font-medium text-slate-700 hover:border-teal-600">
          <ImagePlus className="h-4 w-4 text-teal-700" />
          <span>Add photograph ({files.length}/5)</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={handleFileChange}
            className="sr-only"
          />
        </label>

        {files.length > 0 ? (
          <ul className="mt-2 space-y-1">
            {files.map((f, idx) => (
              <li
                key={`${f.name}-${idx}`}
                className="flex items-center justify-between rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] text-slate-700"
              >
                <span className="truncate max-w-[200px]">{f.name}</span>
                <button
                  type="button"
                  onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                  aria-label={`Remove ${f.name}`}
                  className="text-slate-500 hover:text-red-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={submitting || categories.length === 0}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-xs font-bold text-white shadow-sm hover:bg-teal-800 disabled:opacity-50"
      >
        {submitting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <CheckCircle2 className="h-4 w-4" />
        )}
        <span>{submitting ? 'Submitting Request...' : 'Submit Service Request'}</span>
      </button>
    </form>
  );
}
