import React from 'react';
import {
  Bell,
  BookOpenCheck,
  CalendarDays,
  GraduationCap,
  Home,
  LogOut,
  QrCode,
  User,
  Users,
} from 'lucide-react';
import type { AppRoute, UserProfile } from '../types';
import { SmanJulokLogo } from './AppIcons';
import { getInitials } from '../lib/dateUtils';

interface DesktopSidebarProps {
  route: AppRoute;
  onNavigate: (r: AppRoute) => void;
  profile: UserProfile | null;
  unreadCount: number;
  onOpenNotifications: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{ id: AppRoute; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'home', label: 'Beranda', icon: Home },
  { id: 'riwayat', label: 'Riwayat', icon: CalendarDays },
  { id: 'mengajar', label: 'Mengajar', icon: GraduationCap },
  { id: 'data-murid', label: 'Data Murid', icon: Users },
  { id: 'riwayat-kelas', label: 'Riwayat Kelas', icon: BookOpenCheck },
  { id: 'qr-siswa', label: 'QR Siswa', icon: QrCode },
  { id: 'profil', label: 'Profil', icon: User },
];

export function DesktopSidebar({
  route,
  onNavigate,
  profile,
  unreadCount,
  onOpenNotifications,
  onSignOut,
}: DesktopSidebarProps) {
  const displayName = profile?.displayName || 'Desi Muliana';
  const schoolName = profile?.schoolName || 'SMA Negeri 1 Julok';
  const initials = getInitials(displayName);

  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-72 lg:shrink-0 bg-[#1E46B8] text-white min-h-screen sticky top-0 self-start p-5 justify-between">
      <div className="space-y-8">
        <div className="flex items-center justify-between px-1">
          <SmanJulokLogo />
          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label="Buka notifikasi"
            className="relative w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Bell className="w-5 h-5 text-white" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F59E0B] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>
        </div>

        {/* User summary */}
        <div className="bg-white/10 rounded-2xl p-3.5 flex items-center gap-3">
          <div
            aria-label={`Singkatan nama ${initials}`}
            className="w-11 h-11 rounded-xl bg-white text-[#1E46B8] font-bold text-sm uppercase tracking-wide flex items-center justify-center shrink-0 select-none"
          >
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-white leading-snug break-words">
              {displayName}
            </p>
            <p className="text-xs text-blue-100 truncate mt-0.5">{schoolName}</p>
          </div>
        </div>

        <nav className="space-y-1.5" aria-label="Menu utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white text-[#1E46B8] shadow-sm'
                    : 'text-blue-100 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <button
        type="button"
        onClick={onSignOut}
        className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-blue-100 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
      >
        <LogOut className="w-5 h-5 shrink-0" />
        <span>Keluar</span>
      </button>
    </aside>
  );
}
