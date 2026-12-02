import React, { useEffect, useRef, useState } from 'react';
import {
  Compass,
  Hammer,
  Map as MapIcon,
  Moon,
  Share2,
  Sun,
  Sunrise,
} from 'lucide-react';
import { ControlPanel } from './components/ControlPanel';
import { FeedbackSection } from './components/FeedbackSection';
import { IsometricMap } from './components/IsometricMap';
import { ShareCodeModal } from './components/ShareCodeModal';
import {
  createDefaultSandboxGrid,
  GRID_SIZE,
  MISSIONS,
} from './data/missions';
import {
  BuildingType,
  DisasterType,
  GameMode,
  GridCell,
  MissionConfig,
  SimulationResult,
  TerrainType,
  TimeOfDay,
} from './types/game';
import { runDisasterSimulation } from './utils/simulation';

function buildGridFromMission(mission: MissionConfig): GridCell[][] {
  const cells: GridCell[][] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    const row: GridCell[] = [];
    for (let c = 0; c < GRID_SIZE; c++) {
      row.push({
        row: r,
        col: c,
        terrain: mission.terrainGrid[r][c],
        building: 'none',
      });
    }
    cells.push(row);
  }
  for (const sb of mission.starterBuildings) {
    cells[sb.row][sb.col] = {
      ...cells[sb.row][sb.col],
      building: sb.building,
      isStarter: true,
    };
  }
  return cells;
}

function buildGridFromTerrain(terrainGrid: TerrainType[][]): GridCell[][] {
  return terrainGrid.map((row, r) =>
    row.map((terrain, c) => ({
      row: r,
      col: c,
      terrain,
      building: 'none',
    }))
  );
}

