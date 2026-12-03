export type ScreenView = 'menu' | 'campaign' | 'armory' | 'battle';

export type LevelId = 'karacahisa' | 'yenisahar' | 'bursa' | 'iznik' | 'constantinople';
export type TowerId = 'karacahisa' | 'yenisahar' | 'bursa' | 'iznik' | 'constantinople';

export interface Point {
  x: number; // normalized 0..1000 canvas coordinate space
  y: number; // normalized 0..600 canvas coordinate space
}

export interface TowerSlot {
  id: string;
  x: number;
  y: number;
}

export interface LevelConfig {
  id: LevelId;
  order: number;
  roman: string;
  chapter: string;
  name: string;
  shortName: string;
  waves: number;
  startGold: number;
  fortressHp: number;
  bossName: string;
  intro: string;
  objective: string;
  dialogue: string;
  terrainPalette: {
    ground: string;
    groundAccent: string;
    road: string;
    roadEdge: string;
    water?: string;
    propColor: string;
  };
  mapCoords: { x: number; y: number }; // percentage on SVG campaign map
  path: Point[];
  slots: TowerSlot[];
}

export interface TowerTierStat {
  tier: 1 | 2 | 3;
  name: string;
  damage: number;
  range: number;
  fireRate: number; // shots per second
  upgradeCost: number; // cost to reach this tier (or build cost for tier 1)
  splashRadius?: number;
  slowFactor?: number;
  burnDps?: number;
}

export interface TowerDefinition {
  id: TowerId;
  name: string;
  shortName: string;
  role: string;
  icon: string;
  color: string;
  accentColor: string;
  projectileType: 'arrow' | 'bolt' | 'shockwave' | 'firebomb' | 'cannonball';
  description: string;
  specialty: string;
  buildCost: number;
  tiers: [TowerTierStat, TowerTierStat, TowerTierStat];
}

export interface ResearchNode {
  id: string;
  name: string;
  category: 'Archery' | 'Crossbow' | 'Fortification' | 'Siege' | 'Economy';
  cost: number;
  requires: string | null;
  desc: string;
}

export interface AchievementDef {
  id: string;
  name: string;
  desc: string;
  reward: number;
}

export interface GameSettings {
  sfxEnabled: boolean;
  sfxVolume: number;
  showRanges: boolean;
  autoWave: boolean;
}

export interface SavedTowerInstance {
  slotId: string;
  towerId: TowerId;
  tier: 1 | 2 | 3;
  targetPriority: 'first' | 'strongest' | 'closest';
  kills: number;
}

export interface SavedBattleState {
  levelId: LevelId;
  wave: number;
  gold: number;
  lives: number;
  maxLives: number;
  towers: SavedTowerInstance[];
  heroPos: Point;
  bannerCooldown: number;
  usedTowerTypes: TowerId[];
  timestamp: number;
}

export interface BattleReport {
  levelId: LevelId;
  victory: boolean;
  stars: number;
  wavesCleared: number;
  totalWaves: number;
  livesRemaining: number;
  maxLives: number;
  enemiesDefeated: number;
  goldEarned: number;
  newlyUnlockedAchievements: string[];
}

export interface GameState {
  treasury: number;
  selectedLevel: LevelId;
  unlockedLevels: LevelId[];
  completedLevels: LevelId[];
  levelStars: Partial<Record<LevelId, number>>;
  selectedTowers: TowerId[];
  research: string[];
  achievements: string[];
  hero: {
    rank: number;
    xp: number;
  };
  settings: GameSettings;
  savedBattle: SavedBattleState | null;
  lastBattleReport: BattleReport | null;
}
