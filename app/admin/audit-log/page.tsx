import type { Metadata } from 'next';
import { requireAdminUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { formatDateTime } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Admin — Audit Log',
};

export default async function AdminAuditLogPage() {
  await requireAdminUser();
  const supabase = await createClient();

  const { data } = supabase
    ? await supabase
        .from('admin_audit_log')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(80)
    : { data: [] };

  const entries = data ?? [];

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6">
      <h2 className="text-lg font-bold text-slate-900">Moderation Audit Log</h2>
      <p className="mt-0.5 text-xs text-slate-600">
        Chronological record of provider approvals, suspensions, category updates, and review/report
        moderation.
      </p>

      {entries.length > 0 ? (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2.5 pr-4">Timestamp</th>
                <th className="py-2.5 pr-4">Action</th>
                <th className="py-2.5 pr-4">Target</th>
                <th className="py-2.5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td className="py-2.5 pr-4 text-slate-500 whitespace-nowrap">
                    {formatDateTime(entry.created_at)}
                  </td>
                  <td className="py-2.5 pr-4 font-bold text-slate-900">{entry.action}</td>
                  <td className="py-2.5 pr-4 text-slate-600">
                    {entry.target_type} {entry.target_id ? `(${String(entry.target_id).slice(0, 8)}…)` : ''}
                  </td>
                  <td className="py-2.5 font-mono text-[11px] text-slate-600">
                    {entry.details ? JSON.stringify(entry.details) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-6 text-xs text-slate-500">No moderation events recorded yet.</p>
      )}
    </div>
  );
}
