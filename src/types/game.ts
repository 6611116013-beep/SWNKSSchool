export type TerrainType =
  | 'mountain'
  | 'foothill'
  | 'highland'
  | 'lowland'
  | 'river'
  | 'sea';

export type BuildingType =
  | 'none'
  | 'house'
  | 'shelter'
  | 'check_dam'
  | 'reforestation'
  | 'levee'
  | 'warning_tower'
  | 'solar_light';

export type DisasterType = 'landslide' | 'flood' | 'storm_surge';

export type TimeOfDay = 'morning' | 'day' | 'night';

export type GameMode = 'mission' | 'sandbox';

export interface GridCell {
  row: number;
  col: number;
  terrain: TerrainType;
  building: BuildingType;
  isStarter?: boolean;
}

export interface TerrainInfo {
  id: TerrainType;
  name: string;
  elevationMeters: number;
  elevationLabel: string;
  description: string;
  riskNote: string;
  topColor: string;
  leftColor: string;
  rightColor: string;
  heightPx: number;
}

export interface BuildingInfo {
  id: Exclude<BuildingType, 'none'>;
  category: 'community' | 'mitigation';
  name: string;
  shortName: string;
  description: string;
  bestTerrain: string;
  recommendedLimit?: number;
}

export interface DisasterInfo {
  id: DisasterType;
  name: string;
  shortName: string;
  description: string;
  originTerrain: string;
  keyMitigations: string[];
}

export interface MissionConfig {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  regionHint: string;
  disaster: DisasterType;
  brief: string;
  goalHouses: number;
  goalShelters: number;
  terrainGrid: TerrainType[][];
  starterBuildings: Array<{ row: number; col: number; building: BuildingType }>;
}

export interface BuildingOutcome {
  row: number;
  col: number;
  building: 'house' | 'shelter';
  safe: boolean;
  reasons: string[];
  hasWarningCoverage: boolean;
  hasLightCoverage: boolean;
  directHazard: boolean;
}

export interface SimulationStepCell {
  row: number;
  col: number;
  intensity: number; // 0 to 1
  step: number; // 0 to 5
  blockedBy?: BuildingType;
}

export interface SimulationResult {
  disaster: DisasterType;
  timeOfDay: TimeOfDay;
  score: number;
  gradeLabel: string;
  outcomes: BuildingOutcome[];
  hazardMap: Record<string, SimulationStepCell>; // key: "r,c"
  mitigationSavedCount: number;
  summaryPoints: Array<{
    type: 'positive' | 'warning' | 'danger';
    title: string;
    detail: string;
  }>;
  nightWarningTriggered: boolean;
  missingRequirements: string[];
}
