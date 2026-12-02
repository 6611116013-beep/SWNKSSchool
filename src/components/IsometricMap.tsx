import React, { useMemo, useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, ShieldCheck, Sun, Sunrise, Moon } from 'lucide-react';
import { BUILDING_INFO, DISASTER_INFO, GRID_SIZE, TERRAIN_INFO } from '../data/missions';
import {
  BuildingType,
  DisasterType,
  GridCell,
  SimulationResult,
  TimeOfDay,
} from '../types/game';

interface IsometricMapProps {
  grid: GridCell[][];
  timeOfDay: TimeOfDay;
  disaster: DisasterType;
  simulation: SimulationResult | null;
  animationStep: number | null;
  isSimulating: boolean;
  isTerrainEditMode: boolean;
  onTileClick: (row: number, col: number) => void;
  onTileHover?: (cell: GridCell | null) => void;
}

const TILE_W = 84;
const TILE_H = 42;
const ORIGIN_X = 460;
const ORIGIN_Y = 175;
const BASE_DEPTH = 14;

function getIsoPos(row: number, col: number) {
  const x = ORIGIN_X + (col - row) * (TILE_W / 2);
  const y = ORIGIN_Y + (col + row) * (TILE_H / 2);
  return { x, y };
}

function getTimeTheme(time: TimeOfDay) {
  if (time === 'morning') {
    return {
      bgClass: 'bg-gradient-to-b from-orange-200 via-amber-100 to-sky-100',
      label: 'ช่วงเช้า (Morning)',
      sublabel: 'แสงแดดเฉียงอุ่น มองเห็นระดับความสูงชัดเจน',
      terrainFilter: 'sepia(0.08) brightness(1.02)',
      nightOverlayOpacity: 0,
      badgeText: 'text-amber-950 bg-white/85 border-amber-200',
    };
  }
  if (time === 'day') {
    return {
      bgClass: 'bg-gradient-to-b from-sky-300 via-sky-100 to-emerald-50',
      label: 'ช่วงกลางวัน (Day)',
      sublabel: 'ทัศนวิสัยชัดเจน เหมาะกับการสำรวจพื้นที่',
      terrainFilter: 'none',
      nightOverlayOpacity: 0,
      badgeText: 'text-slate-800 bg-white/85 border-sky-200',
    };
  }
  return {
    bgClass: 'bg-gradient-to-b from-slate-950 via-indigo-950 to-slate-900',
    label: 'ช่วงค่ำ (Night)',
    sublabel: 'ทัศนวิสัยต่ำ สังเกตแสงไฟบ้านเรือน เสาไฟ และหอเตือนภัย',
    terrainFilter: 'brightness(0.76) saturate(0.88)',
    nightOverlayOpacity: 0.34,
    badgeText: 'text-slate-100 bg-slate-900/85 border-indigo-700',
  };
}

