import { GRID_SIZE } from '../data/missions';
import { DisasterType, TerrainType } from '../types/game';

const TERRAIN_CHAR: Record<TerrainType, string> = {
  mountain: 'M',
  foothill: 'F',
  highland: 'H',
  lowland: 'L',
  river: 'R',
  sea: 'S',
};

const CHAR_TO_TERRAIN: Record<string, TerrainType> = {
  M: 'mountain',
  F: 'foothill',
  H: 'highland',
  L: 'lowland',
  R: 'river',
  S: 'sea',
};

const DISASTER_CHAR: Record<DisasterType, string> = {
  landslide: '1',
  flood: '2',
  storm_surge: '3',
};

const CHAR_TO_DISASTER: Record<string, DisasterType> = {
  '1': 'landslide',
  '2': 'flood',
  '3': 'storm_surge',
};

/**
 * Encodes an 8x8 terrain grid + disaster type into a compact shareable code like:
 * DRC1-1-M3F2H3...
 */
export function encodeMapCode(
  terrainGrid: TerrainType[][],
  disaster: DisasterType
): string {
  let flat = '';
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      flat += TERRAIN_CHAR[terrainGrid[r][c]];
    }
  }

  // Run-length encoding for compact codes
  let rle = '';
  let i = 0;
  while (i < flat.length) {
    const ch = flat[i];
    let count = 1;
    while (i + count < flat.length && flat[i + count] === ch) {
      count++;
    }
    rle += count > 1 ? `${ch}${count}` : ch;
    i += count;
  }

  return `DRC1-${DISASTER_CHAR[disaster]}-${rle}`;
}

export interface DecodedMapResult {
  ok: true;
  terrainGrid: TerrainType[][];
  disaster: DisasterType;
}

export interface DecodedMapError {
  ok: false;
  error: string;
}

export function decodeMapCode(rawCode: string): DecodedMapResult | DecodedMapError {
  const cleaned = rawCode.trim().toUpperCase();
  if (!cleaned) {
    return { ok: false, error: 'กรุณากรอกรหัสแผนที่ก่อนโหลด' };
  }

  const parts = cleaned.split('-');
  if (parts.length !== 3 || parts[0] !== 'DRC1') {
    return {
      ok: false,
      error: 'รูปแบบรหัสไม่ถูกต้อง รหัสต้องขึ้นต้นด้วย DRC1-...',
    };
  }

  const disaster = CHAR_TO_DISASTER[parts[1]];
  if (!disaster) {
    return { ok: false, error: 'รหัสภัยพิบัติไม่ถูกต้อง' };
  }

  const rle = parts[2];
  let expanded = '';
  let idx = 0;
  while (idx < rle.length) {
    const ch = rle[idx];
    if (!CHAR_TO_TERRAIN[ch]) {
      return { ok: false, error: 'พบสัญลักษณ์ภูมิประเทศที่ไม่รู้จักในรหัส' };
    }
    idx++;
    let numStr = '';
    while (idx < rle.length && /[0-9]/.test(rle[idx])) {
      numStr += rle[idx];
      idx++;
    }
    const count = numStr ? parseInt(numStr, 10) : 1;
    if (count <= 0 || expanded.length + count > GRID_SIZE * GRID_SIZE) {
      return { ok: false, error: 'ข้อมูลขนาดแผนที่ไม่ตรงกับตาราง 8x8' };
    }
    expanded += ch.repeat(count);
  }

  if (expanded.length !== GRID_SIZE * GRID_SIZE) {
    return {
      ok: false,
      error: `ข้อมูลแผนที่ไม่ครบ 64 ช่อง (พบ ${expanded.length} ช่อง)`,
    };
  }

  const terrainGrid: TerrainType[][] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    const row: TerrainType[] = [];
    for (let c = 0; c < GRID_SIZE; c++) {
      row.push(CHAR_TO_TERRAIN[expanded[r * GRID_SIZE + c]]);
    }
    terrainGrid.push(row);
  }

  return { ok: true, terrainGrid, disaster };
}
