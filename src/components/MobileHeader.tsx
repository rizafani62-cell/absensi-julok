import React from 'react';
import { Bell, ChevronLeft } from 'lucide-react';
import { SmanJulokLogo } from './AppIcons';

interface MobileHeaderProps {
  showBack?: boolean;
  onBack?: () => void;
  unreadCount: number;
  onOpenNotifications: () => void;
}

export function MobileHeader({
  showBack = false,
  onBack,
  unreadCount,
  onOpenNotifications,
}: MobileHeaderProps) {
  return (
    <header className="lg:hidden bg-[#1E46B8] text-white pt-2.5 pb-3 px-4 rounded-b-[18px] relative shadow-xs">
      <div className="flex items-center justify-between min-h-[44px]">
        {showBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="Kembali"
            className="w-11 h-11 rounded-full flex items-center justify-center text-white hover:bg-white/10 active:bg-white/20 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        ) : (
          <SmanJulokLogo compact />
        )}

        {showBack && (
          <div className="absolute left-1/2 -translate-x-1/2">
            <SmanJulokLogo compact />
          </div>
        )}

        <button
          type="button"
          onClick={onOpenNotifications}
          aria-label="Buka notifikasi"
          className="relative w-11 h-11 rounded-full flex items-center justify-center text-white hover:bg-white/10 active:bg-white/20 transition-colors cursor-pointer"
        >
          <Bell className="w-5 h-5 fill-white" />
          {unreadCount > 0 && (
            <span className="absolute top-2 right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-[#F59E0B] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
              {unreadCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
