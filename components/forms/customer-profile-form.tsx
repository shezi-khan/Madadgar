'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Loader2, Upload } from 'lucide-react';
import {
  getLocalitiesForCity,
  PAKISTAN_CITIES,
} from '@/lib/location/pakistan-areas';
import type { PreferredLanguage, Profile } from '@/types/database';

export function CustomerProfileForm({
  profile,
  emailVerified,
}: {
  profile: Profile;
  emailVerified: boolean;
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState(profile.full_name);
  const [phone, setPhone] = useState(profile.phone || '');
  const [city, setCity] = useState(profile.city || '');
  const [locality, setLocality] = useState(profile.locality || '');
  const [preferredLanguage, setPreferredLanguage] = useState<PreferredLanguage>(
    profile.preferred_language || 'en'
  );
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const localities = getLocalitiesForCity(city);

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.set('avatar', file);
      const res = await fetch('/api/profile', {
        method: 'POST',
        body: fd,
      });
      const json = (await res.json().catch(() => ({}))) as {
        avatarUrl?: string;
        error?: string;
      };
      if (!res.ok || !json.avatarUrl) {
        setError(json.error || 'Avatar upload failed.');
        return;
      }
      setAvatarUrl(json.avatarUrl);
      router.refresh();
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);

    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          phone,
          city,
          locality,
          preferredLanguage,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(json.error || 'Unable to update profile.');
        return;
      }
      setMessage('Your profile preferences have been saved.');
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSave}
      className="max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 space-y-5"
    >
      <div className="flex items-center gap-4">
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatarUrl}
            alt={fullName}
            className="h-16 w-16 rounded-2xl object-cover border border-slate-200"
          />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-700 text-xl font-bold text-white">
            {fullName.slice(0, 1).toUpperCase()}
          </div>
        )}

        <div>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-teal-600">
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            <span>{uploading ? 'Uploading...' : 'Upload Profile Photo'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAvatarChange}
              className="sr-only"
            />
          </label>
          <p className="mt-1 text-[11px] text-slate-500">
            Email: {profile.email} •{' '}
            {emailVerified ? (
              <span className="font-semibold text-teal-700">Email verified</span>
            ) : (
              <span className="text-amber-700">Email unverified</span>
            )}
          </p>
        </div>
      </div>

      {error ? (
        <p className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</p>
      ) : null}
      {message ? (
        <p className="flex items-center gap-2 rounded-xl bg-teal-50 p-3 text-xs text-teal-900">
          <CheckCircle2 className="h-4 w-4 text-teal-700" />
          <span>{message}</span>
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="cust-name" className="block text-xs font-semibold text-slate-800">
            Full name *
          </label>
          <input
            id="cust-name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="cust-phone" className="block text-xs font-semibold text-slate-800">
            Phone number (private — never displayed publicly)
          </label>
          <input
            id="cust-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="03XX-XXXXXXX"
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="cust-city" className="block text-xs font-semibold text-slate-800">
            Default City
          </label>
          <input
            id="cust-city"
            list="cust-cities-list"
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <datalist id="cust-cities-list">
            {PAKISTAN_CITIES.map((c) => (
              <option key={c.city} value={c.city} />
            ))}
          </datalist>
        </div>

        <div>
          <label htmlFor="cust-loc" className="block text-xs font-semibold text-slate-800">
            Default Locality
          </label>
          <input
            id="cust-loc"
            list="cust-loc-list"
            type="text"
            value={locality}
            onChange={(e) => setLocality(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <datalist id="cust-loc-list">
            {localities.map((l) => (
              <option key={l.name} value={l.name} />
            ))}
          </datalist>
        </div>

        <div>
          <label htmlFor="cust-lang" className="block text-xs font-semibold text-slate-800">
            Preferred Language
          </label>
          <select
            id="cust-lang"
            value={preferredLanguage}
            onChange={(e) => setPreferredLanguage(e.target.value as PreferredLanguage)}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="en">English</option>
            <option value="ur">اردو (Urdu)</option>
            <option value="roman_ur">Roman Urdu</option>
          </select>
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-50"
      >
        {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
        <span>Save Profile Preferences</span>
      </button>
    </form>
  );
}
