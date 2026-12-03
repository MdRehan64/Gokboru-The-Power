import type { GameState } from '../types/game';

export const STORAGE_KEY = 'gokboru_power_state_v1';

export function defaultState(): GameState {
  return {
    treasury: 300,
    selectedLevel: 'karacahisa',
    unlockedLevels: ['karacahisa'],
    completedLevels: [],
    levelStars: {},
    selectedTowers: ['karacahisa', 'yenisahar', 'bursa', 'iznik', 'constantinople'],
    research: [],
    achievements: [],
    hero: { rank: 1, xp: 0 },
    settings: {
      sfxEnabled: true,
      sfxVolume: 80,
      showRanges: true,
      autoWave: false,
    },
    savedBattle: null,
    lastBattleReport: null,
  };
}

let memoryFallback: GameState | null = null;

export function loadState(): GameState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GameState>;
      const base = defaultState();
      return {
        ...base,
        ...parsed,
        hero: { ...base.hero, ...(parsed.hero || {}) },
        settings: { ...base.settings, ...(parsed.settings || {}) },
        unlockedLevels:
          parsed.unlockedLevels && parsed.unlockedLevels.length > 0
            ? parsed.unlockedLevels
            : base.unlockedLevels,
        selectedTowers:
          parsed.selectedTowers && parsed.selectedTowers.length > 0
            ? parsed.selectedTowers
            : base.selectedTowers,
      };
    }
  } catch {
    // ignore storage errors
  }
  return memoryFallback ? { ...defaultState(), ...memoryFallback } : defaultState();
}

export function saveState(state: GameState): void {
  memoryFallback = state;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}
