import React from 'react';
import {
  Building2,
  Droplets,
  Eraser,
  Home,
  LampCeiling,
  Mountain,
  Play,
  RadioTower,
  RotateCcw,
  Share2,
  Shield,
  Trees,
  Waves,
} from 'lucide-react';
import {
  BUILDING_LIST,
  DISASTER_INFO,
  TERRAIN_INFO,
  TERRAIN_ORDER,
} from '../data/missions';
import {
  BuildingType,
  DisasterType,
  GameMode,
  GridCell,
  MissionConfig,
  TerrainType,
} from '../types/game';

interface ControlPanelProps {
  mode: GameMode;
  activeMission: MissionConfig;
  sandboxStep: 'terrain' | 'build';
  onSandboxStepChange: (step: 'terrain' | 'build') => void;
  selectedTerrain: TerrainType;
  onSelectTerrain: (terrain: TerrainType) => void;
  selectedBuilding: BuildingType | 'erase';
  onSelectBuilding: (tool: BuildingType | 'erase') => void;
  disaster: DisasterType;
  onSelectDisaster: (d: DisasterType) => void;
  grid: GridCell[][];
  hoveredCell: GridCell | null;
  isSimulating: boolean;
  onSimulate: () => void;
  onReset: () => void;
  onOpenShareModal: () => void;
}

const TOOL_ICON: Record<Exclude<BuildingType, 'none'>, React.ReactNode> = {
  house: <Home className="w-4 h-4 text-orange-600" />,
  shelter: <Building2 className="w-4 h-4 text-blue-600" />,
  check_dam: <Droplets className="w-4 h-4 text-stone-600" />,
  reforestation: <Trees className="w-4 h-4 text-emerald-700" />,
  levee: <Shield className="w-4 h-4 text-slate-600" />,
  warning_tower: <RadioTower className="w-4 h-4 text-rose-600" />,
  solar_light: <LampCeiling className="w-4 h-4 text-amber-500" />,
};