export const IsometricMap: React.FC<IsometricMapProps> = ({
  grid,
  timeOfDay,
  disaster,
  simulation,
  animationStep,
  isSimulating,
  isTerrainEditMode,
  onTileClick,
  onTileHover,
}) => {
  const [hoveredCell, setHoveredCell] = useState<{ row: number; col: number } | null>(null);
  const [isPointerDown, setIsPointerDown] = useState(false);

  const theme = getTimeTheme(timeOfDay);
  const isNight = timeOfDay === 'night';
  const isMorning = timeOfDay === 'morning';

  // Compute illuminated tiles from solar_light & warning_tower for night visualization
  const { litSet, warnedSet } = useMemo(() => {
    const lit = new Set<string>();
    const warned = new Set<string>();
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const b = grid[r][c].building;
        if (b === 'solar_light' || b === 'warning_tower') {
          for (let dr = -2; dr <= 2; dr++) {
            for (let dc = -2; dc <= 2; dc++) {
              const nr = r + dr;
              const nc = c + dc;
              if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
                if (b === 'solar_light') lit.add(`${nr},${nc}`);
                if (b === 'warning_tower') warned.add(`${nr},${nc}`);
              }
            }
          }
        }
      }
    }
    return { litSet: lit, warnedSet: warned };
  }, [grid]);

  const activeHoverCell = hoveredCell ? grid[hoveredCell.row]?.[hoveredCell.col] : null;
  const activeHoverPos = hoveredCell ? getIsoPos(hoveredCell.row, hoveredCell.col) : null;

  const renderBuildingSvg = (
    building: BuildingType,
    cx: number,
    topY: number,
    row: number,
    col: number
  ) => {
    if (building === 'none') return null;

    const outcome = simulation?.outcomes.find((o) => o.row === row && o.col === col);

    return (
      <g className="pointer-events-none">
        {building === 'house' && (
          <g transform={`translate(${cx}, ${topY})`}>
            {/* Shadow */}
            <ellipse cx="3" cy="3" rx="16" ry="8" fill="rgba(15,23,42,0.22)" />
            {/* Left Wall */}
            <polygon
              points="-14,-2 0,5 0,-12 -14,-19"
              fill={isNight ? '#cbd5e1' : '#fef3c7'}
              stroke="#78350f"
              strokeWidth="0.8"
            />
            {/* Right Wall */}
            <polygon
              points="0,5 14,-2 14,-19 0,-12"
              fill={isNight ? '#94a3b8' : '#fde68a'}
              stroke="#78350f"
              strokeWidth="0.8"
            />
            {/* Roof Left */}
            <polygon
              points="-17,-18 0,-10 0,-29"
              fill="#ea580c"
              stroke="#9a3412"
              strokeWidth="0.8"
            />
            {/* Roof Right */}
            <polygon
              points="0,-10 17,-18 0,-29"
              fill="#c2410c"
              stroke="#9a3412"
              strokeWidth="0.8"
            />
            {/* Door & Windows */}
            <polygon
              points="-9,-6 -4,-3.5 -4,-10 -9,-12.5"
              fill={isNight ? '#fde047' : '#38bdf8'}
            />
            <polygon
              points="4,-3.5 9,-6 9,-12.5 4,-10"
              fill={isNight ? '#fde047' : '#38bdf8'}
            />
            {/* Night window glow */}
            {isNight && (
              <ellipse
                cx="0"
                cy="-5"
                rx="22"
                ry="13"
                fill="url(#warmWindowGlow)"
                opacity="0.75"
              />
            )}
          </g>
        )}

        {building === 'shelter' && (
          <g transform={`translate(${cx}, ${topY})`}>
            <ellipse cx="4" cy="4" rx="24" ry="12" fill="rgba(15,23,42,0.25)" />
            {/* Main School/Shelter Hall */}
            <polygon
              points="-21,-2 0,9 0,-14 -21,-25"
              fill={isNight ? '#cbd5e1' : '#ffffff'}
              stroke="#1e3a8a"
              strokeWidth="0.9"
            />
            <polygon
              points="0,9 21,-2 21,-25 0,-14"
              fill={isNight ? '#94a3b8' : '#e2e8f0'}
              stroke="#1e3a8a"
              strokeWidth="0.9"
            />
            {/* Blue Roof */}
            <polygon
              points="-24,-24 0,-12 0,-34"
              fill="#2563eb"
              stroke="#1d4ed8"
              strokeWidth="0.9"
            />
            <polygon
              points="0,-12 24,-24 0,-34"
              fill="#1d4ed8"
              stroke="#1e40af"
              strokeWidth="0.9"
            />
            {/* Shelter Windows */}
            <polygon
              points="-16,-10 -11,-7.5 -11,-15 -16,-17.5"
              fill={isNight ? '#fde047' : '#60a5fa'}
            />
            <polygon
              points="-8,-6 -3,-3.5 -3,-11 -8,-13.5"
              fill={isNight ? '#fde047' : '#60a5fa'}
            />
            <polygon
              points="4,-3.5 10,-6.5 10,-14 4,-11"
              fill={isNight ? '#fde047' : '#60a5fa'}
            />
            <polygon
              points="13,-8 18,-10.5 18,-18 13,-15.5"
              fill={isNight ? '#fde047' : '#60a5fa'}
            />
            {/* Thai Flag Pole */}
            <line x1="-18" y1="-26" x2="-18" y2="-45" stroke="#475569" strokeWidth="1.5" />
            <rect x="-18" y="-45" width="11" height="2" fill="#ef4444" />
            <rect x="-18" y="-43" width="11" height="2" fill="#ffffff" />
            <rect x="-18" y="-41" width="11" height="2.5" fill="#1d4ed8" />
            <rect x="-18" y="-38.5" width="11" height="2" fill="#ffffff" />
            <rect x="-18" y="-36.5" width="11" height="2" fill="#ef4444" />
            {/* Emergency Shield Cross Badge */}
            <circle cx="0" cy="-24" r="5" fill="#ffffff" stroke="#1d4ed8" strokeWidth="1" />
            <path d="M-2.5,-24 H2.5 M0,-26.5 V-21.5" stroke="#16a34a" strokeWidth="1.8" />
            {isNight && (
              <ellipse
                cx="0"
                cy="-6"
                rx="30"
                ry="16"
                fill="url(#warmWindowGlow)"
                opacity="0.85"
              />
            )}
          </g>
        )}

        {building === 'check_dam' && (
          <g transform={`translate(${cx}, ${topY})`}>
            {/* Stone & Timber Check Dam */}
            <polygon
              points="-18,0 0,9 18,0 18,-7 0,2 -18,-7"
              fill="#78716c"
              stroke="#44403c"
              strokeWidth="0.9"
            />
            <polygon
              points="-18,-7 0,2 18,-7 0,-16"
              fill="#a8a29e"
              stroke="#57534e"
              strokeWidth="0.9"
            />
            {/* Timber Logs */}
            <line x1="-12" y1="-8" x2="0" y2="-2" stroke="#92400e" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="0" y1="-2" x2="12" y2="-8" stroke="#78350f" strokeWidth="2.5" strokeLinecap="round" />
            {/* Water spill */}
            <path
              d="M-6,-2 Q-4,5 -2,9 M2,-1 Q4,5 6,8"
              stroke="#bae6fd"
              strokeWidth="1.8"
              fill="none"
              className="animate-water"
            />
          </g>
        )}

        {building === 'reforestation' && (
          <g transform={`translate(${cx}, ${topY})`}>
            {/* Vetiver Grass Tufts */}
            <path
              d="M-16,2 L-19,-6 M-15,2 L-15,-8 M-14,2 L-11,-5"
              stroke="#4d7c0f"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M12,3 L9,-5 M13,3 L13,-7 M14,3 L17,-4"
              stroke="#4d7c0f"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            {/* Three Lush Trees */}
            <rect x="-10" y="-12" width="3" height="10" fill="#78350f" />
            <circle cx="-8.5" cy="-16" r="8" fill="#15803d" />
            <circle cx="-10" cy="-18" r="5" fill="#22c55e" />

            <rect x="6" y="-10" width="3" height="9" fill="#78350f" />
            <circle cx="7.5" cy="-14" r="7" fill="#166534" />
            <circle cx="6" cy="-16" r="4.5" fill="#16a34a" />

            <rect x="-1.5" y="-16" width="3.5" height="14" fill="#78350f" />
            <circle cx="0" cy="-21" r="9.5" fill="#14532d" />
            <circle cx="-1.5" cy="-23" r="6.5" fill="#22c55e" />
          </g>
        )}

        {building === 'levee' && (
          <g transform={`translate(${cx}, ${topY})`}>
            {/* Concrete Embankment / Seawall */}
            <polygon
              points="-22,2 0,13 0,-2 -22,-13"
              fill="#94a3b8"
              stroke="#475569"
              strokeWidth="0.9"
            />
            <polygon
              points="0,13 22,2 22,-13 0,-2"
              fill="#64748b"
              stroke="#334155"
              strokeWidth="0.9"
            />
            <polygon
              points="-22,-13 0,-2 22,-13 0,-24"
              fill="#cbd5e1"
              stroke="#475569"
              strokeWidth="0.9"
            />
            {/* Hazard Stripes */}
            <line x1="-14" y1="-9" x2="0" y2="-2" stroke="#f59e0b" strokeWidth="2" />
            <line x1="0" y1="-2" x2="14" y2="-9" stroke="#d97706" strokeWidth="2" />
          </g>
        )}

        {building === 'warning_tower' && (
          <g transform={`translate(${cx}, ${topY})`}>
            {/* Night Beacon Halo */}
            {isNight && (
              <circle
                cx="0"
                cy="-41"
                r="26"
                fill="url(#redBeaconGlow)"
                className="animate-beacon"
              />
            )}
            <ellipse cx="2" cy="2" rx="10" ry="5" fill="rgba(15,23,42,0.28)" />
            {/* Base */}
            <polygon points="-8,0 0,4 8,0 0,-4" fill="#475569" />
            {/* Tower Mast */}
            <polygon points="-4,0 4,0 2,-36 -2,-36" fill="#f8fafc" stroke="#475569" strokeWidth="0.9" />
            <line x1="-3" y1="-10" x2="3" y2="-10" stroke="#ef4444" strokeWidth="2" />
            <line x1="-2.5" y1="-22" x2="2.5" y2="-22" stroke="#ef4444" strokeWidth="2" />
            {/* Siren Speakers */}
            <polygon points="-8,-31 -2,-33 -2,-29" fill="#334155" />
            <polygon points="8,-31 2,-33 2,-29" fill="#334155" />
            {/* Flashing Red/Amber Dome */}
            <circle
              cx="0"
              cy="-40"
              r="5.5"
              fill={isNight ? '#ff4d4d' : '#ef4444'}
              stroke="#ffffff"
              strokeWidth="1.2"
              className="animate-beacon"
            />
          </g>
        )}

        {building === 'solar_light' && (
          <g transform={`translate(${cx}, ${topY})`}>
            {/* Night Light Cone Halo */}
            {(isNight || isMorning) && (
              <ellipse
                cx="0"
                cy="-2"
                rx={isNight ? 36 : 22}
                ry={isNight ? 18 : 11}
                fill="url(#solarConeGlow)"
                opacity={isNight ? 0.95 : 0.45}
              />
            )}
            <ellipse cx="2" cy="2" rx="6" ry="3" fill="rgba(15,23,42,0.24)" />
            {/* Pole */}
            <line x1="0" y1="0" x2="0" y2="-28" stroke="#64748b" strokeWidth="2.8" strokeLinecap="round" />
            {/* Arm & LED Lamp */}
            <line x1="0" y1="-26" x2="9" y2="-24" stroke="#94a3b8" strokeWidth="2" />
            <circle
              cx="9"
              cy="-24"
              r={isNight ? 4 : 3}
              fill={isNight ? '#fef08a' : '#fde047'}
              stroke="#ca8a04"
              strokeWidth="0.8"
            />
            {/* Solar Panel on Top */}
            <polygon
              points="-7,-31 3,-35 7,-30 -3,-26"
              fill="#1d4ed8"
              stroke="#93c5fd"
              strokeWidth="0.8"
            />
          </g>
        )}

        {/* Outcome Badge above House / Shelter after simulation */}
        {outcome && (
          <g transform={`translate(${cx}, ${topY - (building === 'shelter' ? 52 : 42)})`}>
            <rect
              x="-34"
              y="-12"
              width="68"
              height="20"
              rx="10"
              fill={outcome.safe ? '#059669' : '#dc2626'}
              stroke="#ffffff"
              strokeWidth="1.5"
            />
            <text
              x="0"
              y="1.5"
              textAnchor="middle"
              fill="#ffffff"
              fontSize="10.5"
              fontWeight="700"
              fontFamily="Prompt, sans-serif"
            >
              {outcome.safe ? '✓ ปลอดภัย' : '✕ เสี่ยงภัย'}
            </text>
          </g>
        )}
      </g>
    );
  };

  return (
    <div
      className={`relative w-full rounded-2xl overflow-hidden border transition-colors duration-500 select-none ${
        isNight
          ? 'border-indigo-900/80 shadow-lg shadow-slate-950/30'
          : 'border-slate-200 shadow-sm'
      } ${theme.bgClass}`}
      onMouseUp={() => setIsPointerDown(false)}
      onMouseLeave={() => {
        setIsPointerDown(false);
        setHoveredCell(null);
        onTileHover?.(null);
      }}
    >
      {/* Top Stage Header Pill-Free Info */}
      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div
          className={`px-3 py-1.5 rounded-xl border backdrop-blur-md text-xs font-medium flex items-center gap-2 pointer-events-auto ${theme.badgeText}`}
        >
          {timeOfDay === 'morning' && <Sunrise className="w-4 h-4 text-amber-500" />}
          {timeOfDay === 'day' && <Sun className="w-4 h-4 text-sky-500" />}
          {timeOfDay === 'night' && <Moon className="w-4 h-4 text-indigo-300" />}
          <span>{theme.label}</span>
          <span className="opacity-40">·</span>
          <span className="hidden sm:inline opacity-80">{theme.sublabel}</span>
        </div>

        <div
          className={`px-3 py-1.5 rounded-xl border backdrop-blur-md text-xs font-medium pointer-events-auto ${theme.badgeText}`}
        >
          {isTerrainEditMode
            ? 'โหมดปั้นภูมิประเทศ: คลิกหรือลากบนช่องตาราง'
            : 'ชี้หรือคลิกที่ช่องเพื่อดูระดับความสูง (+0 ถึง +50 ม.)'}
        </div>
      </div>

      {/* Isometric SVG Canvas */}
      <svg
        viewBox="0 0 920 590"
        className="w-full h-auto block touch-pan-y"
        role="img"
        aria-label="แผนที่ชุมชนจำลองแบบ Isometric 2.5D ขนาด 8x8"
      >
        <defs>
          {/* Nighttime Solar Light Glow */}
          <radialGradient id="solarConeGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fef08a" stopOpacity="0.65" />
            <stop offset="55%" stopColor="#fde047" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#fde047" stopOpacity="0" />
          </radialGradient>

          {/* Nighttime House/Shelter Window Glow */}
          <radialGradient id="warmWindowGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fde047" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>

          {/* Warning Tower Red/Amber Beacon Glow */}
          <radialGradient id="redBeaconGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ef4444" stopOpacity="0.8" />
            <stop offset="50%" stopColor="#f97316" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
          </radialGradient>

          {/* Morning Sun Rays */}
          <linearGradient id="morningRay" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#fed7aa" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Sky Decor based on TimeOfDay */}
        {isMorning && (
          <g className="pointer-events-none">
            <circle cx="115" cy="95" r="36" fill="#fb923c" opacity="0.25" />
            <circle cx="115" cy="95" r="22" fill="#fdba74" opacity="0.7" />
            <polygon points="0,0 440,0 780,590 120,590" fill="url(#morningRay)" />
          </g>
        )}

        {timeOfDay === 'day' && (
          <g className="pointer-events-none">
            <circle cx="790" cy="86" r="24" fill="#fde047" opacity="0.85" />
            <g opacity="0.65" fill="#ffffff">
              <ellipse cx="180" cy="96" rx="44" ry="14" />
              <ellipse cx="205" cy="90" rx="28" ry="12" />
              <ellipse cx="670" cy="116" rx="38" ry="12" />
            </g>
          </g>
        )}

        {isNight && (
          <g className="pointer-events-none">
            {/* Crescent Moon & Stars */}
            <circle cx="795" cy="85" r="20" fill="#fef08a" opacity="0.9" />
            <circle cx="803" cy="80" r="17" fill="#0f172a" />
            {[
              [120, 75, 1.5],
              [210, 110, 1.2],
              [310, 62, 1.8],
              [540, 72, 1.4],
              [650, 95, 1.5],
              [845, 140, 1.3],
              [95, 165, 1.2],
            ].map(([sx, sy, sr], idx) => (
              <circle key={idx} cx={sx} cy={sy} r={sr} fill="#e2e8f0" opacity="0.75" />
            ))}
          </g>
        )}

        {/* Base Isometric Earth Pedestal under the 8x8 grid */}
        <g className="pointer-events-none" opacity="0.9">
          <polygon
            points={`${ORIGIN_X},${ORIGIN_Y + GRID_SIZE * TILE_H + 14} ${
              ORIGIN_X + GRID_SIZE * (TILE_W / 2)
            },${ORIGIN_Y + GRID_SIZE * (TILE_H / 2) + 14} ${
              ORIGIN_X + GRID_SIZE * (TILE_W / 2)
            },${ORIGIN_Y + GRID_SIZE * (TILE_H / 2) + 32} ${ORIGIN_X},${
              ORIGIN_Y + GRID_SIZE * TILE_H + 32
            }`}
            fill={isNight ? '#1e293b' : '#57534e'}
          />
          <polygon
            points={`${ORIGIN_X},${ORIGIN_Y + GRID_SIZE * TILE_H + 14} ${
              ORIGIN_X - GRID_SIZE * (TILE_W / 2)
            },${ORIGIN_Y + GRID_SIZE * (TILE_H / 2) + 14} ${
              ORIGIN_X - GRID_SIZE * (TILE_W / 2)
            },${ORIGIN_Y + GRID_SIZE * (TILE_H / 2) + 32} ${ORIGIN_X},${
              ORIGIN_Y + GRID_SIZE * TILE_H + 32
            }`}
            fill={isNight ? '#334155' : '#78716c'}
          />
        </g>

        {/* Render 8x8 Isometric Tiles back-to-front (painter's algorithm: r + c ascending) */}
        <g style={{ filter: theme.terrainFilter }}>
          {grid.map((rowArr, r) =>
            rowArr.map((cell, c) => {
              const info = TERRAIN_INFO[cell.terrain];
              const { x, y } = getIsoPos(r, c);
              const topY = y - info.heightPx;
              const isHovered = hoveredCell?.row === r && hoveredCell?.col === c;
              const k = `${r},${c}`;
              const isLitAtNight = isNight && litSet.has(k);
              const isWarnedAtNight = isNight && warnedSet.has(k);

              const hazardCell = simulation?.hazardMap[k];
              const showHazard =
                hazardCell &&
                (animationStep === null || hazardCell.step <= animationStep);

              const halfW = TILE_W / 2;
              const halfH = TILE_H / 2;

              return (
                <g
                  key={k}
                  className="cursor-pointer transition-opacity"
                  onMouseDown={() => {
                    setIsPointerDown(true);
                    onTileClick(r, c);
                  }}
                  onMouseEnter={() => {
                    setHoveredCell({ row: r, col: c });
                    onTileHover?.(cell);
                    if (isPointerDown && isTerrainEditMode) {
                      onTileClick(r, c);
                    }
                  }}
                >
                  {/* Left Extruded Terrain Block Side */}
                  <polygon
                    points={`${x - halfW},${topY} ${x},${topY + halfH} ${x},${
                      y + halfH + BASE_DEPTH
                    } ${x - halfW},${y + BASE_DEPTH}`}
                    fill={info.leftColor}
                    stroke="rgba(15,23,42,0.14)"
                    strokeWidth="0.6"
                  />

                  {/* Right Extruded Terrain Block Side */}
                  <polygon
                    points={`${x + halfW},${topY} ${x},${topY + halfH} ${x},${
                      y + halfH + BASE_DEPTH
                    } ${x + halfW},${y + BASE_DEPTH}`}
                    fill={info.rightColor}
                    stroke="rgba(15,23,42,0.14)"
                    strokeWidth="0.6"
                  />

                  {/* Top Isometric Diamond */}
                  <polygon
                    points={`${x},${topY - halfH} ${x + halfW},${topY} ${x},${
                      topY + halfH
                    } ${x - halfW},${topY}`}
                    fill={info.topColor}
                    stroke={
                      isHovered
                        ? '#facc15'
                        : isLitAtNight
                        ? 'rgba(253, 224, 71, 0.5)'
                        : 'rgba(15,23,42,0.18)'
                    }
                    strokeWidth={isHovered ? '2.2' : '0.8'}
                  />

                  {/* Nighttime Ambient Darkening (less dark if illuminated by solar light) */}
                  {isNight && (
                    <polygon
                      points={`${x},${topY - halfH} ${x + halfW},${topY} ${x},${
                        topY + halfH
                      } ${x - halfW},${topY}`}
                      fill={isLitAtNight ? '#fef08a' : '#020617'}
                      opacity={isLitAtNight ? 0.14 : theme.nightOverlayOpacity}
                      className="pointer-events-none"
                    />
                  )}

                  {/* Nighttime Warning Tower Coverage Ring Hint */}
                  {isNight && isWarnedAtNight && cell.building === 'warning_tower' && (
                    <ellipse
                      cx={x}
                      cy={topY}
                      rx={TILE_W * 1.1}
                      ry={TILE_H * 1.1}
                      fill="none"
                      stroke="#f97316"
                      strokeWidth="1.2"
                      strokeDasharray="4 4"
                      opacity="0.65"
                      className="pointer-events-none"
                    />
                  )}

                  {/* Terrain Micro-Details */}
                  {cell.terrain === 'mountain' && (
                    <g className="pointer-events-none">
                      <polygon
                        points={`${x},${topY - halfH - 22} ${x - halfW * 0.72},${topY} ${x},${
                          topY + halfH * 0.6
                        }`}
                        fill="#4b644a"
                      />
                      <polygon
                        points={`${x},${topY - halfH - 22} ${x + halfW * 0.72},${topY} ${x},${
                          topY + halfH * 0.6
                        }`}
                        fill="#374838"
                      />
                      {/* Mist / Granite Peak Cap */}
                      <polygon
                        points={`${x},${topY - halfH - 22} ${x - 10},${topY - halfH - 7} ${x},${
                          topY - halfH - 4
                        } ${x + 10},${topY - halfH - 7}`}
                        fill={isNight ? '#94a3b8' : '#e2e8f0'}
                        opacity="0.88"
                      />
                    </g>
                  )}

                  {cell.terrain === 'foothill' && (
                    <g className="pointer-events-none" opacity="0.55">
                      <path
                        d={`M${x - 16},${topY - 3} Q${x},${topY - 9} ${x + 15},${topY - 1}`}
                        stroke="#3f6212"
                        strokeWidth="1.4"
                        fill="none"
                      />
                    </g>
                  )}

                  {(cell.terrain === 'river' || cell.terrain === 'sea') && (
                    <g className="pointer-events-none animate-water">
                      <path
                        d={`M${x - 14},${topY - 2} Q${x - 4},${topY - 6} ${x + 6},${topY - 1}`}
                        stroke="#e0f2fe"
                        strokeWidth="1.5"
                        fill="none"
                        opacity="0.7"
                      />
                      <path
                        d={`M${x - 6},${topY + 6} Q${x + 4},${topY + 2} ${x + 14},${topY + 6}`}
                        stroke="#bae6fd"
                        strokeWidth="1.3"
                        fill="none"
                        opacity="0.65"
                      />
                    </g>
                  )}

                  {/* Disaster Hazard Animation Overlay */}
                  {showHazard && hazardCell && (
                    <g className="pointer-events-none animate-hazard">
                      {hazardCell.blockedBy ? (
                        <>
                          <polygon
                            points={`${x},${topY - halfH} ${x + halfW},${topY} ${x},${
                              topY + halfH
                            } ${x - halfW},${topY}`}
                            fill="rgba(16, 185, 129, 0.34)"
                            stroke="#10b981"
                            strokeWidth="1.8"
                          />
                        </>
                      ) : (
                        <>
                          <polygon
                            points={`${x},${topY - halfH} ${x + halfW},${topY} ${x},${
                              topY + halfH
                            } ${x - halfW},${topY}`}
                            fill={
                              disaster === 'landslide'
                                ? `rgba(180, 83, 9, ${0.42 + hazardCell.intensity * 0.35})`
                                : disaster === 'storm_surge'
                                ? `rgba(3, 105, 161, ${0.45 + hazardCell.intensity * 0.38})`
                                : `rgba(14, 165, 233, ${0.45 + hazardCell.intensity * 0.38})`
                            }
                            stroke={disaster === 'landslide' ? '#f59e0b' : '#7dd3fc'}
                            strokeWidth="1.4"
                          />
                          {/* Flowing wave/debris lines */}
                          <path
                            d={`M${x - 14},${topY} Q${x},${topY - 5} ${x + 14},${topY}`}
                            stroke={disaster === 'landslide' ? '#fde68a' : '#e0f2fe'}
                            strokeWidth="2"
                            fill="none"
                            opacity="0.85"
                          />
                        </>
                      )}
                    </g>
                  )}

                  {/* Building / Mitigation Tool */}
                  {renderBuildingSvg(cell.building, x, topY, r, c)}
                </g>
              );
            })
          )}
        </g>

        {/* Floating Tooltip Label directly over Hovered Tile */}
        {activeHoverCell && activeHoverPos && (
          <g className="pointer-events-none">
            {(() => {
              const tInfo = TERRAIN_INFO[activeHoverCell.terrain];
              const bInfo =
                activeHoverCell.building !== 'none'
                  ? BUILDING_INFO[activeHoverCell.building]
                  : null;
              const ty = Math.max(
                44,
                activeHoverPos.y - tInfo.heightPx - (bInfo ? 68 : 42)
              );
              const tx = Math.min(Math.max(135, activeHoverPos.x), 785);
              const boxW = 228;
              const boxH = bInfo ? 58 : 44;

              return (
                <g transform={`translate(${tx}, ${ty})`}>
                  <rect
                    x={-boxW / 2}
                    y={-boxH}
                    width={boxW}
                    height={boxH}
                    rx="10"
                    fill="rgba(15, 23, 42, 0.92)"
                    stroke="rgba(255,255,255,0.22)"
                    strokeWidth="1"
                  />
                  <text
                    x="0"
                    y={-boxH + 18}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="12"
                    fontWeight="600"
                    fontFamily="Prompt, sans-serif"
                  >
                    {tInfo.name} · สูง {tInfo.elevationLabel}
                  </text>
                  <text
                    x="0"
                    y={-boxH + 35}
                    textAnchor="middle"
                    fill={bInfo ? '#fde047' : '#cbd5e1'}
                    fontSize="10.5"
                    fontFamily="Prompt, sans-serif"
                  >
                    {bInfo
                      ? `สิ่งปลูกสร้าง: ${bInfo.name}`
                      : tInfo.riskNote.slice(0, 38)}
                  </text>
                  {bInfo && (
                    <text
                      x="0"
                      y={-boxH + 50}
                      textAnchor="middle"
                      fill="#94a3b8"
                      fontSize="9.5"
                      fontFamily="Prompt, sans-serif"
                    >
                      แถว {activeHoverCell.row + 1}, ช่อง {activeHoverCell.col + 1} · คลิกเพื่อแก้ไข
                    </text>
                  )}
                </g>
              );
            })()}
          </g>
        )}
      </svg>

      {/* Bottom Legend Bar inside Stage */}
      <div
        className={`px-4 py-2.5 border-t flex flex-wrap items-center justify-between gap-3 text-xs ${
          isNight
            ? 'bg-slate-950/70 border-indigo-900/70 text-slate-300'
            : 'bg-white/80 border-slate-200/80 text-slate-600'
        }`}
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="font-semibold text-slate-900 dark:text-inherit">
            ระดับความสูงภูมิประเทศ:
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#5c7c48] inline-block" />
            ภูเขา (+50 ม.)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#7ca850] inline-block" />
            เชิงเขา (+30 ม.)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#98c35a] inline-block" />
            ที่ดอน (+15 ม.)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#b5d66b] inline-block" />
            ที่ราบลุ่ม (+5 ม.)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#38bdf8] inline-block" />
            แม่น้ำ (+1 ม.)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#0ea5e9] inline-block" />
            ทะเล (0 ม.)
          </span>
        </div>

        <div className="flex items-center gap-3 font-medium">
          <span>
            ภัยทดสอบ: <strong className={isNight ? 'text-amber-300' : 'text-slate-900'}>{DISASTER_INFO[disaster].shortName}</strong>
          </span>
          {simulation && (
            <span
              className={`inline-flex items-center gap-1 font-semibold ${
                simulation.score >= 75
                  ? 'text-emerald-500'
                  : simulation.score >= 50
                  ? 'text-amber-500'
                  : 'text-rose-500'
              }`}
            >
              {simulation.score >= 75 ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5" />
              )}
              คะแนน {simulation.score}/100
            </span>
          )}
        </div>
      </div>

      {/* Subtle Simulating Progress Overlay */}
      {isSimulating && (
        <div className="absolute bottom-14 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full bg-slate-900/90 text-white text-xs font-medium shadow-lg flex items-center gap-2 pointer-events-none">
          <Activity className="w-3.5 h-3.5 text-amber-300" />
          <span>กำลังจำลองการเคลื่อนที่ของ{DISASTER_INFO[disaster].shortName}...</span>
        </div>
      )}

      {/* Quick mitigation indicator */}
      {simulation && simulation.mitigationSavedCount > 0 && !isSimulating && (
        <div className="absolute bottom-14 right-4 px-3 py-1.5 rounded-lg bg-emerald-600/95 text-white text-xs font-medium shadow-md flex items-center gap-1.5 pointer-events-none">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>แนวป้องกันช่วยลดผลกระทบได้ {simulation.mitigationSavedCount} จุด</span>
        </div>
      )}
    </div>
  );
};
