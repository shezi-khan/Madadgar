import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getActiveCategories } from '@/lib/data/queries';
import { CategoryIcon } from '@/components/ui/category-icon';

export const metadata: Metadata = {
  title: 'Service Categories',
  description: 'Explore active home and technical service categories on Madadgar.',
};

export default async function ServicesPage() {
  const categories = await getActiveCategories();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
          Technical &amp; Home Service Categories
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Select a service category to discover approved local providers serving your city and
          neighbourhood.
        </p>
      </div>

      {categories.length > 0 ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/services/${cat.slug}`}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-teal-600 hover:shadow-md"
            >
              <div>
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 transition group-hover:bg-teal-700 group-hover:text-white">
                  <CategoryIcon icon={cat.icon} className="h-6 w-6" />
                </span>
                <h2 className="mt-4 text-lg font-bold text-slate-900 group-hover:text-teal-700">
                  {cat.name}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{cat.description}</p>
              </div>

              <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700">
                <span>View {cat.name} providers</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          No active service categories found yet.
        </div>
      )}
    </div>
  );
}
