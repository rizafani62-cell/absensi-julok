import React from 'react';

export function SmanJulokLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      {/* SMAN 1 Julok Shield + Book + Attendance Check Emblem */}
      <svg
        width={compact ? 30 : 38}
        height={compact ? 30 : 38}
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Outer school shield */}
        <path
          d="M22 3L37 8.5V20.5C37 30.2 30.6 37.9 22 41C13.4 37.9 7 30.2 7 20.5V8.5L22 3Z"
          fill="#153593"
          stroke="white"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Inner golden trim */}
        <path
          d="M22 6.2L33.8 10.6V20.4C33.8 28.2 28.6 34.4 22 37.2C15.4 34.4 10.2 28.2 10.2 20.4V10.6L22 6.2Z"
          stroke="#FBBF24"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Top star */}
        <path
          d="M22 9.5L23.1 12.1L25.9 12.3L23.7 14.1L24.4 16.9L22 15.4L19.6 16.9L20.3 14.1L18.1 12.3L20.9 12.1L22 9.5Z"
          fill="#FBBF24"
        />
        {/* Open book */}
        <path
          d="M14 20.5C16.8 19.3 19.6 19.6 22 21.2C24.4 19.6 27.2 19.3 30 20.5V28.5C27.2 27.4 24.4 27.7 22 29.2C19.6 27.7 16.8 27.4 14 28.5V20.5Z"
          fill="white"
          fillOpacity="0.95"
        />
        <path d="M22 21.2V29.2" stroke="#1E46B8" strokeWidth="1.6" strokeLinecap="round" />
        {/* Attendance check badge */}
        <circle cx="32.5" cy="31.5" r="7.5" fill="#F59E0B" stroke="white" strokeWidth="2" />
        <path
          d="M29.4 31.5L31.5 33.6L35.8 29.3"
          stroke="white"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <div className="flex flex-col leading-tight min-w-0">
        <span
          className={`${
            compact ? 'text-[10px]' : 'text-[11px]'
          } font-bold uppercase tracking-[0.14em] text-[#FCD34D]`}
        >
          Absensi
        </span>
        <span
          className={`${
            compact ? 'text-[16px] sm:text-[18px]' : 'text-[19px]'
          } font-extrabold tracking-tight text-white whitespace-nowrap`}
        >
          SMAN 1 Julok
        </span>
      </div>
    </div>
  );
}

