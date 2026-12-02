import { GRID_SIZE, TERRAIN_INFO } from '../data/missions';
import {
  BuildingOutcome,
  DisasterType,
  GridCell,
  SimulationResult,
  SimulationStepCell,
  TimeOfDay,
} from '../types/game';

const DIRS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

const DIRS_8 = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];

function keyOf(r: number, c: number): string {
  return `${r},${c}`;
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE;
}

function chebyshevDist(r1: number, c1: number, r2: number, c2: number): number {
  return Math.max(Math.abs(r1 - r2), Math.abs(c1 - c2));
}

export function runDisasterSimulation(
  grid: GridCell[][],
  disaster: DisasterType,
  timeOfDay: TimeOfDay,
  minHouses = 1,
  minShelters = 1
): SimulationResult {
  const hazardMap: Record<string, SimulationStepCell> = {};
  let mitigationSavedCount = 0;

  // Count placed tools and community buildings
  const houses: GridCell[] = [];
  const shelters: GridCell[] = [];
  const warningTowers: GridCell[] = [];
  const solarLights: GridCell[] = [];
  const checkDams: GridCell[] = [];
  const reforestations: GridCell[] = [];
  const levees: GridCell[] = [];

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const cell = grid[r][c];
      if (cell.building === 'house') houses.push(cell);
      if (cell.building === 'shelter') shelters.push(cell);
      if (cell.building === 'warning_tower') warningTowers.push(cell);
      if (cell.building === 'solar_light') solarLights.push(cell);
      if (cell.building === 'check_dam') checkDams.push(cell);
      if (cell.building === 'reforestation') reforestations.push(cell);
      if (cell.building === 'levee') levees.push(cell);
    }
  }

  // Simulate disaster wave propagation based on real physical geography
  if (disaster === 'landslide') {
    // Origin: mountain (+50m) & steep foothill (+30m)
    // Flows downhill to lower elevation (foothill -> lowland/river).
    // Reforestation/Vetiver Grass stabilizes foothills and halts landslides.
    // Check Dam slows runoff energy along channels/foothills.
    interface QueueNode {
      r: number;
      c: number;
      energy: number;
      step: number;
    }
    const queue: QueueNode[] = [];
    const bestEnergy: Record<string, number> = {};

    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = grid[r][c];
        if (cell.terrain === 'mountain') {
          const k = keyOf(r, c);
          bestEnergy[k] = 1.0;
          hazardMap[k] = { row: r, col: c, intensity: 1.0, step: 0 };
          queue.push({ r, c, energy: 1.0, step: 0 });
        }
      }
    }

    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (cur.step >= 5 || cur.energy <= 0.15) continue;

      const curElev = TERRAIN_INFO[grid[cur.r][cur.c].terrain].elevationMeters;

      for (const [dr, dc] of DIRS_8) {
        const nr = cur.r + dr;
        const nc = cur.c + dc;
        if (!inBounds(nr, nc)) continue;

        const target = grid[nr][nc];
        const targetElev = TERRAIN_INFO[target.terrain].elevationMeters;

        // Water/landslide flows downhill or onto same-level foothill/lowland
        const isDiagonal = dr !== 0 && dc !== 0;
        if (targetElev > curElev) continue; // Cannot flow uphill
        if (target.terrain === 'highland' && curElev < 50) continue; // Highlands stay clear unless directly under mountain peak
        if (target.terrain === 'sea') continue;

        let nextEnergy = cur.energy - (isDiagonal ? 0.28 : 0.18);
        if (target.terrain === 'foothill') {
          nextEnergy += 0.08; // Steep slopes accelerate runoff
        }

        // Check mitigation impact on target cell
        let blockedBy: GridCell['building'] | undefined;
        if (target.building === 'reforestation') {
          nextEnergy -= 0.65;
          blockedBy = 'reforestation';
          mitigationSavedCount++;
        } else if (target.building === 'check_dam') {
          nextEnergy -= 0.55;
          blockedBy = 'check_dam';
          mitigationSavedCount++;
        } else if (target.building === 'levee') {
          nextEnergy -= 0.25;
          blockedBy = 'levee';
        }

        const clamped = Math.max(0, Math.min(1, nextEnergy));
        const k = keyOf(nr, nc);

        if (blockedBy && clamped < 0.35) {
          if (!hazardMap[k]) {
            hazardMap[k] = {
              row: nr,
              col: nc,
              intensity: 0.15,
              step: cur.step + 1,
              blockedBy,
            };
          }
          continue;
        }

        if (clamped >= 0.32 && (bestEnergy[k] === undefined || clamped > bestEnergy[k])) {
          bestEnergy[k] = clamped;
          hazardMap[k] = {
            row: nr,
            col: nc,
            intensity: clamped,
            step: cur.step + 1,
            blockedBy,
          };
          queue.push({ r: nr, c: nc, energy: clamped, step: cur.step + 1 });
        }
      }
    }
  } else if (disaster === 'flood') {
    // Origin: river (+1m). Overflows into adjacent lowland (+5m) up to 3 rings.
    // Upstream check dams reduce overall flood reach!
    // Levees block overflow across their tile.
    // Highland (+15m) and above stay safe from river flood!
    const upstreamDams = checkDams.filter(
      (d) =>
        grid[d.row][d.col].terrain === 'foothill' ||
        grid[d.row][d.col].terrain === 'river' ||
        grid[d.row][d.col].terrain === 'mountain'
    ).length;

    const maxFloodSteps = upstreamDams >= 2 ? 2 : 3;
    const baseIntensity = upstreamDams >= 1 ? 0.85 : 1.0;

    interface QueueNode {
      r: number;
      c: number;
      energy: number;
      step: number;
    }
    const queue: QueueNode[] = [];
    const bestEnergy: Record<string, number> = {};

    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (grid[r][c].terrain === 'river') {
          const k = keyOf(r, c);
          bestEnergy[k] = baseIntensity;
          hazardMap[k] = { row: r, col: c, intensity: baseIntensity, step: 0 };
          queue.push({ r, c, energy: baseIntensity, step: 0 });
        }
      }
    }

    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (cur.step >= maxFloodSteps || cur.energy <= 0.2) continue;

      for (const [dr, dc] of DIRS) {
        const nr = cur.r + dr;
        const nc = cur.c + dc;
        if (!inBounds(nr, nc)) continue;

        const target = grid[nr][nc];
        const elev = TERRAIN_INFO[target.terrain].elevationMeters;
        // River flood does NOT submerge highland (+15m), foothill (+30m), or mountain (+50m)
        if (elev >= 15) continue;

        let nextEnergy = cur.energy - 0.24;
        if (target.terrain === 'river') {
          nextEnergy = cur.energy;
        }

        let blockedBy: GridCell['building'] | undefined;
        if (target.building === 'levee') {
          nextEnergy = 0.08; // Levee blocks the river overflow!
          blockedBy = 'levee';
          mitigationSavedCount++;
        } else if (target.building === 'check_dam') {
          nextEnergy -= 0.35;
          blockedBy = 'check_dam';
          mitigationSavedCount++;
        } else if (target.building === 'reforestation') {
          nextEnergy -= 0.15;
        }

        const k = keyOf(nr, nc);
        if (blockedBy === 'levee') {
          if (!hazardMap[k]) {
            hazardMap[k] = {
              row: nr,
              col: nc,
              intensity: 0.12,
              step: cur.step + 1,
              blockedBy: 'levee',
            };
          }
          continue;
        }

        if (nextEnergy >= 0.3 && (bestEnergy[k] === undefined || nextEnergy > bestEnergy[k])) {
          bestEnergy[k] = nextEnergy;
          hazardMap[k] = {
            row: nr,
            col: nc,
            intensity: nextEnergy,
            step: cur.step + 1,
            blockedBy,
          };
          queue.push({ r: nr, c: nc, energy: nextEnergy, step: cur.step + 1 });
        }
      }
    }
  } else if (disaster === 'storm_surge') {
    // Origin: sea (0m). Surges inland onto lowland (+5m) and river (+1m) up to 3-4 steps.
    // Seawall (levee) blocks wave front. Coastal mangrove/reforestation reduces wave energy heavily.
    // Highland (+15m+) is elevated above coastal surge.
    interface QueueNode {
      r: number;
      c: number;
      energy: number;
      step: number;
    }
    const queue: QueueNode[] = [];
    const bestEnergy: Record<string, number> = {};

    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (grid[r][c].terrain === 'sea') {
          const k = keyOf(r, c);
          bestEnergy[k] = 1.0;
          hazardMap[k] = { row: r, col: c, intensity: 1.0, step: 0 };
          queue.push({ r, c, energy: 1.0, step: 0 });
        }
      }
    }

    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (cur.step >= 4 || cur.energy <= 0.2) continue;

      for (const [dr, dc] of DIRS) {
        const nr = cur.r + dr;
        const nc = cur.c + dc;
        if (!inBounds(nr, nc)) continue;

        const target = grid[nr][nc];
        const elev = TERRAIN_INFO[target.terrain].elevationMeters;
        if (elev >= 15) continue; // Elevated terrain above storm surge

        let nextEnergy = cur.energy - 0.22;
        if (target.terrain === 'sea') {
          nextEnergy = cur.energy;
        }

        let blockedBy: GridCell['building'] | undefined;
        if (target.building === 'levee') {
          nextEnergy = 0.08;
          blockedBy = 'levee';
          mitigationSavedCount++;
        } else if (target.building === 'reforestation') {
          nextEnergy -= 0.55; // Coastal mangrove / windbreak forest absorbs wave energy
          blockedBy = 'reforestation';
          mitigationSavedCount++;
        }

        const k = keyOf(nr, nc);
        if (blockedBy === 'levee') {
          if (!hazardMap[k]) {
            hazardMap[k] = {
              row: nr,
              col: nc,
              intensity: 0.12,
              step: cur.step + 1,
              blockedBy: 'levee',
            };
          }
          continue;
        }

        if (nextEnergy >= 0.28 && (bestEnergy[k] === undefined || nextEnergy > bestEnergy[k])) {
          bestEnergy[k] = nextEnergy;
          hazardMap[k] = {
            row: nr,
            col: nc,
            intensity: nextEnergy,
            step: cur.step + 1,
            blockedBy,
          };
          queue.push({ r: nr, c: nc, energy: nextEnergy, step: cur.step + 1 });
        }
      }
    }
  }

  // Evaluate every community building (houses & shelters)
  const communityCells = [...houses, ...shelters];
  const outcomes: BuildingOutcome[] = [];
  let nightRiskBuildings = 0;

  for (const cell of communityCells) {
    const k = keyOf(cell.row, cell.col);
    const haz = hazardMap[k];
    const directHazard = Boolean(haz && haz.intensity >= 0.3 && !haz.blockedBy);
    const terrain = cell.terrain;

    const hasWarningCoverage = warningTowers.some(
      (t) => chebyshevDist(cell.row, cell.col, t.row, t.col) <= 2
    );
    const hasLightCoverage = solarLights.some(
      (l) => chebyshevDist(cell.row, cell.col, l.row, l.col) <= 2
    );

    const reasons: string[] = [];
    let safe = true;

    if (terrain === 'river' || terrain === 'sea') {
      safe = false;
      reasons.push(`ตั้งอยู่ในพื้นที่${TERRAIN_INFO[terrain].name}โดยตรง`);
    } else if (directHazard) {
      safe = false;
      if (disaster === 'landslide') {
        reasons.push('อยู่ในเส้นทางน้ำป่าไหลหลากและดินถล่มจากภูเขา');
      } else if (disaster === 'flood') {
        reasons.push('ถูกน้ำล้นตลิ่งเข้าท่วมเนื่องจากอยู่บนที่ราบลุ่มและไม่มีคันกั้นน้ำ');
      } else {
        reasons.push('ได้รับผลกระทบจากคลื่นซัดฝั่งและน้ำทะเลหนุน');
      }
    } else {
      if (terrain === 'highland') {
        reasons.push('ตั้งอยู่บนเนินสูง/ที่ดอน (+15 ม.) พ้นระดับภัยพิบัติ');
      } else {
        reasons.push('แนวป้องกันที่วางไว้ช่วยชะลอหรือสกัดกั้นภัยพิบัติได้สำเร็จ');
      }
    }

    // Nighttime evaluation rule:
    // At night, lack of warning tower OR solar lighting creates severe evacuation hazard!
    if (timeOfDay === 'night') {
      if (!hasWarningCoverage && !hasLightCoverage) {
        safe = false;
        nightRiskBuildings++;
        reasons.push('เวลากลางคืนขาดทั้งหอเตือนภัยและไฟส่องสว่าง ทำให้มองเห็นยากและอพยพไม่ทัน');
      } else if (!hasLightCoverage) {
        nightRiskBuildings++;
        reasons.push('เวลากลางคืนไม่มีไฟโซลาร์เซลล์ส่องสว่างเส้นทางอพยพ');
      } else if (!hasWarningCoverage) {
        nightRiskBuildings++;
        reasons.push('เวลากลางคืนไม่มีสัญญาณจากหอเตือนภัยปลุกชาวบ้านที่กำลังนอนหลับ');
      }
    }

    outcomes.push({
      row: cell.row,
      col: cell.col,
      building: cell.building as 'house' | 'shelter',
      safe,
      reasons,
      hasWarningCoverage,
      hasLightCoverage,
      directHazard,
    });
  }

  // Requirements check
  const missingRequirements: string[] = [];
  if (houses.length < minHouses) {
    missingRequirements.push(`ควรวางบ้านเรือนอย่างน้อย ${minHouses} หลัง (ปัจจุบัน ${houses.length} หลัง)`);
  }
  if (shelters.length < minShelters) {
    missingRequirements.push(`ควรวางศูนย์อพยพ/โรงเรียนอย่างน้อย ${minShelters} แห่ง`);
  }

  // Score calculation (max 100)
  let score = 0;
  if (communityCells.length > 0) {
    const safeCount = outcomes.filter((o) => o.safe).length;
    const baseSurvivalScore = Math.round((safeCount / communityCells.length) * 65);

    // Bonus for strategic shelter placement on safe highland/foothill away from hazard
    const safeShelters = outcomes.filter((o) => o.building === 'shelter' && o.safe).length;
    const shelterBonus = shelters.length > 0 && safeShelters === shelters.length ? 15 : safeShelters > 0 ? 8 : 0;

    // Bonus for warning tower & appropriate mitigation tools
    const warningCoverageRatio =
      outcomes.filter((o) => o.hasWarningCoverage).length / communityCells.length;
    const warningBonus = Math.round(warningCoverageRatio * 10);

    // Mitigation effectiveness bonus
    const hasAppropriateMitigation =
      (disaster === 'landslide' && (checkDams.length > 0 || reforestations.length > 0)) ||
      (disaster === 'flood' && (levees.length > 0 || checkDams.length > 0)) ||
      (disaster === 'storm_surge' && (levees.length > 0 || reforestations.length > 0));
    const mitigationBonus =
      mitigationSavedCount > 0 ? 10 : hasAppropriateMitigation ? 6 : 0;

    score = baseSurvivalScore + shelterBonus + warningBonus + mitigationBonus;

    // Nighttime penalty if missing warning or lighting
    if (timeOfDay === 'night' && nightRiskBuildings > 0) {
      const penalty = Math.min(28, nightRiskBuildings * 8);
      score = Math.max(0, score - penalty);
    }

    // Missing requirement cap
    if (missingRequirements.length > 0) {
      score = Math.min(score, 60);
    }

    score = Math.max(0, Math.min(100, score));
  }

  // Night warning flag
  const nightWarningTriggered =
    timeOfDay === 'night' &&
    communityCells.length > 0 &&
    outcomes.some((o) => !o.hasWarningCoverage || !o.hasLightCoverage);

  // Build dynamic cause-and-effect geographical summary points
  const summaryPoints: SimulationResult['summaryPoints'] = [];

  if (communityCells.length === 0) {
    summaryPoints.push({
      type: 'warning',
      title: 'ยังไม่มีสิ่งปลูกสร้างในชุมชน',
      detail: 'กรุณาวางบ้านเรือนและศูนย์อพยพ/โรงเรียนบนแผนที่ แล้วกดจำลองภัยพิบัติอีกครั้ง',
    });
  } else {
    const safeCount = outcomes.filter((o) => o.safe).length;
    const damagedCount = outcomes.length - safeCount;

    if (damagedCount === 0 && missingRequirements.length === 0) {
      summaryPoints.push({
        type: 'positive',
        title: 'วางผังชุมชนรับมือภัยพิบัติได้ดีเยี่ยม',
        detail: `สิ่งปลูกสร้างทั้งหมด ${safeCount} แห่งปลอดภัย สอดคล้องกับระดับความสูงของภูมิประเทศและใช้เครื่องมือป้องกันได้ตรงจุด`,
      });
    } else if (damagedCount > 0) {
      const directHits = outcomes.filter((o) => o.directHazard).length;
      if (directHits > 0) {
        summaryPoints.push({
          type: 'danger',
          title: `พบจุดเสี่ยงภัยโดยตรง ${directHits} แห่ง`,
          detail:
            disaster === 'landslide'
              ? 'น้ำป่าและดินโคลนไหลจากที่สูง (+50 ม.) ลงสู่เชิงเขา (+30 ม.) ตามแรงโน้มถ่วง ควรปลูกป่า/หญ้าแฝกและสร้างฝายชะลอน้ำเพื่อลดความแรง หรือย้ายบ้านไปบนเนินสูง (+15 ม.)'
              : disaster === 'flood'
              ? 'ที่ราบลุ่ม (+5 ม.) ริมแม่น้ำมีระดับต่ำกว่าตลิ่งเมื่อน้ำหลาก ควรสร้างคันกั้นน้ำริมตลิ่งหรือย้ายชุมชนขึ้นเนินสูง (+15 ม.)'
              : 'พื้นที่ชายฝั่งระดับต่ำ (+5 ม.) รับแรงปะทะจากคลื่นซัดฝั่งโดยตรง ควรสร้างเขื่อนกันคลื่นหรือแนวป่าชายเลน และตั้งศูนย์อพยพบนที่ดอน',
        });
      }
    }

    if (mitigationSavedCount > 0) {
      summaryPoints.push({
        type: 'positive',
        title: 'เครื่องมือป้องกันทำงานได้ผล',
        detail:
          disaster === 'landslide'
            ? 'แนวปลูกป่า/หญ้าแฝกและฝายชะลอน้ำช่วยยึดหน้าดินและลดความเร็วกระแสน้ำป่าก่อนถึงหมู่บ้าน'
            : disaster === 'flood'
            ? 'คันกั้นน้ำริมแม่น้ำและฝายชะลอน้ำช่วยสกัดกั้นไม่ให้น้ำเอ่อล้นเข้าท่วมพื้นที่ชุมชน'
            : 'เขื่อนกันคลื่นและแนวไม้ชายฝั่งช่วยลดพลังงานคลื่นซัดฝั่งก่อนเข้าสู่ตัวบ้าน',
      });
    }

    if (shelters.length > 0) {
      const shelterOk = outcomes.some((o) => o.building === 'shelter' && o.safe);
      summaryPoints.push(
        shelterOk
          ? {
              type: 'positive',
              title: 'ศูนย์อพยพอยู่ในจุดปลอดภัย',
              detail: 'ศูนย์อพยพ/โรงเรียนตั้งอยู่พ้นแนวน้ำท่วมและดินถล่ม สามารถรองรับชาวบ้านในภาวะฉุกเฉินได้',
            }
          : {
              type: 'danger',
              title: 'ศูนย์อพยพ/โรงเรียนไม่ปลอดภัย',
              detail: 'ศูนย์อพยพไม่ควรอยู่ในจุดเสี่ยงภัย ควรย้ายขึ้นไปตั้งบนเนินสูง/ที่ดอน (+15 ม.) ที่เข้าถึงได้สะดวก',
            }
      );
    }

    if (nightWarningTriggered) {
      summaryPoints.push({
        type: 'warning',
        title: 'คำเตือนภัยพิบัติเวลากลางคืน (ทัศนวิสัยต่ำ)',
        detail:
          'ภัยพิบัติในเวลากลางคืนอันตรายกว่าปกติ เพราะมองเห็นยากและชาวบ้านอาจกำลังนอนหลับ ควรติดตั้งหอเตือนภัยและไฟส่องสว่างเพิ่มเติม',
      });
    } else if (timeOfDay === 'night' && communityCells.length > 0) {
      summaryPoints.push({
        type: 'positive',
        title: 'ระบบแจ้งเตือนและไฟนำทางยามค่ำคืนพร้อมใช้งาน',
        detail:
          'หอเตือนภัยและเสาไฟโซลาร์เซลล์ครอบคลุมพื้นที่ชุมชน ช่วยให้ชาวบ้านตื่นตัวและมองเห็นเส้นทางอพยพชัดเจนในเวลากลางคืน',
      });
    }
  }

  let gradeLabel = 'ควรปรับปรุงผังชุมชน';
  if (score >= 90) gradeLabel = 'ยอดเยี่ยม: ชุมชนพร้อมรับมือภัยพิบัติ';
  else if (score >= 75) gradeLabel = 'ดีมาก: ปลอดภัยส่วนใหญ่';
  else if (score >= 50) gradeLabel = 'ปานกลาง: ยังมีจุดเสี่ยงต้องแก้ไข';

  return {
    disaster,
    timeOfDay,
    score,
    gradeLabel,
    outcomes,
    hazardMap,
    mitigationSavedCount,
    summaryPoints,
    nightWarningTriggered,
    missingRequirements,
  };
}
