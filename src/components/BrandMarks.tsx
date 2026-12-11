import { useState } from 'react';
import { FEST_CONFIG } from '../config/festConfig';

interface BrandMarkProps {
  className?: string;
  compact?: boolean;
}

/**
 * Extreme top-left institutional mark for DG Vaishnav College.
 * Renders the official college-logo.jpg framed cleanly for dark carbon surfaces.
 */
export function CollegeLogo({ className = '', compact = false }: BrandMarkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const logoPath = FEST_CONFIG.assets.collegeLogoPath;

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {logoPath && !imgFailed ? (
        <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-white p-0.5 border border-white/25 overflow-hidden shrink-0">
          <img
            src={logoPath}
            alt="DG Vaishnav College official emblem"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-contain"
          />
        </span>
      ) : (
        <svg
          width="34"
          height="34"
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <path
            d="M18 2L32 7.5V19.2C32 26.8 25.9 31.8 18 34C10.1 31.8 4 26.8 4 19.2V7.5L18 2Z"
            fill="#0B132B"
            stroke="#E2E8F0"
            strokeWidth="1.5"
          />
          <text
            x="18"
            y="21.5"
            textAnchor="middle"
            fill="#F8FAFC"
            fontFamily="'Barlow Condensed', sans-serif"
            fontWeight="800"
            fontSize="11.5"
            letterSpacing="0.8"
          >
            DGV
          </text>
        </svg>
      )}
      {!compact && (
        <span className="font-display text-base sm:text-lg font-bold tracking-[0.08em] text-white whitespace-nowrap">
          DG VAISHNAV
        </span>
      )}
    </span>
  );
}

/**
 * Extreme top-right organizer mark for Luca Fama.
 * Renders the official lucafama-logo.png inside a crisp white square plate so its
 * black linework and colour quadrant remain razor-sharp on carbon black.
 */
export function LucaFamaLogo({ className = '', compact = false }: BrandMarkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const logoPath = FEST_CONFIG.assets.lucaFamaLogoPath;

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {!compact && (
        <span className="font-display text-base sm:text-lg font-bold tracking-[0.12em] text-white whitespace-nowrap">
          LUCA FAMA
        </span>
      )}
      {logoPath && !imgFailed ? (
        <span className="inline-flex items-center justify-center w-10 h-10 bg-white/95 p-1 border border-white/25 overflow-hidden shrink-0">
          <img
            src={logoPath}
            alt="Luca Fama official logo"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-contain"
          />
        </span>
      ) : (
        <svg
          width="34"
          height="34"
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect
            x="2"
            y="2"
            width="32"
            height="32"
            fill="#07080B"
            stroke="#E10600"
            strokeWidth="1.5"
          />
          <path d="M9 10H13V22H20V25H9V10Z" fill="#F8FAFC" />
          <path d="M20 10H28V13H23V16H27V19H23V25H20V10Z" fill="#E10600" />
        </svg>
      )}
    </span>
  );
}