export function CheckInDoorIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect x="9" y="4" width="13" height="20" rx="2.5" fill="#1D4ED8" />
      <rect x="12" y="7" width="7" height="14" rx="1" fill="#93C5FD" />
      <circle cx="17.5" cy="14" r="1.1" fill="#1E3A8A" />
      <path
        d="M4 14H13M13 14L10 11M13 14L10 17"
        stroke="#0EA5E9"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="22" cy="21" r="4" fill="#38BDF8" stroke="white" strokeWidth="1.5" />
      <path d="M20.5 21L21.6 22.1L23.7 19.9" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CheckOutDoorIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect x="6" y="4" width="13" height="20" rx="2.5" fill="#DC2626" />
      <rect x="9" y="7" width="7" height="14" rx="1" fill="#FCA5A5" />
      <circle cx="14.5" cy="14" r="1.1" fill="#7F1D1D" />
      <path
        d="M15 14H24M24 14L21 11M24 14L21 17"
        stroke="#EF4444"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="19.5" cy="21" r="4" fill="#F87171" stroke="white" strokeWidth="1.5" />
      <path d="M18 21L19.1 22.1L21.2 19.9" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function MenuRiwayatIcon() {
  return (
    <svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect x="7" y="10" width="28" height="28" rx="6" fill="#E0F2FE" stroke="#1D4ED8" strokeWidth="2.4" />
      <path d="M7 17H35" stroke="#1D4ED8" strokeWidth="2.4" />
      <path d="M14 7V12M28 7V12" stroke="#1D4ED8" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M13 22.5L15.2 24.7L18.5 21.4" stroke="#0EA5E9" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M21.5 23H30" stroke="#60A5FA" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M13 29.5L15.2 31.7L18.5 28.4" stroke="#0EA5E9" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M21.5 30H27" stroke="#60A5FA" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="34" cy="34" r="8.5" fill="white" stroke="#1D4ED8" strokeWidth="2.4" />
      <circle cx="34" cy="34" r="6" fill="#DBEAFE" />
      <path d="M34 30.5V34.2L36.8 35.8" stroke="#1D4ED8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function MenuMengajarIcon() {
  return (
    <svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      {/* Whiteboard */}
      <rect x="20" y="10" width="22" height="17" rx="3" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="2.2" />
      <path d="M24 16H36M24 20.5H32" stroke="#60A5FA" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M25 27L22 36M37 27L40 36" stroke="#1D4ED8" strokeWidth="2.2" strokeLinecap="round" />
      {/* Teacher figure */}
      <circle cx="13" cy="13.5" r="4.2" fill="#FDBA74" stroke="#1E3A8A" strokeWidth="1.8" />
      <path d="M9.5 11.8C10.5 9.2 15.5 9.2 16.5 11.8" stroke="#1E3A8A" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M7.5 26C7.5 21.8 10 19.5 13 19.5C16 19.5 18.5 21.8 18.5 26V30H7.5V26Z" fill="#1D4ED8" />
      <path d="M10 30V40M16 30V40" stroke="#1E3A8A" strokeWidth="2.6" strokeLinecap="round" />
      {/* Pointer */}
      <path d="M17.5 22L27 16" stroke="#1E3A8A" strokeWidth="2" strokeLinecap="round" />
      {/* Check badge */}
      <circle cx="35" cy="30" r="6.5" fill="white" stroke="#1D4ED8" strokeWidth="2.2" />
      <path d="M32.3 30L34.2 31.9L38 28.1" stroke="#0EA5E9" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function MenuDataMuridIcon() {
  return (
    <svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      {/* Student list card behind */}
      <rect x="22" y="7" width="19" height="21" rx="3.5" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="2" />
      <circle cx="27" cy="13.5" r="2" fill="#3B82F6" />
      <path d="M31 13.5H37.5M26 18.5H37.5M26 22.5H35" stroke="#60A5FA" strokeWidth="2" strokeLinecap="round" />
      {/* Left student */}
      <circle cx="13.5" cy="21" r="3.6" fill="#FDBA74" stroke="#1E3A8A" strokeWidth="1.6" />
      <path d="M10.5 19.5C11.5 17.3 15.5 17.3 16.5 19.5" stroke="#1E3A8A" strokeWidth="2" strokeLinecap="round" />
      <path d="M8 34C8 29.2 10.4 26.8 13.5 26.8C16.6 26.8 19 29.2 19 34V37H8V34Z" fill="#2563EB" stroke="white" strokeWidth="1.2" />
      {/* Right hijab student */}
      <circle cx="34.5" cy="21.5" r="3.6" fill="#FDBA74" stroke="#1E3A8A" strokeWidth="1.6" />
      <path d="M30.4 23C30.4 18.5 38.6 18.5 38.6 23V27.5H30.4V23Z" stroke="#60A5FA" strokeWidth="2" fill="none" />
      <path d="M29 34.5C29 29.8 31.4 27.3 34.5 27.3C37.6 27.3 40 29.8 40 34.5V37H29V34.5Z" fill="#3B82F6" stroke="white" strokeWidth="1.2" />
      {/* Center student */}
      <circle cx="24" cy="18.5" r="4.2" fill="#FDBA74" stroke="#1E3A8A" strokeWidth="1.7" />
      <path d="M20.4 16.6C21.6 14 26.4 14 27.6 16.6" stroke="#1E3A8A" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M17.2 35C17.2 29.4 20.1 26.2 24 26.2C27.9 26.2 30.8 29.4 30.8 35V39.5H17.2V35Z" fill="#1D4ED8" stroke="white" strokeWidth="1.5" />
      <path d="M22.2 27.5L24 31.5L25.8 27.5" fill="white" />
    </svg>
  );
}

export function MenuRiwayatKelasIcon() {
  return (
    <svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      {/* Classroom whiteboard */}
      <rect x="9" y="8" width="27" height="17" rx="3.2" fill="#E0F2FE" stroke="#1D4ED8" strokeWidth="2.3" />
      <path d="M14 14H31M14 18.5H26" stroke="#60A5FA" strokeWidth="2.2" strokeLinecap="round" />
      {/* Desk & chairs */}
      <rect x="10" y="29" width="18" height="3.5" rx="1.5" fill="#1D4ED8" />
      <path d="M13 32.5V39M25 32.5V39" stroke="#1D4ED8" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M16 25.5H22" stroke="#3B82F6" strokeWidth="2.4" strokeLinecap="round" />
      {/* Clock badge */}
      <circle cx="34.5" cy="33.5" r="8.2" fill="white" stroke="#1D4ED8" strokeWidth="2.4" />
      <circle cx="34.5" cy="33.5" r="5.6" fill="#DBEAFE" />
      <path d="M34.5 30.2V33.7L37.1 35.3" stroke="#1D4ED8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function MenuQrSiswaIcon() {
  return (
    <svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      {/* Corner scanner brackets */}
      <path d="M8 14V10C8 8.9 8.9 8 10 8H14M34 8H38C39.1 8 40 8.9 40 10V14M8 34V38C8 39.1 8.9 40 10 40H14" stroke="#1D4ED8" strokeWidth="2.5" strokeLinecap="round" />
      {/* QR grid */}
      <rect x="13" y="13" width="7" height="7" rx="1.5" fill="#1D4ED8" />
      <rect x="15" y="15" width="3" height="3" fill="white" />
      <rect x="26" y="13" width="7" height="7" rx="1.5" fill="#1D4ED8" />
      <rect x="28" y="15" width="3" height="3" fill="white" />
      <rect x="13" y="26" width="7" height="7" rx="1.5" fill="#1D4ED8" />
      <rect x="15" y="28" width="3" height="3" fill="white" />
      <rect x="22" y="22" width="3.5" height="3.5" fill="#3B82F6" />
      {/* Student badge */}
      <circle cx="34" cy="27" r="4.2" fill="#FDBA74" stroke="#1E3A8A" strokeWidth="1.8" />
      <path d="M27.5 39C27.5 34.8 30.2 32.5 34 32.5C37.8 32.5 40.5 34.8 40.5 39H27.5Z" fill="#2563EB" stroke="white" strokeWidth="1.4" />
      <circle cx="24" cy="36" r="4" fill="#EF4444" stroke="white" strokeWidth="1.4" />
      <path d="M22.5 36L23.6 37.1L25.8 34.9" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function MenuProfilIcon() {
  return (
    <svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect x="8" y="9" width="32" height="30" rx="6" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="2.2" />
      <rect x="11" y="12" width="26" height="24" rx="4" fill="#DBEAFE" />
      <circle cx="24" cy="20.5" r="4.5" fill="#FDBA74" stroke="#1E3A8A" strokeWidth="1.8" />
      <path d="M19.5 18.5C20.8 15.6 27.2 15.6 28.5 18.5" stroke="#1E3A8A" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M16 34C16 29 19.2 26.5 24 26.5C28.8 26.5 32 29 32 34" fill="#2563EB" />
      <circle cx="36" cy="35" r="6" fill="#0EA5E9" stroke="white" strokeWidth="2" />
      <circle cx="36" cy="33.8" r="1.6" fill="white" />
      <path d="M33.2 38C33.6 36.6 34.6 36 36 36C37.4 36 38.4 36.6 38.8 38" stroke="white" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function DashedClockEmptyIcon() {
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <circle
        cx="24"
        cy="24"
        r="16"
        stroke="#0284C7"
        strokeWidth="4"
        strokeDasharray="4 4"
      />
      <path
        d="M24 15V24.5L30 28.5"
        stroke="#0284C7"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function GraduationCapEmptyIcon() {
  return (
    <svg width="52" height="52" viewBox="0 0 52 52" fill="none" aria-hidden="true">
      <path
        d="M26 11L6 20L26 29L46 20L26 11Z"
        stroke="#0EA5E9"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M15 24.5V34.5C15 37.5 19.9 40 26 40C32.1 40 37 37.5 37 34.5V24.5"
        stroke="#0EA5E9"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M43 21.5V33" stroke="#0EA5E9" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
