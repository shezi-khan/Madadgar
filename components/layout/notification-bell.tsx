'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck } from 'lucide-react';
import type { NotificationItem } from '@/types/database';
import { formatDateTime } from '@/lib/utils';

export function NotificationBell({
  initialUnread,
  isProvider,
}: {
  initialUnread: number;
  isProvider: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [fetchedUnread, setFetchedUnread] = useState<{
    baseInitial: number;
    count: number;
  } | null>(null);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const unreadCount =
    fetchedUnread && fetchedUnread.baseInitial === initialUnread
      ? fetchedUnread.count
      : initialUnread;

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  async function loadNotifications() {
    setLoading(true);
    try {
      const res = await fetch('/api/notifications?limit=12');
      if (res.ok) {
        const json = (await res.json()) as {
          notifications: NotificationItem[];
          unreadCount: number;
        };
        setItems(json.notifications);
        setFetchedUnread({ baseInitial: initialUnread, count: json.unreadCount });
      }
    } finally {
      setLoading(false);
    }
  }

  function handleToggle() {
    const next = !open;
    setOpen(next);
    if (next) {
      void loadNotifications();
    }
  }

  async function markAllRead() {
    const res = await fetch('/api/notifications', { method: 'PATCH' });
    if (res.ok) {
      const now = new Date().toISOString();
      setFetchedUnread({ baseInitial: initialUnread, count: 0 });
      setItems((prev) => prev.map((n) => ({ ...n, read_at: n.read_at ?? now })));
    }
  }

  async function markSingleRead(id: string) {
    const res = await fetch(`/api/notifications/${id}`, { method: 'PATCH' });
    if (res.ok) {
      const now = new Date().toISOString();
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read_at: now } : n)));
      setFetchedUnread({
        baseInitial: initialUnread,
        count: Math.max(0, unreadCount - 1),
      });
    }
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={handleToggle}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        aria-expanded={open}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:border-teal-600 hover:text-teal-700"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-amber-600 px-1.5 py-0.5 text-[11px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 mt-2 w-80 max-w-[92vw] rounded-2xl border border-slate-200 bg-white p-3 shadow-xl sm:w-96 z-50">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <h3 className="text-sm font-semibold text-slate-900">Notifications</h3>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            ) : null}
          </div>

          <div className="mt-2 max-h-80 overflow-y-auto divide-y divide-slate-100">
            {loading ? (
              <p className="py-6 text-center text-xs text-slate-500">Loading updates...</p>
            ) : items.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                No notifications yet. Request and job status updates appear here.
              </p>
            ) : (
              items.map((item) => {
                const href = item.related_request_id
                  ? isProvider &&
                    (item.type === 'request_created' ||
                      item.type === 'job_completed' ||
                      item.type === 'review_received')
                    ? `/provider/requests/${item.related_request_id}`
                    : `/dashboard/requests/${item.related_request_id}`
                  : '/dashboard';

                return (
                  <div
                    key={item.id}
                    className={`py-2.5 px-2 rounded-lg transition ${
                      item.read_at ? 'bg-white' : 'bg-teal-50/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={href}
                        onClick={() => {
                          if (!item.read_at) void markSingleRead(item.id);
                          setOpen(false);
                        }}
                        className="text-xs font-semibold text-slate-900 hover:text-teal-700"
                      >
                        {item.title}
                      </Link>
                      {!item.read_at ? (
                        <button
                          type="button"
                          onClick={() => void markSingleRead(item.id)}
                          className="shrink-0 text-[11px] font-medium text-teal-700 hover:underline"
                        >
                          Read
                        </button>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600">{item.body}</p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {formatDateTime(item.created_at)}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
