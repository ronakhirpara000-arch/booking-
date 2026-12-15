import { useState } from 'react';
import type { ArtworkTheme } from '../types/media';

interface PosterArtworkProps {
  src?: string;
  alt: string;
  title: string;
  subtitle?: string;
  theme?: ArtworkTheme;
  aspect?: 'poster' | 'backdrop' | 'episode';
  className?: string;
  imgClassName?: string;
  priority?: boolean;
}

export function PosterArtwork({
  src,
  alt,
  title,
  subtitle,
  theme,
  aspect = 'poster',
  className = '',
  imgClassName = '',
  priority = false,
}: PosterArtworkProps) {
  const [failed, setFailed] = useState(false);

  const accent = theme?.accent || '#D8B447';
  const secondary = theme?.secondary || '#087CF0';
  const surface = theme?.surface || '#141414';
  const motif = theme?.motif || 'noir';
  const hasValidSrc = Boolean(src && src.trim().length > 0 && !failed);

  if (hasValidSrc) {
    return (
      <div className={`relative overflow-hidden bg-[#101010] ${className}`}>
        <img
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover ${imgClassName}`}
        />
      </div>
    );
  }

  // Bespoke art-directed theatrical film poster / backdrop graphic when no photo file is assigned
  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden ${className}`}
      style={{
        background: `radial-gradient(circle at 75% 22%, ${accent}38 0%, transparent 52%), radial-gradient(circle at 18% 82%, ${secondary}32 0%, transparent 56%), linear-gradient(160deg, ${surface} 0%, #090909 55%, #050505 100%)`,
      }}
      role="img"
      aria-label={alt}
    >
      {/* Subtle geometric cinema motif */}
      <svg
        viewBox="0 0 300 400"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
        aria-hidden="true"
      >
        {motif === 'orbital' && (
          <>
            <circle cx="215" cy="120" r="92" fill="none" stroke={accent} strokeWidth="0.9" />
            <circle cx="215" cy="120" r="138" fill="none" stroke={secondary} strokeWidth="0.6" strokeDasharray="4 6" />
            <line x1="0" y1="260" x2="300" y2="190" stroke={accent} strokeWidth="0.6" />
          </>
        )}
        {motif === 'crimson' && (
          <>
            <polygon points="150,45 270,220 150,355 30,220" fill="none" stroke={accent} strokeWidth="0.9" />
            <line x1="150" y1="0" x2="150" y2="400" stroke={secondary} strokeWidth="0.5" />
          </>
        )}
        {motif === 'amber' && (
          <>
            <path d="M20 300 Q 150 90 280 280" fill="none" stroke={accent} strokeWidth="1" />
            <path d="M20 330 Q 150 130 280 310" fill="none" stroke={secondary} strokeWidth="0.7" />
            <circle cx="150" cy="150" r="46" fill="none" stroke={accent} strokeWidth="0.8" />
          </>
        )}
        {(motif === 'abyssal' || motif === 'desert' || motif === 'noir' || motif === 'alpine' || motif === 'crown') && (
          <>
            <rect x="24" y="24" width="252" height="352" fill="none" stroke={accent} strokeOpacity="0.4" strokeWidth="0.75" />
            <line x1="24" y1="280" x2="276" y2="280" stroke={accent} strokeOpacity="0.35" strokeWidth="0.75" />
            <circle cx="150" cy="160" r="68" fill="none" stroke={accent} strokeOpacity="0.45" strokeWidth="0.9" />
          </>
        )}
      </svg>

      {/* Top theatrical framing */}
      <div className="relative z-10 flex items-center justify-between px-4 pt-4">
        <span className="font-mono text-[10px] tracking-[0.22em] text-[#D8B447]/80 uppercase">
          Movie Love Edition
        </span>
      </div>

      {/* Bottom theatrical title treatment */}
      <div className="relative z-10 mt-auto bg-gradient-to-t from-black/95 via-black/75 to-transparent px-4 pb-5 pt-10">
        <p
          className={`font-cinema font-semibold leading-[1.05] tracking-tight text-white ${
            aspect === 'backdrop' ? 'text-2xl md:text-4xl' : 'text-xl md:text-2xl'
          }`}
        >
          {title}
        </p>
        {(subtitle || theme?.tagline) && (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#AFAFAF]">
            {subtitle || theme?.tagline}
          </p>
        )}
      </div>
    </div>
  );
}
