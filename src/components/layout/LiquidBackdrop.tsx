import React, { useId } from 'react';
import { useData } from '../../data/dataProvider';

/**
 * Renders luminous sweeping silk waves and radial light blooms behind translucent glass
 * surfaces so backdrop-filter blur and specular bevels produce true Liquid Glass depth
 * (cleanly hidden when `--aura-opacity` is 0 in non-glass themes).
 */
export const LiquidBackdrop: React.FC<{ variant?: 'dashboard' | 'popup' }> = ({
  variant = 'dashboard',
}) => {
  const { resolvedTheme } = useData();
  const uid = useId().replace(/:/g, '');
  const isLight = resolvedTheme === 'glass-light';
  const isGlass = resolvedTheme === 'glass-dark' || resolvedTheme === 'glass-light';

  if (!isGlass) return null;

  const isPopup = variant === 'popup';

  return (
    <div
      aria-hidden="true"
      style={{
        position: isPopup ? 'absolute' : 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
    >
      {/* Ambient Light Blooms */}
      <div
        style={{
          position: 'absolute',
          width: isPopup ? 280 : 680,
          height: isPopup ? 280 : 680,
          top: isPopup ? -90 : -180,
          left: isPopup ? -60 : '8%',
          borderRadius: '50%',
          filter: isPopup ? 'blur(54px)' : 'blur(90px)',
          background: isLight
            ? 'radial-gradient(circle, rgba(251, 146, 60, 0.52) 0%, rgba(244, 63, 94, 0.28) 52%, transparent 74%)'
            : 'radial-gradient(circle, rgba(255, 42, 85, 0.42) 0%, rgba(168, 85, 247, 0.24) 55%, transparent 76%)',
          animation: 'liquidRibbonDrift 18s ease-in-out infinite',
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: isPopup ? 240 : 640,
          height: isPopup ? 240 : 640,
          bottom: isPopup ? -70 : -170,
          right: isPopup ? -50 : '4%',
          borderRadius: '50%',
          filter: isPopup ? 'blur(58px)' : 'blur(96px)',
          background: isLight
            ? 'radial-gradient(circle, rgba(56, 189, 248, 0.44) 0%, rgba(167, 139, 250, 0.28) 54%, transparent 76%)'
            : 'radial-gradient(circle, rgba(14, 165, 233, 0.34) 0%, rgba(124, 58, 237, 0.24) 55%, transparent 76%)',
          animation: 'liquidRibbonDrift 24s ease-in-out infinite reverse',
        }}
      />

      {/* Crisp Sweeping Fluid Silk Curves (visible refracting silhouettes behind glass panels) */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          opacity: isLight ? 0.92 : 0.85,
        }}
      >
        <defs>
          <linearGradient id={`${uid}-wave-a`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isLight ? '#fed7aa' : '#ff2a55'} stopOpacity={isLight ? '0.88' : '0.42'} />
            <stop offset="48%" stopColor={isLight ? '#fb7185' : '#9333ea'} stopOpacity={isLight ? '0.68' : '0.32'} />
            <stop offset="100%" stopColor={isLight ? '#f97316' : '#0ea5e9'} stopOpacity={isLight ? '0.52' : '0.28'} />
          </linearGradient>

          <linearGradient id={`${uid}-wave-b`} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={isLight ? '#7dd3fc' : '#38bdf8'} stopOpacity={isLight ? '0.58' : '0.34'} />
            <stop offset="52%" stopColor={isLight ? '#f472b6' : '#c084fc'} stopOpacity={isLight ? '0.45' : '0.24'} />
            <stop offset="100%" stopColor={isLight ? '#fde68a' : '#ff2a55'} stopOpacity={isLight ? '0.38' : '0.18'} />
          </linearGradient>

          <linearGradient id={`${uid}-rim`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={isLight ? '0.8' : '0.28'} />
            <stop offset="50%" stopColor={isLight ? '#fff7ed' : '#e0f2fe'} stopOpacity={isLight ? '0.55' : '0.2'} />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Primary diagonal liquid silk ribbon (recreates liquidGL curve contrast) */}
        <path
          d="M -120 760 C 260 520, 560 720, 960 360 C 1200 140, 1360 110, 1560 40 L 1560 980 L -120 980 Z"
          fill={`url(#${uid}-wave-a)`}
        />
        <path
          d="M -80 540 C 310 300, 620 560, 1020 180 C 1240 -20, 1410 40, 1560 -60 L 1560 340 C 1220 520, 860 360, 440 680 C 220 840, 20 880, -80 920 Z"
          fill={`url(#${uid}-wave-b)`}
        />

        {/* Crisp luminous caustic fold line behind glass edge */}
        <path
          d="M -120 760 C 260 520, 560 720, 960 360 C 1200 140, 1360 110, 1560 40"
          fill="none"
          stroke={`url(#${uid}-rim)`}
          strokeWidth={isPopup ? 3.5 : 2}
          opacity={isLight ? 0.85 : isPopup ? 0.65 : 0.34}
        />
        <path
          d="M 140 -40 C 420 260, 840 120, 1180 560 C 1320 740, 1440 820, 1540 860"
          fill="none"
          stroke={`url(#${uid}-rim)`}
          strokeWidth={isPopup ? 2.5 : 1.5}
          opacity={isLight ? 0.65 : isPopup ? 0.5 : 0.24}
        />
      </svg>
    </div>
  );
};
