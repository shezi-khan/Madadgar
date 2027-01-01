import type { Metadata } from 'next';
import { requireAdminUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import {
  CategoryCreateForm,
  CategoryToggleButton,
} from '@/components/admin/admin-controls';
import type { ServiceCategory } from '@/types/database';

export const metadata: Metadata = {
  title: 'Admin — Service Categories',
};

export default async function AdminCategoriesPage() {
  await requireAdminUser();
  const supabase = await createClient();

  const { data } = supabase
    ? await supabase
        .from('service_categories')
        .select('*')
        .order('sort_order', { ascending: true })
    : { data: [] };

  const categories = (data as ServiceCategory[] | null) ?? [];

  return (
    <div className="space-y-6">
      <CategoryCreateForm />

      <div className="rounded-3xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-slate-900">Manage Categories</h2>
        <div className="mt-4 divide-y divide-slate-100">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
            >
              <div>
                <p className="font-bold text-slate-900">
                  {cat.name}{' '}
                  <span className="font-normal text-slate-400">(/services/{cat.slug})</span>
                </p>
                <p className="text-slate-600">{cat.description}</p>
              </div>
              <div className="flex items-center gap-2.5">
                <span
                  className={`rounded-full px-2.5 py-0.5 font-semibold ${
                    cat.is_active
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {cat.is_active ? 'Active' : 'Inactive'}
                </span>
                <CategoryToggleButton category={cat} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
