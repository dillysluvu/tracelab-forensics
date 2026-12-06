import { useId } from 'react';

export function BrandLogo({ size = 38 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  const hexId = `tl-hex-${uid}`;
  const innerId = `tl-inner-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0, filter: 'drop-shadow(0 4px 10px rgba(37, 99, 235, 0.25))' }}
    >
      <defs>
        <linearGradient id={hexId} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#0EA5E9" />
        </linearGradient>
        <linearGradient id={innerId} x1="16" y1="14" x2="48" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#082F49" />
        </linearGradient>
      </defs>
      <path
        d="M28.5 5.2a7 7 0 0 1 7 0l17.4 10.05a7 7 0 0 1 3.5 6.06v20.1a7 7 0 0 1-3.5 6.06L35.5 57.52a7 7 0 0 1-7 0L11.1 47.47a7 7 0 0 1-3.5-6.06v-20.1a7 7 0 0 1 3.5-6.06L28.5 5.2Z"
        fill={`url(#${hexId})`}
      />
      <path
        d="M29.4 10.4a5.2 5.2 0 0 1 5.2 0l13.3 7.68a5.2 5.2 0 0 1 2.6 4.5v15.36a5.2 5.2 0 0 1-2.6 4.5l-13.3 7.68a5.2 5.2 0 0 1-5.2 0l-13.3-7.68a5.2 5.2 0 0 1-2.6-4.5V22.58a5.2 5.2 0 0 1 2.6-4.5l13.3-7.68Z"
        fill={`url(#${innerId})`}
      />
      <circle
        cx="32"
        cy="31"
        r="11.5"
        stroke="#38BDF8"
        strokeOpacity="0.42"
        strokeWidth="1.8"
        strokeDasharray="14 6"
      />
      <path
        d="M21 35l6.5-7.5 6 4.8L42.5 22"
        stroke="#E0F2FE"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="21" cy="35" r="2.6" fill="#38BDF8" />
      <circle cx="27.5" cy="27.5" r="2.3" fill="#E0F2FE" />
      <circle cx="33.5" cy="32.3" r="2.3" fill="#E0F2FE" />
      <circle cx="42.5" cy="22" r="3.4" fill="#F59E0B" />
    </svg>
  );
}

export function ForensicRadarDecor() {
  return (
    <svg
      className="hero-decor-svg"
      viewBox="0 0 320 220"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="240" cy="110" r="92" stroke="currentColor" strokeOpacity="0.08" strokeWidth="1" />
      <circle cx="240" cy="110" r="64" stroke="currentColor" strokeOpacity="0.11" strokeWidth="1" strokeDasharray="6 6" />
      <circle cx="240" cy="110" r="36" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1" />
      <path d="M135 110h200M240 12v196" stroke="currentColor" strokeOpacity="0.07" strokeWidth="1" />
      <path
        d="M170 142l32-36 28 22 44-50"
        stroke="currentColor"
        strokeOpacity="0.16"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="274" cy="78" r="4" fill="#F59E0B" fillOpacity="0.55" />
    </svg>
  );
}
