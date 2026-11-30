import type { ArtistRankingItem, TrackRankingItem } from '../../types/domain';
import {
  formatDurationCompact,
  formatHourLabel,
  formatHoursMinutesLong,
  formatNumber,
  getDisplayArtistName,
  getDisplayTrackTitle,
} from '../../utils/format';

export interface WrappedCardPayload {
  periodLabel: string;
  dateRangeLabel: string;
  totalMs: number;
  qualifiedPlays: number;
  uniqueTracks: number;
  uniqueArtists: number;
  peakHour: number;
  longestStreak: number;
  discoveryPercent: number;
  topTracks: TrackRankingItem[];
  topArtists: ArtistRankingItem[];
  showWatermark: boolean;
}

async function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawTruncatedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
) {
  let out = text;
  while (out.length > 1 && ctx.measureText(out).width > maxWidth) {
    out = `${out.slice(0, -2)}…`;
  }
  ctx.fillText(out, x, y);
}

export async function renderWrappedCardCanvas(
  canvas: HTMLCanvasElement,
  payload: WrappedCardPayload,
  aspect: 'story' | 'feed' = 'story',
): Promise<void> {
  const topTrack = payload.topTracks[0] ?? null;
  const topArtist = payload.topArtists[0] ?? null;
  const [img] = await Promise.all([
    topTrack ? loadImageSafe(topTrack.track.artworkUrl) : Promise.resolve(null),
    document.fonts.ready,
  ]);
  const W = 1080;
  const H = aspect === 'story' ? 1920 : 1350;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const [palA, palB] = topTrack?.track.palette ?? ['#FF0033', '#121212'];

  // Obsidian base + restrained atmospheric top glow
  ctx.fillStyle = '#030303';
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W * 0.5, H * 0.22, 60, W * 0.5, H * 0.22, 760);
  glow.addColorStop(0, `${palA}55`);
  glow.addColorStop(0.55, `${palB}26`);
  glow.addColorStop(1, 'rgba(3, 3, 3, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Header Eyebrow
  const padX = 76;
  ctx.fillStyle = '#FF0033';
  ctx.beginPath();
  ctx.arc(padX + 12, 86, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 24px "Space Grotesk", sans-serif';
  ctx.fillText('YT MUSIC WRAPPED', padX + 38, 94);

  ctx.fillStyle = '#AAAAAA';
  ctx.font = '500 22px "Roboto", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${payload.periodLabel.toUpperCase()} • ${payload.dateRangeLabel}`, W - padX, 94);
  ctx.textAlign = 'left';

  // Centerpiece Artwork
  const artSize = aspect === 'story' ? 400 : 280;
  const artX = (W - artSize) / 2;
  const artY = aspect === 'story' ? 168 : 142;

  ctx.save();
  roundRect(ctx, artX, artY, artSize, artSize, 16);
  ctx.clip();
  if (img) {
    ctx.drawImage(img, artX, artY, artSize, artSize);
  } else {
    ctx.fillStyle = palA;
    ctx.fillRect(artX, artY, artSize, artSize);
  }
  ctx.restore();

  // #1 Track & #1 Artist Hero Callout
  const heroY = artY + artSize + 64;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#AAAAAA';
  ctx.font = '600 20px "Roboto", sans-serif';
  ctx.fillText('#1 ON REPEAT', W / 2, heroY);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 46px "Space Grotesk", sans-serif';
  drawTruncatedText(
    ctx,
    topTrack ? getDisplayTrackTitle(topTrack.track) : 'No Track Yet',
    W / 2,
    heroY + 52,
    W - 140,
  );

  ctx.fillStyle = '#CCCCCC';
  ctx.font = '500 28px "Roboto", sans-serif';
  drawTruncatedText(
    ctx,
    topArtist
      ? `${getDisplayArtistName(topArtist.artist)} • ${topTrack?.qualifiedPlays ?? 0} plays`
      : '',
    W / 2,
    heroY + 94,
    W - 160,
  );
  ctx.textAlign = 'left';

  // Split Ranked Columns (Top 5 Tracks / Top 5 Artists)
  const colsY = heroY + (aspect === 'story' ? 168 : 138);
  const colW = (W - padX * 2 - 48) / 2;
  const drawColumn = (
    title: string,
    items: Array<{ name: string; sub: string }>,
    x0: number,
  ) => {
    ctx.fillStyle = '#212121';
    roundRect(ctx, x0, colsY, colW, aspect === 'story' ? 430 : 320, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#AAAAAA';
    ctx.font = '700 18px "Roboto", sans-serif';
    ctx.fillText(title, x0 + 28, colsY + 46);

    const rowGap = aspect === 'story' ? 70 : 52;
    items.slice(0, 5).forEach((item, i) => {
      const ry = colsY + 98 + i * rowGap;
      ctx.fillStyle = i === 0 ? '#FF0033' : '#717171';
      ctx.font = '700 24px "Space Grotesk", sans-serif';
      ctx.fillText(String(i + 1), x0 + 28, ry);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '600 22px "Roboto", sans-serif';
      drawTruncatedText(ctx, item.name, x0 + 66, ry, colW - 94);

      if (aspect === 'story') {
        ctx.fillStyle = '#999999';
        ctx.font = '400 18px "Roboto", sans-serif';
        drawTruncatedText(ctx, item.sub, x0 + 66, ry + 24, colW - 94);
      }
    });
  };

  drawColumn(
    'TOP TRACKS',
    payload.topTracks.slice(0, 5).map((t) => ({
      name: getDisplayTrackTitle(t.track),
      sub: `${t.qualifiedPlays} plays • ${formatDurationCompact(t.totalListenedMs)}`,
    })),
    padX,
  );
  drawColumn(
    'TOP ARTISTS',
    payload.topArtists.slice(0, 5).map((a) => ({
      name: getDisplayArtistName(a.artist),
      sub: `${formatDurationCompact(a.totalListenedMs)} • ${a.sharePercent.toFixed(0)}% share`,
    })),
    padX + colW + 48,
  );

  // Bottom Stats Strip
  const statsY = H - (aspect === 'story' ? 300 : 196);
  ctx.fillStyle = '#121212';
  roundRect(ctx, padX, statsY, W - padX * 2, 146, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.stroke();

  const metrics = [
    { label: 'LISTENING TIME', val: formatHoursMinutesLong(payload.totalMs) },
    { label: 'PLAYS', val: formatNumber(payload.qualifiedPlays) },
    { label: 'PEAK HOUR', val: formatHourLabel(payload.peakHour) },
    { label: 'STREAK', val: `${payload.longestStreak} ${payload.longestStreak === 1 ? 'day' : 'days'}` },
  ];
  const cellW = (W - padX * 2) / 4;
  metrics.forEach((m, idx) => {
    const mx = padX + idx * cellW + 26;
    ctx.fillStyle = '#888888';
    ctx.font = '600 15px "Roboto", sans-serif';
    ctx.fillText(m.label, mx, statsY + 52);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 30px "Space Grotesk", sans-serif';
    drawTruncatedText(ctx, m.val, mx, statsY + 98, cellW - 36);
  });

  if (payload.showWatermark) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#717171';
    ctx.font = '500 18px "JetBrains Mono", monospace';
    ctx.fillText('LOCAL-FIRST ANALYTICS • YT MUSIC WRAPPED', W / 2, H - 54);
    ctx.textAlign = 'left';
  }
}

export async function renderReceiptCardCanvas(
  canvas: HTMLCanvasElement,
  payload: WrappedCardPayload,
  receiptStyle: 'paper' | 'dark' = 'paper',
): Promise<void> {
  await document.fonts.ready;
  const W = 1080;
  const H = 1920;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const isPaper = receiptStyle === 'paper';
  ctx.fillStyle = isPaper ? '#0C0C0E' : '#030303';
  ctx.fillRect(0, 0, W, H);

  // Outer receipt slip
  const marginX = 96;
  const marginY = 88;
  const cardW = W - marginX * 2;
  const cardH = H - marginY * 2;

  ctx.fillStyle = isPaper ? '#F4F1EA' : '#141416';
  roundRect(ctx, marginX, marginY, cardW, cardH, 6);
  ctx.fill();
  if (!isPaper) {
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  const inkPrimary = isPaper ? '#141414' : '#FFFFFF';
  const inkMuted = isPaper ? '#5B5952' : '#9E9EA8';
  const dividerColor = isPaper ? 'rgba(20,20,20,0.22)' : 'rgba(255,255,255,0.16)';

  const pad = marginX + 64;
  const rightX = marginX + cardW - 64;
  let y = marginY + 96;

  ctx.textAlign = 'center';
  ctx.fillStyle = inkPrimary;
  ctx.font = '700 44px "JetBrains Mono", monospace';
  ctx.fillText('YT MUSIC RECEIPT', W / 2, y);
  y += 42;
  ctx.fillStyle = inkMuted;
  ctx.font = '400 22px "JetBrains Mono", monospace';
  ctx.fillText(`${payload.periodLabel.toUpperCase()} • ${payload.dateRangeLabel}`, W / 2, y);
  ctx.textAlign = 'left';

  const drawDashes = (yy: number) => {
    ctx.strokeStyle = dividerColor;
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pad, yy);
    ctx.lineTo(rightX, yy);
    ctx.stroke();
    ctx.setLineDash([]);
  };

  y += 40;
  drawDashes(y);
  y += 42;

  ctx.fillStyle = inkMuted;
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText('QTY', pad, y);
  ctx.fillText('TRACK — ARTIST', pad + 88, y);
  ctx.textAlign = 'right';
  ctx.fillText('AMT', rightX, y);
  ctx.textAlign = 'left';

  y += 24;
  drawDashes(y);
  y += 48;

  const items = payload.topTracks.slice(0, 10);
  items.forEach((item, idx) => {
    const qty = `${String(item.qualifiedPlays).padStart(2, '0')}x`;
    const title = `${idx + 1}. ${getDisplayTrackTitle(item.track)}`;
    const artist = item.artists.map(getDisplayArtistName).join(', ');
    const amt = formatDurationCompact(item.totalListenedMs);

    ctx.fillStyle = inkPrimary;
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText(qty, pad, y);
    drawTruncatedText(ctx, title, pad + 88, y, rightX - pad - 210);

    ctx.textAlign = 'right';
    ctx.fillText(amt, rightX, y);
    ctx.textAlign = 'left';

    ctx.fillStyle = inkMuted;
    ctx.font = '400 18px "JetBrains Mono", monospace';
    drawTruncatedText(ctx, artist, pad + 88, y + 26, rightX - pad - 210);
    y += 78;
  });

  y += 14;
  drawDashes(y);
  y += 46;

  const summaryRows: Array<[string, string]> = [
    ['QUALIFIED PLAYS', formatNumber(payload.qualifiedPlays)],
    ['UNIQUE TRACKS / ARTISTS', `${payload.uniqueTracks} / ${payload.uniqueArtists}`],
    ['DISCOVERY RATIO', `${payload.discoveryPercent.toFixed(0)}% NEW`],
  ];
  for (const [k, v] of summaryRows) {
    ctx.fillStyle = inkMuted;
    ctx.font = '400 22px "JetBrains Mono", monospace';
    ctx.fillText(k, pad, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = inkPrimary;
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText(v, rightX, y);
    ctx.textAlign = 'left';
    y += 38;
  }

  y += 12;
  drawDashes(y);
  y += 58;

  ctx.fillStyle = inkPrimary;
  ctx.font = '700 32px "JetBrains Mono", monospace';
  ctx.fillText('TOTAL TIME', pad, y);
  ctx.textAlign = 'right';
  ctx.fillText(formatHoursMinutesLong(payload.totalMs).toUpperCase(), rightX, y);
  ctx.textAlign = 'left';

  // Procedural deterministic barcode
  const barY = marginY + cardH - 200;
  const barW = rightX - pad;
  let bx = pad;
  let seed = Math.max(17, payload.qualifiedPlays * 31);
  ctx.fillStyle = inkPrimary;
  while (bx < rightX - 6) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const w = 2 + (seed % 7);
    const gap = 2 + ((seed >> 4) % 5);
    if (bx + w < pad + barW) {
      ctx.fillRect(bx, barY, w, 72);
    }
    bx += w + gap;
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = inkMuted;
  ctx.font = '400 18px "JetBrains Mono", monospace';
  ctx.fillText('THANK YOU FOR LISTENING • 100% LOCAL', W / 2, barY + 114);
  ctx.textAlign = 'left';
}
