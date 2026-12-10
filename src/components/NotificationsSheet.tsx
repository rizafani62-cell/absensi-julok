import React from 'react';
import { Bell, CheckCheck, X } from 'lucide-react';
import type { AppNotification } from '../types';

interface NotificationsSheetProps {
  open: boolean;
  onClose: () => void;
  notifications: AppNotification[];
  onMarkRead: (id: string) => Promise<void>;
  onMarkAllRead: () => Promise<void>;
}

export function NotificationsSheet({
  open,
  onClose,
  notifications,
  onMarkRead,
  onMarkAllRead,
}: NotificationsSheetProps) {
  if (!open) return null;

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end lg:items-center justify-center p-0 lg:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Notifikasi"
    >
      <div className="bg-white w-full max-w-md rounded-t-3xl lg:rounded-3xl shadow-2xl max-h-[82vh] flex flex-col overflow-hidden">
        <div className="w-10 h-1.5 bg-slate-200 rounded-full mx-auto mt-3 lg:hidden" />

        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-50 text-[#1E46B8] flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Notifikasi</h2>
              <p className="text-xs text-slate-500">
                {unreadCount > 0 ? `${unreadCount} belum dibaca` : 'Semua sudah dibaca'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void onMarkAllRead()}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#1E46B8] hover:bg-sky-50 transition-colors inline-flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Tandai Dibaca
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup notifikasi"
              className="w-9 h-9 rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {notifications.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Bell className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">
                Belum ada notifikasi
              </p>
              <p className="text-xs text-slate-500">
                Aktivitas check-in, jadwal mengajar, dan presensi siswa akan muncul di sini.
              </p>
            </div>
          ) : (
            notifications.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (!item.read) void onMarkRead(item.id);
                }}
                className={`w-full text-left p-3.5 rounded-2xl border transition-colors cursor-pointer ${
                  item.read
                    ? 'bg-white border-slate-100 text-slate-600'
                    : 'bg-sky-50/70 border-sky-100 text-slate-900'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">
                    {item.title}
                  </p>
                  {!item.read && (
                    <span className="text-[11px] font-semibold text-[#1E46B8] shrink-0">
                      Baru
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {item.message}
                </p>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
