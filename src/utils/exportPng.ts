import { DISASTER_INFO, GRID_SIZE, TERRAIN_INFO } from '../data/missions';
import {
  BuildingType,
  DisasterType,
  GridCell,
  SimulationResult,
  TimeOfDay,
} from '../types/game';

interface ExportPngOptions {
  studentName: string;
  studentNumber: string;
  studentClass: string;
  reflectionText: string;
  modeTitle: string;
  disaster: DisasterType;
  timeOfDay: TimeOfDay;
  grid: GridCell[][];
  simulation: SimulationResult | null;
}

const TIME_LABELS: Record<TimeOfDay, string> = {
  morning: 'ช่วงเช้า (Morning)',
  day: 'ช่วงกลางวัน (Day)',
  night: 'ช่วงค่ำ (Night)',
};

const BUILDING_SHORT_LABEL: Record<Exclude<BuildingType, 'none'>, string> = {
  house: 'บ้าน',
  shelter: 'ศูนย์อพยพ',
  check_dam: 'ฝาย',
  reforestation: 'ปลูกป่า',
  levee: 'คันกั้นน้ำ',
  warning_tower: 'หอเตือนภัย',
  solar_light: 'เสาไฟ',
};

function wrapThaiText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }
    const chars = Array.from(para);
    let current = '';
    for (const ch of chars) {
      const test = current + ch;
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current);
        current = ch;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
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

