import type { Metadata } from 'next';
import { requireAdminUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { formatDate } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Admin — Users',
};

export default async function AdminUsersPage() {
  await requireAdminUser();
  const supabase = await createClient();

  const { data } = supabase
    ? await supabase
        .from('profiles')
        .select('id, full_name, email, role, city, locality, created_at')
        .order('created_at', { ascending: false })
        .limit(60)
    : { data: [] };

  const users = data ?? [];

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6">
      <h2 className="text-lg font-bold text-slate-900">Registered Platform Users</h2>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 text-slate-500">
            <tr>
              <th className="py-2.5 pr-4">Name</th>
              <th className="py-2.5 pr-4">Email</th>
              <th className="py-2.5 pr-4">Role</th>
              <th className="py-2.5 pr-4">Area</th>
              <th className="py-2.5">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="py-2.5 pr-4 font-semibold text-slate-900">{u.full_name}</td>
                <td className="py-2.5 pr-4 text-slate-600">{u.email || '—'}</td>
                <td className="py-2.5 pr-4">
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold uppercase text-slate-700">
                    {u.role}
                  </span>
                </td>
                <td className="py-2.5 pr-4 text-slate-600">
                  {u.locality || u.city ? `${u.locality || ''} ${u.city || ''}` : '—'}
                </td>
                <td className="py-2.5 text-slate-500">{formatDate(u.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
