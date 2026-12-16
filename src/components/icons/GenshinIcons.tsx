import React from 'react';

export const PrimogemIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="primoOuter" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#9AF1FF" />
        <stop offset="50%" stopColor="#4CC2F1" />
        <stop offset="100%" stopColor="#7C8BFF" />
      </linearGradient>
      <linearGradient id="primoInner" x1="8" y1="8" x2="24" y2="24" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="55%" stopColor="#CCF7FF" />
        <stop offset="100%" stopColor="#F5C3F9" />
      </linearGradient>
    </defs>
    <path
      d="M16 1.5L20.5 11.5L30.5 16L20.5 20.5L16 30.5L11.5 20.5L1.5 16L11.5 11.5L16 1.5Z"
      fill="url(#primoOuter)"
      stroke="#E6FBFF"
      strokeWidth="1.2"
    />
    <path
      d="M16 6.2L19 13L25.8 16L19 19L16 25.8L13 19L6.2 16L13 13L16 6.2Z"
      fill="url(#primoInner)"
    />
    <circle cx="16" cy="16" r="2.2" fill="#FFFFFF" />
  </svg>
);

export const StarglitterIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="starOuter" x1="4" y1="3" x2="28" y2="29" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFF2B8" />
        <stop offset="50%" stopColor="#FFB13F" />
        <stop offset="100%" stopColor="#D67BFF" />
      </linearGradient>
    </defs>
    <circle cx="16" cy="16" r="12" fill="url(#starOuter)" fillOpacity="0.22" stroke="#F5D38E" strokeWidth="1.3" />
    <path
      d="M16 4L18.8 13.2L28 16L18.8 18.8L16 28L13.2 18.8L4 16L13.2 13.2L16 4Z"
      fill="url(#starOuter)"
      stroke="#FFF6D6"
      strokeWidth="1"
    />
    <path
      d="M9.5 9.5L14 14M22.5 9.5L18 14M9.5 22.5L14 18M22.5 22.5L18 18"
      stroke="#FFF9E6"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
  </svg>
);

export const FourPointStar: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12 1L14.8 9.2L23 12L14.8 14.8L12 23L9.2 14.8L1 12L9.2 9.2L12 1Z" />
  </svg>
);

export const GuildCrestIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <rect
      x="16"
      y="3"
      width="18.4"
      height="18.4"
      rx="2.5"
      transform="rotate(45 16 3)"
      fill="#3B4255"
      stroke="#D3BC8E"
      strokeWidth="2"
    />
    <path
      d="M16 7.5L18.3 13.7L24.5 16L18.3 18.3L16 24.5L13.7 18.3L7.5 16L13.7 13.7L16 7.5Z"
      fill="#F3D89B"
    />
  </svg>
);

export const RarityStars: React.FC<{ rarity: 3 | 4 | 5; size?: 'sm' | 'md' | 'lg' }> = ({
  rarity,
  size = 'sm',
}) => {
  const color =
    rarity === 5 ? 'text-[#FFB13F]' : rarity === 4 ? 'text-[#C686FF]' : 'text-[#6CA0FF]';
  const textSize = size === 'lg' ? 'text-lg' : size === 'md' ? 'text-sm' : 'text-xs';
  return (
    <span className={`inline-flex items-center gap-0.5 tracking-tight ${color} ${textSize}`}>
      {Array.from({ length: rarity }).map((_, i) => (
        <span key={i}>★</span>
      ))}
    </span>
  );
};