export function downloadCommunityPng(options: ExportPngOptions): void {
  const {
    studentName,
    studentNumber,
    studentClass,
    reflectionText,
    modeTitle,
    disaster,
    timeOfDay,
    grid,
    simulation,
  } = options;

  const width = 1440;
  const height = 960;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background paper
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, width, height);

  // Header strip
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, width, 96);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 26px "Kanit", "Prompt", sans-serif';
  ctx.fillText('ใบงานสรุปผล: นักวางผังชุมชนรับมือภัยพิบัติ (Disaster-Ready Community)', 40, 44);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '400 15px "Prompt", sans-serif';
  ctx.fillText(
    `ตัวชี้วัด ส 5.1 ป.6/2 · ${modeTitle} · ภัยพิบัติทดสอบ: ${DISASTER_INFO[disaster].name} · ${TIME_LABELS[timeOfDay]}`,
    40,
    72
  );

  // Score box in header right
  const score = simulation ? simulation.score : 0;
  ctx.fillStyle = score >= 75 ? '#059669' : score >= 50 ? '#d97706' : '#dc2626';
  roundRect(ctx, width - 250, 20, 210, 56, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 22px "Kanit", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    simulation ? `คะแนน: ${score} / 100` : 'ยังไม่จำลองภัยพิบัติ',
    width - 145,
    55
  );
  ctx.textAlign = 'left';

  // Left Zone: Isometric Map Snapshot Card
  const mapCardX = 40;
  const mapCardY = 122;
  const mapCardW = 760;
  const mapCardH = 560;

  // Sky backdrop matching TimeOfDay
  const skyGrad = ctx.createLinearGradient(mapCardX, mapCardY, mapCardX, mapCardY + mapCardH);
  if (timeOfDay === 'morning') {
    skyGrad.addColorStop(0, '#fed7aa');
    skyGrad.addColorStop(0.55, '#fef3c7');
    skyGrad.addColorStop(1, '#e0f2fe');
  } else if (timeOfDay === 'day') {
    skyGrad.addColorStop(0, '#bae6fd');
    skyGrad.addColorStop(0.6, '#e0f2fe');
    skyGrad.addColorStop(1, '#ecfdf5');
  } else {
    skyGrad.addColorStop(0, '#020617');
    skyGrad.addColorStop(0.6, '#1e1b4b');
    skyGrad.addColorStop(1, '#0f172a');
  }

  roundRect(ctx, mapCardX, mapCardY, mapCardW, mapCardH, 16);
  ctx.fillStyle = skyGrad;
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Draw 8x8 Isometric Grid on Canvas
  const originX = mapCardX + mapCardW / 2;
  const originY = mapCardY + 150;
  const tileW = 72;
  const tileH = 36;

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const cell = grid[r][c];
      const info = TERRAIN_INFO[cell.terrain];
      const cx = originX + (c - r) * (tileW / 2);
      const cy = originY + (c + r) * (tileH / 2);
      const h = info.heightPx * 0.85;
      const topY = cy - h;

      // Top diamond
      ctx.beginPath();
      ctx.moveTo(cx, topY - tileH / 2);
      ctx.lineTo(cx + tileW / 2, topY);
      ctx.lineTo(cx, topY + tileH / 2);
      ctx.lineTo(cx - tileW / 2, topY);
      ctx.closePath();
      ctx.fillStyle = info.topColor;
      ctx.fill();
      if (timeOfDay === 'night') {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Left face
      ctx.beginPath();
      ctx.moveTo(cx - tileW / 2, topY);
      ctx.lineTo(cx, topY + tileH / 2);
      ctx.lineTo(cx, cy + tileH / 2 + 10);
      ctx.lineTo(cx - tileW / 2, cy + 10);
      ctx.closePath();
      ctx.fillStyle = info.leftColor;
      ctx.fill();

      // Right face
      ctx.beginPath();
      ctx.moveTo(cx + tileW / 2, topY);
      ctx.lineTo(cx, topY + tileH / 2);
      ctx.lineTo(cx, cy + tileH / 2 + 10);
      ctx.lineTo(cx + tileW / 2, cy + 10);
      ctx.closePath();
      ctx.fillStyle = info.rightColor;
      ctx.fill();

      // Hazard overlay
      const haz = simulation?.hazardMap[`${r},${c}`];
      if (haz && haz.intensity >= 0.3 && !haz.blockedBy) {
        ctx.beginPath();
        ctx.moveTo(cx, topY - tileH / 2);
        ctx.lineTo(cx + tileW / 2, topY);
        ctx.lineTo(cx, topY + tileH / 2);
        ctx.lineTo(cx - tileW / 2, topY);
        ctx.closePath();
        ctx.fillStyle =
          disaster === 'landslide'
            ? 'rgba(180, 83, 9, 0.55)'
            : 'rgba(2, 132, 199, 0.55)';
        ctx.fill();
      }

      // Draw simple building representation
      if (cell.building !== 'none') {
        const b = cell.building;
        if (b === 'house' || b === 'shelter') {
          const bw = b === 'shelter' ? 22 : 16;
          const bh = b === 'shelter' ? 16 : 12;
          ctx.fillStyle = b === 'shelter' ? '#ffffff' : '#fef3c7';
          ctx.fillRect(cx - bw / 2, topY - bh, bw, bh);
          ctx.beginPath();
          ctx.moveTo(cx - bw / 2 - 3, topY - bh);
          ctx.lineTo(cx, topY - bh - 10);
          ctx.lineTo(cx + bw / 2 + 3, topY - bh);
          ctx.closePath();
          ctx.fillStyle = b === 'shelter' ? '#2563eb' : '#ea580c';
          ctx.fill();

          if (timeOfDay === 'night') {
            ctx.fillStyle = '#fde047';
            ctx.fillRect(cx - 4, topY - bh + 4, 4, 4);
            ctx.fillRect(cx + 2, topY - bh + 4, 4, 4);
          }

          // Outcome badge
          const outcome = simulation?.outcomes.find((o) => o.row === r && o.col === c);
          if (outcome) {
            ctx.fillStyle = outcome.safe ? '#059669' : '#dc2626';
            roundRect(ctx, cx - 22, topY - bh - 26, 44, 14, 7);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.font = '600 9px "Prompt", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(outcome.safe ? 'ปลอดภัย' : 'เสี่ยงภัย', cx, topY - bh - 16);
            ctx.textAlign = 'left';
          }
        } else if (b === 'warning_tower') {
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(cx - 3, topY - 22, 6, 22);
          ctx.beginPath();
          ctx.arc(cx, topY - 24, 5, 0, Math.PI * 2);
          ctx.fillStyle = '#ef4444';
          ctx.fill();
        } else if (b === 'solar_light') {
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(cx - 1.5, topY - 18, 3, 18);
          ctx.beginPath();
          ctx.arc(cx, topY - 19, 4, 0, Math.PI * 2);
          ctx.fillStyle = '#facc15';
          ctx.fill();
        } else if (b === 'check_dam') {
          ctx.fillStyle = '#78716c';
          roundRect(ctx, cx - 12, topY - 6, 24, 8, 2);
          ctx.fill();
        } else if (b === 'levee') {
          ctx.fillStyle = '#94a3b8';
          roundRect(ctx, cx - 15, topY - 8, 30, 10, 2);
          ctx.fill();
        } else if (b === 'reforestation') {
          ctx.fillStyle = '#15803d';
          ctx.beginPath();
          ctx.arc(cx - 6, topY - 6, 6, 0, Math.PI * 2);
          ctx.arc(cx + 5, topY - 8, 7, 0, Math.PI * 2);
          ctx.fill();
        }

        // Tiny label under item if space
        if (b !== 'house' && b !== 'shelter') {
          ctx.fillStyle = timeOfDay === 'night' ? '#f8fafc' : '#0f172a';
          ctx.font = '500 9px "Prompt", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(BUILDING_SHORT_LABEL[b], cx, topY + 12);
          ctx.textAlign = 'left';
        }
      }
    }
  }

  // Right Zone: Student & Analytical Summary Card
  const rightX = 824;
  const rightW = width - rightX - 40;

  // Student info box
  roundRect(ctx, rightX, 122, rightW, 130, 14);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 18px "Kanit", sans-serif';
  ctx.fillText('ข้อมูลนักเรียนผู้จัดทำ', rightX + 20, 154);

  ctx.fillStyle = '#334155';
  ctx.font = '500 16px "Prompt", sans-serif';
  ctx.fillText(
    `ชื่อ-นามสกุล: ${studentName.trim() || 'ไม่ได้ระบุ'}`,
    rightX + 20,
    188
  );
  ctx.fillText(
    `เลขที่: ${studentNumber.trim() || '-'}   ·   ชั้น: ${studentClass.trim() || 'ป.6'}`,
    rightX + 20,
    218
  );

  // Analytical feedback box
  roundRect(ctx, rightX, 270, rightW, 412, 14);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 18px "Kanit", sans-serif';
  ctx.fillText('ผลการวิเคราะห์เชิงภูมิศาสตร์', rightX + 20, 304);

  let cursorY = 334;
  if (simulation) {
    ctx.font = '600 15px "Prompt", sans-serif';
    ctx.fillStyle = simulation.score >= 75 ? '#059669' : '#d97706';
    ctx.fillText(simulation.gradeLabel, rightX + 20, cursorY);
    cursorY += 28;

    for (const pt of simulation.summaryPoints.slice(0, 4)) {
      ctx.fillStyle =
        pt.type === 'positive'
          ? '#059669'
          : pt.type === 'warning'
          ? '#d97706'
          : '#dc2626';
      ctx.font = '600 14px "Prompt", sans-serif';
      ctx.fillText(`• ${pt.title}`, rightX + 20, cursorY);
      cursorY += 20;

      ctx.fillStyle = '#475569';
      ctx.font = '400 13px "Prompt", sans-serif';
      const wrapped = wrapThaiText(ctx, pt.detail, rightW - 44);
      for (const line of wrapped.slice(0, 3)) {
        ctx.fillText(line, rightX + 32, cursorY);
        cursorY += 18;
      }
      cursorY += 8;
    }
  } else {
    ctx.fillStyle = '#64748b';
    ctx.font = '400 14px "Prompt", sans-serif';
    ctx.fillText('ยังไม่ได้กดจำลองภัยพิบัติในแผนที่นี้', rightX + 20, cursorY);
  }

  // Bottom Reflection Box
  const refY = 702;
  const refH = 220;
  roundRect(ctx, 40, refY, width - 80, refH, 14);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 17px "Kanit", sans-serif';
  ctx.fillText(
    'คำถามสะท้อนคิด: "อธิบายความสัมพันธ์ระหว่างภูมิประเทศในแผนที่นี้กับวิธีป้องกันที่นักเรียนเลือกใช้"',
    62,
    refY + 34
  );

  ctx.fillStyle = '#1e293b';
  ctx.font = '400 15px "Prompt", sans-serif';
  const answer =
    reflectionText.trim() || '(นักเรียนยังไม่ได้พิมพ์คำตอบสะท้อนคิด)';
  const refLines = wrapThaiText(ctx, answer, width - 130);
  let ry = refY + 68;
  for (const line of refLines.slice(0, 6)) {
    ctx.fillText(line, 62, ry);
    ry += 24;
  }

  // Trigger download
  const safeName = (studentName.trim() || 'student').replace(/[^a-zA-Z0-9ก-๙_-]/g, '_');
  const link = document.createElement('a');
  link.download = `disaster-ready-community-${safeName}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
