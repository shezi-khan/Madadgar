'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { MAX_PORTFOLIO_IMAGES, validateImageFile } from '@/lib/validation/schemas';
import type { ProviderPortfolioItem } from '@/types/database';

export function PortfolioManager({
  initialItems,
}: {
  initialItems: ProviderPortfolioItem[];
}) {
  const router = useRouter();
  const [items, setItems] = useState<ProviderPortfolioItem[]>(initialItems);
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;

    const check = validateImageFile(file);
    if (!check.valid) {
      setError(check.error || 'Unsupported image file.');
      return;
    }

    setError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.set('image', file);
      if (caption.trim()) fd.set('caption', caption.trim());

      const res = await fetch('/api/provider/portfolio', {
        method: 'POST',
        body: fd,
      });

      const json = (await res.json().catch(() => ({}))) as {
        item?: ProviderPortfolioItem;
        error?: string;
      };

      if (!res.ok || !json.item) {
        setError(json.error || 'Failed to upload portfolio photo.');
        return;
      }

      setItems((prev) => [json.item!, ...prev]);
      setFile(null);
      setCaption('');
      router.refresh();
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/provider/portfolio/${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setItems((prev) => prev.filter((item) => item.id !== id));
        router.refresh();
      } else {
        setError('Could not remove portfolio photo.');
      }
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleUpload}
        className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4"
      >
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Upload Completed Work Photograph ({items.length}/{MAX_PORTFOLIO_IMAGES})
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Upload genuine photos of your installations, repairs, or tools (JPEG, PNG, or WebP up
            to 5 MB). Avoid screenshots or stock photos.
          </p>
        </div>

        {error ? (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="port-file" className="block text-xs font-semibold text-slate-800">
              Select photograph *
            </label>
            <input
              id="port-file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="mt-1.5 block w-full text-xs text-slate-700 file:mr-3 file:rounded-xl file:border-0 file:bg-teal-50 file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-teal-800 hover:file:bg-teal-100"
            />
          </div>

          <div>
            <label htmlFor="port-caption" className="block text-xs font-semibold text-slate-800">
              Short job description / caption
            </label>
            <input
              id="port-caption"
              type="text"
              maxLength={160}
              placeholder="e.g., 5kW hybrid solar inverter & DB wiring in F-11"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={!file || uploading || items.length >= MAX_PORTFOLIO_IMAGES}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-50"
        >
          {uploading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ImagePlus className="h-4 w-4" />
          )}
          <span>{uploading ? 'Uploading...' : 'Add to Portfolio'}</span>
        </button>
      </form>

      {items.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <figure
              key={item.id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
            >
              {item.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.image_url}
                  alt={item.caption || 'Portfolio sample'}
                  className="h-48 w-full object-cover"
                />
              ) : (
                <div className="flex h-48 items-center justify-center bg-slate-100 text-xs text-slate-400">
                  Image uploaded
                </div>
              )}
              <div className="flex items-center justify-between gap-2 p-3">
                <figcaption className="text-xs text-slate-700 truncate">
                  {item.caption || 'Work sample'}
                </figcaption>
                <button
                  type="button"
                  disabled={deletingId === item.id}
                  onClick={() => void handleDelete(item.id)}
                  aria-label="Delete portfolio photo"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                >
                  {deletingId === item.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                </button>
              </div>
            </figure>
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500">
          No portfolio photographs uploaded yet. Adding clear photos of real work significantly
          improves customer trust.
        </div>
      )}
    </div>
  );
}
