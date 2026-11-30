import { escapeSvgText } from './format';

export type CoverMotif = 'vinyl' | 'bauhaus' | 'waves' | 'horizon' | 'prism' | 'portrait';

function hashStr(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Generates crisp, deterministic, offline-safe SVG data URI artwork so local dev,
 * extension popups, and Canvas 2D PNG exports never suffer broken remote URLs or CORS tainting.
 */
export function createArtworkDataUri(params: {
  seed: string;
  label: string;
  sublabel?: string;
  palette: [string, string];
  motif?: CoverMotif;
  isPortrait?: boolean;
}): string {
  const { seed, label, sublabel = '', palette, isPortrait = false } = params;
  const h = hashStr(seed);
  const motifs: CoverMotif[] = ['vinyl', 'bauhaus', 'waves', 'horizon', 'prism'];
  const motif = params.motif ?? (isPortrait ? 'portrait' : motifs[h % motifs.length]);
  const [c1, c2] = palette;
  const gradId = `g_${h.toString(16)}`;
  const initial = escapeSvgText((label.trim()[0] || 'M').toUpperCase());
  const safeLabel = escapeSvgText(label.slice(0, 18));
  const safeSub = escapeSvgText(sublabel.slice(0, 22));

  let shapeSvg = '';
  if (motif === 'portrait') {
    shapeSvg = `
      <circle cx="150" cy="112" r="44" fill="rgba(255,255,255,0.16)" />
      <path d="M72 268 C78 206, 222 206, 228 268 Z" fill="rgba(255,255,255,0.16)" />
      <circle cx="150" cy="150" r="118" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="2" />
      <text x="150" y="130" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="700" font-size="58" fill="rgba(255,255,255,0.88)">${initial}</text>
    `;
  } else if (motif === 'vinyl') {
    shapeSvg = `
      <circle cx="150" cy="144" r="96" fill="rgba(0,0,0,0.42)" stroke="rgba(255,255,255,0.18)" stroke-width="2" />
      <circle cx="150" cy="144" r="68" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1.5" />
      <circle cx="150" cy="144" r="34" fill="${c2}" />
      <circle cx="150" cy="144" r="9" fill="#030303" />
    `;
  } else if (motif === 'bauhaus') {
    shapeSvg = `
      <rect x="34" y="34" width="112" height="112" rx="14" fill="rgba(255,255,255,0.15)" />
      <circle cx="204" cy="186" r="64" fill="rgba(0,0,0,0.34)" />
      <polygon points="40,256 146,162 192,256" fill="rgba(255,255,255,0.22)" />
    `;
  } else if (motif === 'waves') {
    shapeSvg = `
      <path d="M0 175 Q 75 118 150 175 T 300 175 L 300 300 L 0 300 Z" fill="rgba(0,0,0,0.34)" />
      <path d="M0 215 Q 75 162 150 215 T 300 215 L 300 300 L 0 300 Z" fill="rgba(255,255,255,0.14)" />
      <circle cx="222" cy="82" r="34" fill="rgba(255,255,255,0.22)" />
    `;
  } else if (motif === 'horizon') {
    shapeSvg = `
      <circle cx="150" cy="136" r="66" fill="rgba(255,255,255,0.2)" />
      <rect x="0" y="160" width="300" height="140" fill="rgba(0,0,0,0.38)" />
      <line x1="28" y1="184" x2="272" y2="184" stroke="rgba(255,255,255,0.24)" stroke-width="2" />
      <line x1="56" y1="204" x2="244" y2="204" stroke="rgba(255,255,255,0.14)" stroke-width="2" />
    `;
  } else {
    shapeSvg = `
      <polygon points="150,36 254,234 46,234" fill="rgba(255,255,255,0.16)" stroke="rgba(255,255,255,0.25)" stroke-width="2" />
      <line x1="150" y1="36" x2="270" y2="178" stroke="rgba(255,255,255,0.22)" stroke-width="3" />
    `;
  }

  const captionSvg = isPortrait
    ? ''
    : `
      <rect x="0" y="232" width="300" height="68" fill="rgba(0,0,0,0.42)" />
      <text x="18" y="260" font-family="system-ui, sans-serif" font-weight="700" font-size="17" fill="rgba(255,255,255,0.95)">${safeLabel}</text>
      <text x="18" y="282" font-family="system-ui, sans-serif" font-weight="500" font-size="12" fill="rgba(255,255,255,0.72)">${safeSub}</text>
    `;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="300" height="300">
    <defs>
      <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${c1}" />
        <stop offset="100%" stop-color="${c2}" />
      </linearGradient>
    </defs>
    <rect width="300" height="300" fill="url(#${gradId})" />
    ${shapeSvg}
    ${captionSvg}
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