export const ControlPanel: React.FC<ControlPanelProps> = ({
  mode,
  activeMission,
  sandboxStep,
  onSandboxStepChange,
  selectedTerrain,
  onSelectTerrain,
  selectedBuilding,
  onSelectBuilding,
  disaster,
  onSelectDisaster,
  grid,
  hoveredCell,
  isSimulating,
  onSimulate,
  onReset,
  onOpenShareModal,
}) => {
  // Count community buildings placed
  let houseCount = 0;
  let shelterCount = 0;
  let mitigationCount = 0;
  for (const row of grid) {
    for (const cell of row) {
      if (cell.building === 'house') houseCount++;
      else if (cell.building === 'shelter') shelterCount++;
      else if (cell.building !== 'none') mitigationCount++;
    }
  }

  const communityTools = BUILDING_LIST.filter((b) => b.category === 'community');
  const mitigationTools = BUILDING_LIST.filter((b) => b.category === 'mitigation');

  return (
    <aside className="flex flex-col gap-4 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
      {/* Mission Brief or Sandbox Step Switcher */}
      {mode === 'mission' ? (
        <div className="pb-4 border-b border-slate-100">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-xs font-medium text-sky-700">
              ภารกิจที่ {activeMission.number} · {activeMission.regionHint}
            </span>
          </div>
          <h2 className="text-lg font-bold text-slate-900 leading-snug">
            {activeMission.title}
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
            {activeMission.brief}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 tabular-nums">
            <span>
              บ้านเรือน:{' '}
              <strong
                className={
                  houseCount >= activeMission.goalHouses ? 'text-emerald-700' : 'text-slate-900'
                }
              >
                {houseCount}/{activeMission.goalHouses} หลัง
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              ศูนย์อพยพ:{' '}
              <strong
                className={
                  shelterCount >= activeMission.goalShelters
                    ? 'text-emerald-700'
                    : 'text-slate-900'
                }
              >
                {shelterCount}/{activeMission.goalShelters} แห่ง
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              อุปกรณ์ป้องกัน: <strong className="text-slate-900">{mitigationCount} ชิ้น</strong>
            </span>
          </div>
        </div>
      ) : (
        <div className="pb-4 border-b border-slate-100">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h2 className="text-base font-bold text-slate-900">
              สร้างแผนที่ชุมชนเอง (Sandbox)
            </h2>
            <button
              type="button"
              onClick={onOpenShareModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              รหัสแผนที่เพื่อน
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => onSandboxStepChange('terrain')}
              className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                sandboxStep === 'terrain'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              1. ปั้นภูมิประเทศ & ภัย
            </button>
            <button
              type="button"
              onClick={() => onSandboxStepChange('build')}
              className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                sandboxStep === 'build'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              2. วางผัง & ป้องกัน
            </button>
          </div>
        </div>
      )}

      {/* Sandbox Step 1: Terrain Sculptor + Disaster Type */}
      {mode === 'sandbox' && sandboxStep === 'terrain' ? (
        <div className="flex flex-col gap-4">
          <div>
            <h3 className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-1.5">
              <Mountain className="w-3.5 h-3.5" />
              ขั้นที่ 1: เลือกลักษณะภูมิประเทศแล้วคลิกบนแผนที่
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {TERRAIN_ORDER.map((tId) => {
                const info = TERRAIN_INFO[tId];
                const active = selectedTerrain === tId;
                return (
                  <button
                    key={tId}
                    type="button"
                    onClick={() => onSelectTerrain(tId)}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'border-sky-600 bg-sky-50/70 ring-1 ring-sky-600'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-sm shrink-0 border border-black/10"
                      style={{ backgroundColor: info.topColor }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate">
                        {info.name}
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        สูง {info.elevationLabel}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-1.5">
              <Waves className="w-3.5 h-3.5" />
              ขั้นที่ 2: ตั้งค่าภัยพิบัติที่จะใช้ทดสอบ
            </h3>
            <div className="flex flex-col gap-1.5">
              {(['landslide', 'flood', 'storm_surge'] as DisasterType[]).map((dId) => {
                const info = DISASTER_INFO[dId];
                const active = disaster === dId;
                return (
                  <button
                    key={dId}
                    type="button"
                    onClick={() => onSelectDisaster(dId)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'border-amber-600 bg-amber-50/70 ring-1 ring-amber-600'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="text-xs font-semibold text-slate-900">{info.name}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{info.originTerrain}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* Building & Mitigation Tools (Shared across Mission & Sandbox Step 2) */
        <div className="flex flex-col gap-3.5">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-semibold text-slate-500">
                สิ่งปลูกสร้างชุมชน
              </h3>
              <span className="text-[11px] text-slate-500 tabular-nums">
                บ้าน {houseCount} · ศูนย์อพยพ {shelterCount}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {communityTools.map((tool) => {
                const active = selectedBuilding === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => onSelectBuilding(tool.id)}
                    className={`flex items-start gap-2 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'border-sky-600 bg-sky-50/80 ring-1 ring-sky-600'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <span className="mt-0.5 shrink-0">{TOOL_ICON[tool.id]}</span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 leading-tight">
                        {tool.shortName}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 leading-tight">
                        {tool.bestTerrain}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-semibold text-slate-500">
                เครื่องมือรับมือภัยพิบัติและไฟส่องสว่าง
              </h3>
              <button
                type="button"
                onClick={() => onSelectBuilding('erase')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                  selectedBuilding === 'erase'
                    ? 'border-rose-500 bg-rose-50 text-rose-700'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Eraser className="w-3 h-3" />
                รื้อถอน
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              {mitigationTools.map((tool) => {
                const active = selectedBuilding === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => onSelectBuilding(tool.id)}
                    className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'border-sky-600 bg-sky-50/80 ring-1 ring-sky-600'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <span className="mt-0.5 shrink-0">{TOOL_ICON[tool.id]}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900">
                          {tool.name}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                        {tool.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Selected / Hovered Tile Inspector (Great for touchscreens & tablets!) */}
      <div className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
        {hoveredCell ? (
          <div className="flex flex-col gap-0.5">
            <div className="font-semibold text-slate-900">
              ตำแหน่งที่ชี้: {TERRAIN_INFO[hoveredCell.terrain].name} (สูง{' '}
              {TERRAIN_INFO[hoveredCell.terrain].elevationLabel})
            </div>
            <div className="text-slate-600">
              {TERRAIN_INFO[hoveredCell.terrain].riskNote}
            </div>
          </div>
        ) : (
          <div className="text-slate-500">
            แตะหรือเลื่อนเมาส์บนแผนที่ด้านซ้ายเพื่อตรวจดูระดับความสูงและวางสิ่งปลูกสร้าง
          </div>
        )}
      </div>

      {/* Primary Action Footer */}
      <div className="pt-2 border-t border-slate-100 flex items-center gap-2.5">
        <button
          type="button"
          onClick={onSimulate}
          disabled={isSimulating}
          className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer shadow-xs"
        >
          <Play className="w-4 h-4 fill-current" />
          {isSimulating ? 'กำลังจำลอง...' : 'จำลองภัยพิบัติ'}
        </button>
        <button
          type="button"
          onClick={onReset}
          title="รีเซ็ตผังชุมชน"
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors cursor-pointer shrink-0"
        >
          <RotateCcw className="w-4 h-4" />
          รีเซ็ต
        </button>
      </div>
    </aside>
  );
};
