import { getPhaseInfo, type MaxPoints, type TableTheme, type TeamId } from '../types';

export interface ShareCardPayload {
  theme: TableTheme;
  winner: TeamId;
  names: Record<TeamId, string>;
  scores: Record<TeamId, number>;
  chicos: Record<TeamId, number>;
  maxPoints: MaxPoints;
}

export type ShareResultStatus = 'shared' | 'downloaded' | 'cancelled';

interface ThemePalette {
  feltCenter: string;
  feltMid: string;
  feltEdge: string;
  buenasBg: string;
  buenasText: string;
  buenasBorder: string;
  accentGlow: string;
}

const PALETTES: Record<TableTheme, ThemePalette> = {
  verde: {
    feltCenter: '#185b3a',
    feltMid: '#0e3b25',
    feltEdge: '#061c11',
    buenasBg: 'rgba(68, 212, 134, 0.22)',
    buenasText: '#86f4b4',
    buenasBorder: 'rgba(114, 240, 168, 0.5)',
    accentGlow: 'rgba(114, 240, 168, 0.14)',
  },
  azul: {
    feltCenter: '#1b4b7a',
    feltMid: '#102e4d',
    feltEdge: '#071525',
    buenasBg: 'rgba(92, 208, 255, 0.22)',
    buenasText: '#9ee5ff',
    buenasBorder: 'rgba(132, 218, 255, 0.5)',
    accentGlow: 'rgba(132, 218, 255, 0.14)',
  },
  madera: {
    feltCenter: '#5c361d',
    feltMid: '#3a2110',
    feltEdge: '#1c0f06',
    buenasBg: 'rgba(245, 198, 96, 0.24)',
    buenasText: '#ffe094',
    buenasBorder: 'rgba(245, 205, 114, 0.52)',
    accentGlow: 'rgba(245, 205, 114, 0.14)',
  },
};

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawMatchStick(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  length: number,
  angleRad: number,
  headAtStart: boolean,
  thickness: number,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);

  const halfLen = length / 2;
  const headX = headAtStart ? -halfLen + 1 : halfLen - 1;

  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  drawRoundedRect(ctx, -halfLen + 1.5, -thickness / 2 + 2.2, length, thickness, thickness / 2);
  ctx.fill();

  // Wooden shaft
  const stickGrad = ctx.createLinearGradient(0, -thickness / 2, 0, thickness / 2);
  stickGrad.addColorStop(0, '#fbe9c4');
  stickGrad.addColorStop(0.55, '#dfb978');
  stickGrad.addColorStop(1, '#ae7e3e');
  ctx.fillStyle = stickGrad;
  drawRoundedRect(ctx, -halfLen, -thickness / 2, length, thickness, thickness / 2);
  ctx.fill();

  // Crimson phosphorus head
  const headRx = thickness * 0.96;
  const headRy = thickness * 0.74;
  const headGrad = ctx.createRadialGradient(
    headX - headRx * 0.25,
    -headRy * 0.25,
    1,
    headX,
    0,
    headRx * 1.15,
  );
  headGrad.addColorStop(0, '#ff7361');
  headGrad.addColorStop(0.5, '#d93224');
  headGrad.addColorStop(1, '#84130d');
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.ellipse(headX, 0, headRx, headRy, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawMatchSquare(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  count: number,
) {
  const safe = Math.max(0, Math.min(5, count));
  const half = size * 0.35;
  const stickLen = size * 0.56;
  const diagLen = size * 0.62;
  const thick = Math.max(4, size * 0.088);

  // Subtle dashed guide
  ctx.save();
  ctx.strokeStyle = 'rgba(248, 236, 211, 0.11)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([4, 4]);
  drawRoundedRect(ctx, cx - half, cy - half, half * 2, half * 2, 6);
  ctx.stroke();
  ctx.restore();

  if (safe >= 1) drawMatchStick(ctx, cx, cy - half, stickLen, -0.02, true, thick);
  if (safe >= 2) drawMatchStick(ctx, cx + half, cy, stickLen, Math.PI / 2 + 0.02, true, thick);
  if (safe >= 3) drawMatchStick(ctx, cx, cy + half, stickLen, Math.PI - 0.015, true, thick);
  if (safe >= 4) drawMatchStick(ctx, cx - half, cy, stickLen, (Math.PI * 3) / 2 + 0.02, true, thick);
  if (safe >= 5) drawMatchStick(ctx, cx, cy, diagLen, -Math.PI / 4, false, thick);
}

function drawTeamMatchGrid(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  topY: number,
  score: number,
  maxPoints: MaxPoints,
) {
  const sqSize = 74;
  const colGap = 92;
  const rowGap = 86;

  if (maxPoints === 15) {
    for (let i = 0; i < 3; i++) {
      const pts = Math.max(0, Math.min(5, score - i * 5));
      const x = centerX + (i - 1) * colGap;
      drawMatchSquare(ctx, x, topY + 46, sqSize + 8, pts);
    }
    return;
  }

  // Row 1: 15 Malas (3 squares)
  for (let i = 0; i < 3; i++) {
    const pts = Math.max(0, Math.min(5, score - i * 5));
    const x = centerX + (i - 1) * colGap;
    drawMatchSquare(ctx, x, topY, sqSize, pts);
  }

  // Thin horizontal divider between Malas and Buenas
  ctx.strokeStyle = 'rgba(226, 184, 102, 0.34)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(centerX - 132, topY + rowGap / 2);
  ctx.lineTo(centerX + 132, topY + rowGap / 2);
  ctx.stroke();

  // Row 2: 15 Buenas (3 squares)
  for (let i = 0; i < 3; i++) {
    const pts = Math.max(0, Math.min(5, score - 15 - i * 5));
    const x = centerX + (i - 1) * colGap;
    drawMatchSquare(ctx, x, topY + rowGap, sqSize, pts);
  }
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 2 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}…`;
}

export function renderShareCardCanvas(payload: ShareCardPayload): HTMLCanvasElement {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D no disponible');

  const pal = PALETTES[payload.theme];

  // 1. Outer dark walnut wood frame
  const woodGrad = ctx.createLinearGradient(0, 0, W, H);
  woodGrad.addColorStop(0, '#4a2b16');
  woodGrad.addColorStop(0.5, '#29170b');
  woodGrad.addColorStop(1, '#160c05');
  ctx.fillStyle = woodGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle horizontal wood grain streaks on border
  ctx.fillStyle = 'rgba(255, 240, 210, 0.02)';
  for (let y = 0; y < H; y += 14) {
    ctx.fillRect(0, y, W, 3);
  }

  // 2. Inner felt table pad
  const pad = 42;
  const innerW = W - pad * 2;
  const innerH = H - pad * 2;

  ctx.save();
  drawRoundedRect(ctx, pad, pad, innerW, innerH, 48);
  ctx.clip();

  const feltGrad = ctx.createRadialGradient(W / 2, H * 0.42, 60, W / 2, H * 0.48, H * 0.68);
  feltGrad.addColorStop(0, pal.feltCenter);
  feltGrad.addColorStop(0.58, pal.feltMid);
  feltGrad.addColorStop(1, pal.feltEdge);
  ctx.fillStyle = feltGrad;
  ctx.fillRect(pad, pad, innerW, innerH);

  // Subtle felt texture dots
  ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
  for (let y = pad + 8; y < pad + innerH; y += 16) {
    for (let x = pad + 8; x < pad + innerW; x += 16) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Top dark wood header ribbon inside card
  const headerGrad = ctx.createLinearGradient(0, pad, 0, pad + 148);
  headerGrad.addColorStop(0, '#3a2212');
  headerGrad.addColorStop(1, '#1c1008');
  ctx.fillStyle = headerGrad;
  ctx.fillRect(pad, pad, innerW, 148);

  ctx.strokeStyle = 'rgba(226, 184, 102, 0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pad, pad + 148);
  ctx.lineTo(pad + innerW, pad + 148);
  ctx.stroke();

  ctx.restore();

  // Outer brass pinstripe around felt pad
  drawRoundedRect(ctx, pad, pad, innerW, innerH, 48);
  ctx.strokeStyle = 'rgba(226, 184, 102, 0.58)';
  ctx.lineWidth = 4;
  ctx.stroke();

  // 3. Header branding: mini matchstick icon + TRUCO CONTADOR + Mode pill
  drawMatchSquare(ctx, pad + 86, pad + 74, 72, 5);

  ctx.fillStyle = '#f2cb79';
  ctx.font = '700 40px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('TRUCO CONTADOR', pad + 142, pad + 76);

  // Mode badge on right of header
  const modeText = payload.maxPoints === 30 ? 'A 30 · 15M / 15B' : 'PARTIDA A 15';
  ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
  const modeW = ctx.measureText(modeText).width + 44;
  const modeX = pad + innerW - modeW - 44;
  const modeY = pad + 50;

  drawRoundedRect(ctx, modeX, modeY, modeW, 48, 24);
  ctx.fillStyle = 'rgba(12, 7, 3, 0.65)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(242, 203, 121, 0.52)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#f8ecd3';
  ctx.textAlign = 'center';
  ctx.fillText(modeText, modeX + modeW / 2, modeY + 25);

  // 4. Winner medallion & headline
  const medallionY = 300;
  const glowGrad = ctx.createRadialGradient(W / 2, medallionY, 12, W / 2, medallionY, 130);
  glowGrad.addColorStop(0, 'rgba(242, 203, 121, 0.34)');
  glowGrad.addColorStop(1, 'rgba(242, 203, 121, 0)');
  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.arc(W / 2, medallionY, 130, 0, Math.PI * 2);
  ctx.fill();

  const coinGrad = ctx.createLinearGradient(W / 2, medallionY - 46, W / 2, medallionY + 46);
  coinGrad.addColorStop(0, '#fae098');
  coinGrad.addColorStop(1, '#c3882f');
  ctx.fillStyle = coinGrad;
  ctx.beginPath();
  ctx.arc(W / 2, medallionY, 46, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#201005';
  ctx.font = '700 48px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★', W / 2, medallionY + 2);

  ctx.fillStyle = '#f2cb79';
  ctx.font = '800 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('¡PARTIDO GANADO!', W / 2, 384);

  ctx.fillStyle = '#fff3d6';
  ctx.font = '700 74px Georgia, "Times New Roman", serif';
  const winnerLabel = fitText(ctx, payload.names[payload.winner].toUpperCase(), innerW - 120);
  ctx.fillText(winnerLabel, W / 2, 462);

  // 5. Scoreboard card (Nosotros vs Ellos + matchsticks)
  const cardX = pad + 52;
  const cardY = 532;
  const cardW = innerW - 104;
  const cardH = 540;

  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 32);
  ctx.fillStyle = 'rgba(10, 6, 3, 0.44)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(226, 184, 102, 0.42)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Center vertical divider inside scoreboard card
  ctx.strokeStyle = 'rgba(226, 184, 102, 0.34)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2, cardY + 32);
  ctx.lineTo(W / 2, cardY + cardH - 32);
  ctx.stroke();

  const teams: { id: TeamId; cx: number }[] = [
    { id: 'nosotros', cx: cardX + cardW * 0.25 },
    { id: 'ellos', cx: cardX + cardW * 0.75 },
  ];

  for (const t of teams) {
    const isWin = t.id === payload.winner;
    const score = payload.scores[t.id];
    const phase = getPhaseInfo(score, payload.maxPoints);

    // Subtle highlight aura behind winner column
    if (isWin) {
      const colAura = ctx.createRadialGradient(t.cx, cardY + 180, 20, t.cx, cardY + 240, 220);
      colAura.addColorStop(0, pal.accentGlow);
      colAura.addColorStop(1, 'transparent');
      ctx.fillStyle = colAura;
      ctx.fillRect(
        t.id === 'nosotros' ? cardX + 2 : W / 2 + 2,
        cardY + 2,
        cardW / 2 - 4,
        cardH - 4,
      );
    }

    // Team name
    ctx.fillStyle = isWin ? '#f2cb79' : '#f8ecd3';
    ctx.font = '800 32px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    const nameText = fitText(ctx, payload.names[t.id].toUpperCase(), cardW / 2 - 56);
    ctx.fillText(nameText, t.cx, cardY + 64);

    // Big score number
    ctx.fillStyle = isWin ? '#ffe291' : '#f8ecd3';
    ctx.font = '700 116px Georgia, "Times New Roman", serif';
    ctx.fillText(String(score), t.cx, cardY + 168);

    // Phase pill (e.g. 15 buenas / 9 malas)
    const pillText = phase.label.toUpperCase();
    ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
    const pillW = ctx.measureText(pillText).width + 38;
    drawRoundedRect(ctx, t.cx - pillW / 2, cardY + 236, pillW, 40, 20);
    ctx.fillStyle = phase.phase === 'buenas' ? pal.buenasBg : 'rgba(248, 224, 179, 0.14)';
    ctx.fill();
    ctx.strokeStyle = phase.phase === 'buenas' ? pal.buenasBorder : 'rgba(243, 219, 176, 0.32)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = phase.phase === 'buenas' ? pal.buenasText : '#f3dbb0';
    ctx.fillText(pillText, t.cx, cardY + 257);

    // Mini visual matchstick grid (Malas + Buenas)
    drawTeamMatchGrid(ctx, t.cx, cardY + 354, score, payload.maxPoints);
  }

  // 6. Chicos (accumulated session wins) banner
  const chicosY = 1116;
  const chicosText = `CHICOS:   ${payload.names.nosotros}  ${payload.chicos.nosotros}   •   ${payload.names.ellos}  ${payload.chicos.ellos}`;
  ctx.font = '700 28px "Segoe UI", system-ui, sans-serif';
  const chicosW = Math.min(innerW - 104, ctx.measureText(chicosText).width + 80);

  drawRoundedRect(ctx, (W - chicosW) / 2, chicosY, chicosW, 66, 33);
  ctx.fillStyle = 'rgba(24, 14, 7, 0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(226, 184, 102, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#f2cb79';
  ctx.textAlign = 'center';
  ctx.fillText(fitText(ctx, chicosText, chicosW - 44), W / 2, chicosY + 34);

  // 7. Footer date/time
  const formattedDate = new Intl.DateTimeFormat('es-AR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date());

  ctx.fillStyle = 'rgba(248, 236, 211, 0.56)';
  ctx.font = '600 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`Truco Argentino  •  ${formattedDate}`, W / 2, H - pad - 54);

  return canvas;
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('No se pudo generar la imagen PNG'));
    }, 'image/png');
  });
}

function slugifyFilePart(text: string): string {
  return (
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'truco'
  );
}

export async function shareMatchCard(payload: ShareCardPayload): Promise<ShareResultStatus> {
  const canvas = renderShareCardCanvas(payload);
  const blob = await canvasToPngBlob(canvas);

  const winnerName = payload.names[payload.winner];
  const loser: TeamId = payload.winner === 'nosotros' ? 'ellos' : 'nosotros';
  const fileName = `truco-${slugifyFilePart(winnerName)}-${payload.scores.nosotros}-${payload.scores.ellos}.png`;
  const file = new File([blob], fileName, { type: 'image/png' });

  const shareText = `¡Ganó ${winnerName} al Truco (${payload.scores[payload.winner]} a ${payload.scores[loser]}, a ${payload.maxPoints})!`;

  const nav = navigator as Navigator & {
    canShare?: (data?: ShareData) => boolean;
  };

  if (typeof nav.share === 'function' && typeof nav.canShare === 'function') {
    const shareData: ShareData = {
      title: 'Resultado de Truco',
      text: shareText,
      files: [file],
    };
    if (nav.canShare(shareData)) {
      try {
        await nav.share(shareData);
        return 'shared';
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return 'cancelled';
        }
        // Fallback to direct download if Web Share rejects
      }
    }
  }

  // Desktop / fallback direct PNG download
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}