export default function App() {
  const [mode, setMode] = useState<GameMode>('mission');
  const [activeMissionIdx, setActiveMissionIdx] = useState(0);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('day');

  const activeMission = MISSIONS[activeMissionIdx];

  const [grid, setGrid] = useState<GridCell[][]>(() =>
    buildGridFromMission(MISSIONS[0])
  );
  const [sandboxDisaster, setSandboxDisaster] = useState<DisasterType>('flood');
  const [sandboxStep, setSandboxStep] = useState<'terrain' | 'build'>('terrain');
  const [selectedTerrain, setSelectedTerrain] = useState<TerrainType>('highland');
  const [selectedBuilding, setSelectedBuilding] = useState<BuildingType | 'erase'>('reforestation');

  const [hoveredCell, setHoveredCell] = useState<GridCell | null>(null);
  const [simulation, setSimulation] = useState<SimulationResult | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [animationStep, setAnimationStep] = useState<number | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  const animTimerRef = useRef<number | null>(null);
  const feedbackRef = useRef<HTMLDivElement | null>(null);

  const currentDisaster: DisasterType =
    mode === 'mission' ? activeMission.disaster : sandboxDisaster;

  const isTerrainEditMode = mode === 'sandbox' && sandboxStep === 'terrain';

  const clearAnimTimer = () => {
    if (animTimerRef.current !== null) {
      window.clearInterval(animTimerRef.current);
      animTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearAnimTimer();
  }, []);

  // Re-evaluate simulation automatically if timeOfDay changes while results are displayed
  const handleTimeChange = (nextTime: TimeOfDay) => {
    setTimeOfDay(nextTime);
    if (simulation && !isSimulating) {
      const minHouses = mode === 'mission' ? activeMission.goalHouses : 1;
      const minShelters = mode === 'mission' ? activeMission.goalShelters : 1;
      const updated = runDisasterSimulation(
        grid,
        currentDisaster,
        nextTime,
        minHouses,
        minShelters
      );
      setSimulation(updated);
    }
  };

  const handleSelectMission = (idx: number) => {
    clearAnimTimer();
    setIsSimulating(false);
    setAnimationStep(null);
    setSimulation(null);
    setMode('mission');
    setActiveMissionIdx(idx);
    setGrid(buildGridFromMission(MISSIONS[idx]));
  };

  const handleSwitchMode = (nextMode: GameMode) => {
    if (nextMode === mode) return;
    clearAnimTimer();
    setIsSimulating(false);
    setAnimationStep(null);
    setSimulation(null);
    setMode(nextMode);
    if (nextMode === 'mission') {
      setGrid(buildGridFromMission(activeMission));
    } else {
      setSandboxStep('terrain');
      setGrid(buildGridFromTerrain(createDefaultSandboxGrid()));
    }
  };

  const handleTileClick = (row: number, col: number) => {
    if (isSimulating) return;

    // Clear previous simulation overlay when editing map
    if (simulation) {
      setSimulation(null);
      setAnimationStep(null);
    }

    setGrid((prev) =>
      prev.map((rArr, r) =>
        r === row
          ? rArr.map((cell, c) => {
              if (c !== col) return cell;
              if (isTerrainEditMode) {
                // Remove building if changing into water
                const nextBuilding =
                  selectedTerrain === 'river' || selectedTerrain === 'sea'
                    ? 'none'
                    : cell.building;
                return { ...cell, terrain: selectedTerrain, building: nextBuilding };
              }

              // Building placement mode
              if (selectedBuilding === 'erase') {
                return { ...cell, building: 'none', isStarter: false };
              }
              // Allow check dams on rivers/foothills/lowlands, seawalls/levees anywhere except deep sea center (allow coastal/riverbank), houses/shelters on land
              if (
                (selectedBuilding === 'house' || selectedBuilding === 'shelter') &&
                (cell.terrain === 'river' || cell.terrain === 'sea')
              ) {
                return cell;
              }
              return {
                ...cell,
                building:
                  cell.building === selectedBuilding ? 'none' : selectedBuilding,
                isStarter: false,
              };
            })
          : rArr
      )
    );
  };

  const handleSimulate = () => {
    clearAnimTimer();
    const minHouses = mode === 'mission' ? activeMission.goalHouses : 1;
    const minShelters = mode === 'mission' ? activeMission.goalShelters : 1;
    const result = runDisasterSimulation(
      grid,
      currentDisaster,
      timeOfDay,
      minHouses,
      minShelters
    );

    setSimulation(result);
    setIsSimulating(true);
    setAnimationStep(0);

    let step = 0;
    animTimerRef.current = window.setInterval(() => {
      step++;
      if (step > 5) {
        clearAnimTimer();
        setIsSimulating(false);
        setAnimationStep(null);
      } else {
        setAnimationStep(step);
      }
    }, 340);
  };

  const handleReset = () => {
    clearAnimTimer();
    setIsSimulating(false);
    setAnimationStep(null);
    setSimulation(null);
    if (mode === 'mission') {
      setGrid(buildGridFromMission(activeMission));
    } else {
      setGrid((prev) =>
        prev.map((row) =>
          row.map((cell) => ({ ...cell, building: 'none', isStarter: false }))
        )
      );
    }
  };

  const handleImportMap = (
    importedTerrain: TerrainType[][],
    importedDisaster: DisasterType
  ) => {
    clearAnimTimer();
    setIsSimulating(false);
    setAnimationStep(null);
    setSimulation(null);
    setMode('sandbox');
    setSandboxDisaster(importedDisaster);
    setSandboxStep('build');
    setGrid(buildGridFromTerrain(importedTerrain));
  };

  const currentTerrainMatrix = grid.map((r) => r.map((c) => c.terrain));
  const modeTitle =
    mode === 'mission'
      ? activeMission.title
      : 'โหมดสร้างแผนที่ชุมชนเอง (Sandbox)';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap truncate">
              นักวางผังชุมชนรับมือภัยพิบัติ
            </h1>
            <span className="hidden md:inline text-xs text-slate-400 whitespace-nowrap">
              · ส 5.1 ป.6/2
            </span>
          </div>

          {/* Time of Day Switcher (Morning / Day / Night) */}
          <div
            className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/80"
            role="group"
            aria-label="เลือกช่วงเวลา"
          >
            <button
              type="button"
              onClick={() => handleTimeChange('morning')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                timeOfDay === 'morning'
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sunrise className="w-3.5 h-3.5" />
              เช้า
            </button>
            <button
              type="button"
              onClick={() => handleTimeChange('day')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                timeOfDay === 'day'
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              กลางวัน
            </button>
            <button
              type="button"
              onClick={() => handleTimeChange('night')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                timeOfDay === 'night'
                  ? 'bg-indigo-900 text-amber-200 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              ค่ำ
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Mode & Mission Selector Bar */}
      <div className="bg-white/70 border-b border-slate-200/80">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* Mode Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => handleSwitchMode('mission')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  mode === 'mission'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Compass className="w-3.5 h-3.5 text-sky-600" />
                โหมดภารกิจ (3 ด่าน)
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode('sandbox')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  mode === 'sandbox'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Hammer className="w-3.5 h-3.5 text-amber-600" />
                โหมดสร้างแผนที่เอง
              </button>
            </div>

            {mode === 'mission' && (
              <div className="flex flex-wrap items-center gap-1.5">
                {MISSIONS.map((m, idx) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleSelectMission(idx)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                      activeMissionIdx === idx
                        ? 'border-sky-600 bg-sky-50 text-sky-800 font-semibold'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    ด่าน {m.number}: {m.title.split(': ')[1]}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Quick Actions */}
          <div className="flex items-center gap-2">
            {mode === 'sandbox' && (
              <button
                type="button"
                onClick={() => setIsShareModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Share2 className="w-3.5 h-3.5 text-sky-600" />
                ส่งรหัส / โหลดแผนที่เพื่อน
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                feedbackRef.current?.scrollIntoView({ behavior: 'smooth' })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <MapIcon className="w-3.5 h-3.5 text-slate-500" />
              ใบงานส่งครู
            </button>
          </div>
        </div>
      </div>

      {/* Main Two-Zone Interactive Stage */}
      <main className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5 flex flex-col gap-6 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left / Top Zone: 2.5D Isometric Stage */}
          <div className="lg:col-span-8">
            <IsometricMap
              grid={grid}
              timeOfDay={timeOfDay}
              disaster={currentDisaster}
              simulation={simulation}
              animationStep={animationStep}
              isSimulating={isSimulating}
              isTerrainEditMode={isTerrainEditMode}
              onTileClick={handleTileClick}
              onTileHover={setHoveredCell}
            />
          </div>

          {/* Right / Bottom Zone: Control & Concept Deck */}
          <div className="lg:col-span-4">
            <ControlPanel
              mode={mode}
              activeMission={activeMission}
              sandboxStep={sandboxStep}
              onSandboxStepChange={setSandboxStep}
              selectedTerrain={selectedTerrain}
              onSelectTerrain={setSelectedTerrain}
              selectedBuilding={selectedBuilding}
              onSelectBuilding={setSelectedBuilding}
              disaster={currentDisaster}
              onSelectDisaster={(d) => {
                setSandboxDisaster(d);
                setSimulation(null);
              }}
              grid={grid}
              hoveredCell={hoveredCell}
              isSimulating={isSimulating}
              onSimulate={handleSimulate}
              onReset={handleReset}
              onOpenShareModal={() => setIsShareModalOpen(true)}
            />
          </div>
        </div>

        {/* Analytical Feedback & Student Reflection Section */}
        <div ref={feedbackRef}>
          <FeedbackSection
            modeTitle={modeTitle}
            disaster={currentDisaster}
            timeOfDay={timeOfDay}
            grid={grid}
            simulation={simulation}
          />
        </div>
      </main>

      <ShareCodeModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        terrainGrid={currentTerrainMatrix}
        disaster={currentDisaster}
        onImportMap={handleImportMap}
      />
    </div>
  );
}
