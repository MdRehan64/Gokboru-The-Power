import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LEVELS, OSMAN_GHAZI_PORTRAIT, TOWER_ORDER, TOWERS } from '../data/gameData';
import type {
  BattleReport,
  GameState,
  LevelId,
  Point,
  SavedBattleState,
  SavedTowerInstance,
  TowerId,
} from '../types/game';
import { audio } from '../utils/audio';
import { ImageWithFallback } from './ImageWithFallback';

interface GameplayProps {
  state: GameState;
  levelId: LevelId;
  resumeSaved: boolean;
  onExitToMenu: () => void;
  onSaveAndExit: (saved: SavedBattleState) => void;
  onBattleComplete: (report: BattleReport, upgradedMaxTier: boolean) => void;
  onNavigateLevel: (levelId: LevelId) => void;
  onToggleSound: () => void;
}

type EnemyKind = 'raider' | 'cavalry' | 'legionary' | 'ram' | 'boss';

interface EnemyEntity {
  uid: number;
  kind: EnemyKind;
  name: string;
  x: number;
  y: number;
  waypointIndex: number;
  hp: number;
  maxHp: number;
  speed: number;
  reward: number;
  armor: number;
  radius: number;
  color: string;
  slowTimer: number;
  slowAmount: number;
  burnTimer: number;
  burnDps: number;
  distanceTraveled: number;
}

interface TowerEntity {
  slotId: string;
  towerId: TowerId;
  tier: 1 | 2 | 3;
  x: number;
  y: number;
  cooldown: number;
  angle: number;
  targetPriority: 'first' | 'strongest' | 'closest';
  kills: number;
  recoil: number;
}

interface ProjectileEntity {
  x: number;
  y: number;
  tx: number;
  ty: number;
  targetUid: number;
  type: 'arrow' | 'bolt' | 'firebomb' | 'cannonball' | 'hero';
  speed: number;
  damage: number;
  splashRadius: number;
  burnDps: number;
  sourceSlotId?: string;
}

interface VisualEffect {
  kind: 'ring' | 'explosion' | 'text' | 'slash';
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  text?: string;
  life: number;
  maxLife: number;
}

interface SpawnEntry {
  kind: EnemyKind;
  delay: number;
}

const CANVAS_W = 1000;
const CANVAS_H = 600;
const HERO_AURA_RADIUS = 155;
const HERO_ATTACK_RANGE = 115;
const BANNER_DURATION = 8;
const BANNER_COOLDOWN = 24;

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

function buildWaveQueue(levelOrder: number, waveNum: number, totalWaves: number): SpawnEntry[] {
  const queue: SpawnEntry[] = [];
  const count = 6 + waveNum * 2 + levelOrder;
  const isBossWave = waveNum === totalWaves;

  for (let i = 0; i < count; i++) {
    let kind: EnemyKind = 'raider';
    if (waveNum >= 2 && i % 4 === 2) kind = 'cavalry';
    if (waveNum >= 3 && i % 5 === 4) kind = 'legionary';
    if (waveNum >= 5 && i % 7 === 6) kind = 'ram';
    queue.push({ kind, delay: i === 0 ? 0.3 : Math.max(0.42, 0.95 - waveNum * 0.04) });
  }

  if (isBossWave) {
    queue.push({ kind: 'boss', delay: 1.5 });
  }
  return queue;
}

function createEnemy(
  uid: number,
  kind: EnemyKind,
  levelOrder: number,
  waveNum: number,
  bossName: string,
  startPoint: Point
): EnemyEntity {
  const scale = 1 + (levelOrder - 1) * 0.28 + (waveNum - 1) * 0.22;

  switch (kind) {
    case 'cavalry':
      return {
        uid,
        kind,
        name: 'Steppe Rider',
        x: startPoint.x,
        y: startPoint.y,
        waypointIndex: 1,
        hp: Math.round(62 * scale),
        maxHp: Math.round(62 * scale),
        speed: 108,
        reward: 14,
        armor: 0,
        radius: 12,
        color: '#D97706',
        slowTimer: 0,
        slowAmount: 0,
        burnTimer: 0,
        burnDps: 0,
        distanceTraveled: 0,
      };
    case 'legionary':
      return {
        uid,
        kind,
        name: 'Shield Legionary',
        x: startPoint.x,
        y: startPoint.y,
        waypointIndex: 1,
        hp: Math.round(145 * scale),
        maxHp: Math.round(145 * scale),
        speed: 54,
        reward: 20,
        armor: 0.22,
        radius: 14,
        color: '#64748B',
        slowTimer: 0,
        slowAmount: 0,
        burnTimer: 0,
        burnDps: 0,
        distanceTraveled: 0,
      };
    case 'ram':
      return {
        uid,
        kind,
        name: 'Siege Battering Ram',
        x: startPoint.x,
        y: startPoint.y,
        waypointIndex: 1,
        hp: Math.round(290 * scale),
        maxHp: Math.round(290 * scale),
        speed: 38,
        reward: 35,
        armor: 0.32,
        radius: 17,
        color: '#78350F',
        slowTimer: 0,
        slowAmount: 0,
        burnTimer: 0,
        burnDps: 0,
        distanceTraveled: 0,
      };
    case 'boss':
      return {
        uid,
        kind,
        name: bossName,
        x: startPoint.x,
        y: startPoint.y,
        waypointIndex: 1,
        hp: Math.round(920 * scale),
        maxHp: Math.round(920 * scale),
        speed: 42,
        reward: 160,
        armor: 0.28,
        radius: 22,
        color: '#BA1A1A',
        slowTimer: 0,
        slowAmount: 0,
        burnTimer: 0,
        burnDps: 0,
        distanceTraveled: 0,
      };
    default:
      return {
        uid,
        kind: 'raider',
        name: 'Frontier Raider',
        x: startPoint.x,
        y: startPoint.y,
        waypointIndex: 1,
        hp: Math.round(78 * scale),
        maxHp: Math.round(78 * scale),
        speed: 70,
        reward: 12,
        armor: 0.05,
        radius: 11,
        color: '#DC2626',
        slowTimer: 0,
        slowAmount: 0,
        burnTimer: 0,
        burnDps: 0,
        distanceTraveled: 0,
      };
  }
}

export const Gameplay: React.FC<GameplayProps> = ({
  state,
  levelId,
  resumeSaved,
  onExitToMenu,
  onSaveAndExit,
  onBattleComplete,
  onNavigateLevel,
  onToggleSound,
}) => {
  const level = LEVELS[levelId];
  const hasMint = state.research.includes('imperial_mint');
  const hasRamparts = state.research.includes('reinforced_ramparts');
  const initialMaxLives = level.fortressHp + (hasRamparts ? 5 : 0);
  const initialGold = level.startGold + (hasMint ? 60 : 0);

  const equippedTowers = useMemo(
    () =>
      state.selectedTowers.length >= 3
        ? state.selectedTowers
        : TOWER_ORDER,
    [state.selectedTowers]
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Mutable high-frequency simulation state inside ref for smooth 60fps loop
  const simRef = useRef<{
    wave: number;
    waveActive: boolean;
    spawnQueue: SpawnEntry[];
    spawnTimer: number;
    gold: number;
    lives: number;
    maxLives: number;
    enemiesDefeated: number;
    goldEarnedTotal: number;
    towers: TowerEntity[];
    enemies: EnemyEntity[];
    projectiles: ProjectileEntity[];
    effects: VisualEffect[];
    heroPos: Point;
    heroTarget: Point;
    heroCooldown: number;
    bannerTimer: number;
    bannerCooldown: number;
    nextUid: number;
    usedTowerTypes: Set<TowerId>;
    upgradedMaxTier: boolean;
    ended: boolean;
    autoWaveTimer: number;
  } | null>(null);

  // Initialize simulation ref once per level launch
  if (!simRef.current) {
    const saved =
      resumeSaved && state.savedBattle && state.savedBattle.levelId === levelId
        ? state.savedBattle
        : null;

    const initialHeroPos: Point = saved
      ? saved.heroPos
      : {
          x: level.path[level.path.length - 2]?.x ?? 720,
          y: level.path[level.path.length - 2]?.y ?? 280,
        };

    const initialTowers: TowerEntity[] = saved
      ? saved.towers.map((t) => {
          const slot = level.slots.find((s) => s.id === t.slotId);
          return {
            slotId: t.slotId,
            towerId: t.towerId,
            tier: t.tier,
            x: slot?.x ?? 200,
            y: slot?.y ?? 200,
            cooldown: 0,
            angle: 0,
            targetPriority: t.targetPriority,
            kills: t.kills,
            recoil: 0,
          };
        })
      : [];

    simRef.current = {
      wave: saved ? saved.wave : 0,
      waveActive: false,
      spawnQueue: [],
      spawnTimer: 0,
      gold: saved ? saved.gold : initialGold,
      lives: saved ? saved.lives : initialMaxLives,
      maxLives: saved ? saved.maxLives : initialMaxLives,
      enemiesDefeated: 0,
      goldEarnedTotal: 0,
      towers: initialTowers,
      enemies: [],
      projectiles: [],
      effects: [],
      heroPos: { ...initialHeroPos },
      heroTarget: { ...initialHeroPos },
      heroCooldown: 0,
      bannerTimer: 0,
      bannerCooldown: saved ? saved.bannerCooldown : 0,
      nextUid: 1,
      usedTowerTypes: new Set(saved ? saved.usedTowerTypes : []),
      upgradedMaxTier: initialTowers.some((t) => t.tier === 3),
      ended: false,
      autoWaveTimer: 0,
    };
  }

  // React UI mirror state (synced periodically / on interactions)
  const [hud, setHud] = useState({
    wave: simRef.current.wave,
    gold: simRef.current.gold,
    lives: simRef.current.lives,
    maxLives: simRef.current.maxLives,
    waveActive: simRef.current.waveActive,
    bannerTimer: simRef.current.bannerTimer,
    bannerCooldown: simRef.current.bannerCooldown,
    bossHp: null as { name: string; hp: number; maxHp: number } | null,
    towerCount: simRef.current.towers.length,
  });

  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [buildBrush, setBuildBrush] = useState<TowerId>(equippedTowers[0]);
  const [movingHeroMode, setMovingHeroMode] = useState(false);
  const [hoverSlotId, setHoverSlotId] = useState<string | null>(null);
  const [report, setReport] = useState<BattleReport | null>(null);
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const showRangesRef = useRef(state.settings.showRanges);
  showRangesRef.current = state.settings.showRanges;
  const autoWaveRef = useRef(state.settings.autoWave);
  autoWaveRef.current = state.settings.autoWave;

  const syncHud = useCallback(() => {
    const s = simRef.current;
    if (!s) return;
    const boss = s.enemies.find((e) => e.kind === 'boss');
    setHud({
      wave: s.wave,
      gold: s.gold,
      lives: s.lives,
      maxLives: s.maxLives,
      waveActive: s.waveActive,
      bannerTimer: s.bannerTimer,
      bannerCooldown: s.bannerCooldown,
      bossHp: boss ? { name: boss.name, hp: boss.hp, maxHp: boss.maxHp } : null,
      towerCount: s.towers.length,
    });
  }, []);

  const getTowerStats = useCallback(
    (tower: TowerEntity, bannerActive: boolean, inHeroAura: boolean) => {
      const def = TOWERS[tower.towerId];
      const base = def.tiers[tower.tier - 1];
      let damage = base.damage;
      let range = base.range;
      let fireRate = base.fireRate;
      let slowFactor = base.slowFactor || 0;
      const splashRadius = base.splashRadius || 0;
      const burnDps = base.burnDps || 0;

      // Research modifiers
      if (tower.towerId === 'karacahisa') {
        if (state.research.includes('composite_bows')) damage *= 1.15;
        if (state.research.includes('bodkin_arrows')) range *= 1.15;
      }
      if (tower.towerId === 'yenisahar' && state.research.includes('steel_windlass')) {
        fireRate *= 1.18;
      }
      if (tower.towerId === 'bursa' && state.research.includes('bursa_shields')) {
        damage *= 1.2;
        slowFactor = Math.min(0.65, slowFactor + 0.1);
      }
      if (
        (tower.towerId === 'iznik' || tower.towerId === 'constantinople') &&
        state.research.includes('refined_gunpowder')
      ) {
        damage *= 1.2;
      }

      // Osman Ghazi Leadership Aura
      if (inHeroAura) {
        const auraBonus = 0.12 + (state.hero.rank - 1) * 0.06;
        damage *= 1 + auraBonus;
      }

      // Gazi's Banner active rally
      if (bannerActive) {
        damage *= 1.25;
        fireRate *= 1.35;
      }

      return {
        damage: Math.round(damage),
        range: Math.round(range),
        fireRate,
        slowFactor,
        splashRadius,
        burnDps,
      };
    },
    [state.hero.rank, state.research]
  );

  const finishBattle = useCallback(
    (victory: boolean) => {
      const s = simRef.current;
      if (!s || s.ended) return;
      s.ended = true;

      let stars = 0;
      if (victory) {
        const ratio = s.lives / s.maxLives;
        stars = ratio >= 0.99 ? 3 : ratio >= 0.6 ? 2 : 1;
        audio.play('victory');
      } else {
        audio.play('defeat');
      }

      const treasuryBonus = victory
        ? 120 + level.order * 45 + stars * 40
        : Math.max(25, s.wave * 15);

      const newAchievements: string[] = [];
      const currentAch = state.achievements;
      if (victory) {
        if (!currentAch.includes('first_victory')) newAchievements.push('first_victory');
        if (s.lives >= s.maxLives && !currentAch.includes('fortress_guardian')) {
          newAchievements.push('fortress_guardian');
        }
        if (s.usedTowerTypes.size >= 3 && !currentAch.includes('master_strategist')) {
          newAchievements.push('master_strategist');
        }
        if (!currentAch.includes('boss_slayer')) newAchievements.push('boss_slayer');
        const nextCompleted = new Set([...state.completedLevels, levelId]);
        if (nextCompleted.size >= 5 && !currentAch.includes('campaign_conqueror')) {
          newAchievements.push('campaign_conqueror');
        }
      }
      if (s.upgradedMaxTier && !currentAch.includes('tower_master')) {
        newAchievements.push('tower_master');
      }

      const finalReport: BattleReport = {
        levelId,
        victory,
        stars,
        wavesCleared: victory ? level.waves : Math.max(0, s.wave - 1),
        totalWaves: level.waves,
        livesRemaining: Math.max(0, s.lives),
        maxLives: s.maxLives,
        enemiesDefeated: s.enemiesDefeated,
        goldEarned: treasuryBonus,
        newlyUnlockedAchievements: newAchievements,
      };

      setReport(finalReport);
      onBattleComplete(finalReport, s.upgradedMaxTier);
    },
    [level, levelId, onBattleComplete, state.achievements, state.completedLevels]
  );

  const startNextWave = useCallback(() => {
    const s = simRef.current;
    if (!s || s.ended || s.waveActive || s.wave >= level.waves) return;

    const nextWave = s.wave + 1;
    // Early wave bonus if wave > 1 and called promptly
    if (s.wave > 0) {
      s.gold += 20;
      s.effects.push({
        kind: 'text',
        x: 500,
        y: 80,
        radius: 0,
        maxRadius: 0,
        color: '#F0BF5C',
        text: '+20g Wave Call',
        life: 1.2,
        maxLife: 1.2,
      });
    }

    s.wave = nextWave;
    s.waveActive = true;
    s.spawnQueue = buildWaveQueue(level.order, nextWave, level.waves);
    s.spawnTimer = 0.25;
    s.autoWaveTimer = 0;
    audio.play('horn');
    syncHud();
  }, [level.order, level.waves, syncHud]);

  const triggerBanner = useCallback(() => {
    const s = simRef.current;
    if (!s || s.ended || s.bannerCooldown > 0) return;
    s.bannerTimer = BANNER_DURATION;
    s.bannerCooldown = BANNER_COOLDOWN;
    s.effects.push({
      kind: 'ring',
      x: s.heroPos.x,
      y: s.heroPos.y,
      radius: 15,
      maxRadius: 320,
      color: '#F0BF5C',
      life: 0.75,
      maxLife: 0.75,
    });
    s.effects.push({
      kind: 'text',
      x: s.heroPos.x,
      y: s.heroPos.y - 28,
      radius: 0,
      maxRadius: 0,
      color: '#F0BF5C',
      text: "GAZI'S BANNER!",
      life: 1.4,
      maxLife: 1.4,
    });
    audio.play('banner');
    syncHud();
  }, [syncHud]);

  const buildTowerOnSlot = useCallback(
    (slotId: string, towerId: TowerId) => {
      const s = simRef.current;
      if (!s || s.ended) return;
      const slot = level.slots.find((sl) => sl.id === slotId);
      if (!slot) return;
      if (s.towers.some((t) => t.slotId === slotId)) return;

      const def = TOWERS[towerId];
      if (s.gold < def.buildCost) return;

      s.gold -= def.buildCost;
      s.usedTowerTypes.add(towerId);
      s.towers.push({
        slotId,
        towerId,
        tier: 1,
        x: slot.x,
        y: slot.y,
        cooldown: 0.15,
        angle: 0,
        targetPriority: 'first',
        kills: 0,
        recoil: 0,
      });
      s.effects.push({
        kind: 'ring',
        x: slot.x,
        y: slot.y,
        radius: 10,
        maxRadius: 48,
        color: '#F0BF5C',
        life: 0.35,
        maxLife: 0.35,
      });
      audio.play('build');
      syncHud();
    },
    [level.slots, syncHud]
  );

  const upgradeSelectedTower = useCallback(() => {
    const s = simRef.current;
    if (!s || !selectedSlotId || s.ended) return;
    const tower = s.towers.find((t) => t.slotId === selectedSlotId);
    if (!tower || tower.tier >= 3) return;

    const nextTierIndex: 1 | 2 = tower.tier === 1 ? 1 : 2;
    const nextTierStat = TOWERS[tower.towerId].tiers[nextTierIndex];
    if (s.gold < nextTierStat.upgradeCost) return;

    s.gold -= nextTierStat.upgradeCost;
    tower.tier = (tower.tier + 1) as 2 | 3;
    if (tower.tier === 3) {
      s.upgradedMaxTier = true;
    }
    s.effects.push({
      kind: 'ring',
      x: tower.x,
      y: tower.y,
      radius: 12,
      maxRadius: 56,
      color: '#F0BF5C',
      life: 0.45,
      maxLife: 0.45,
    });
    audio.play('upgrade');
    syncHud();
  }, [selectedSlotId, syncHud]);

  const sellSelectedTower = useCallback(() => {
    const s = simRef.current;
    if (!s || !selectedSlotId || s.ended) return;
    const idx = s.towers.findIndex((t) => t.slotId === selectedSlotId);
    if (idx === -1) return;

    const tower = s.towers[idx];
    const tiers = TOWERS[tower.towerId].tiers;
    let totalInvested = 0;
    for (let i = 0; i < tower.tier; i++) totalInvested += tiers[i].upgradeCost;
    const refund = Math.round(totalInvested * 0.7);

    s.gold += refund;
    s.towers.splice(idx, 1);
    s.effects.push({
      kind: 'text',
      x: tower.x,
      y: tower.y - 16,
      radius: 0,
      maxRadius: 0,
      color: '#F0BF5C',
      text: `+${refund}g`,
      life: 0.9,
      maxLife: 0.9,
    });
    audio.play('sell');
    setSelectedSlotId(null);
    syncHud();
  }, [selectedSlotId, syncHud]);

  const cycleTargetPriority = useCallback(() => {
    const s = simRef.current;
    if (!s || !selectedSlotId) return;
    const tower = s.towers.find((t) => t.slotId === selectedSlotId);
    if (!tower) return;
    const order: Array<'first' | 'strongest' | 'closest'> = [
      'first',
      'strongest',
      'closest',
    ];
    const next = order[(order.indexOf(tower.targetPriority) + 1) % order.length];
    tower.targetPriority = next;
    audio.play('click');
    syncHud();
  }, [selectedSlotId, syncHud]);

  const handleSaveAndReturn = useCallback(() => {
    const s = simRef.current;
    if (!s) {
      onExitToMenu();
      return;
    }
    const savedTowers: SavedTowerInstance[] = s.towers.map((t) => ({
      slotId: t.slotId,
      towerId: t.towerId,
      tier: t.tier,
      targetPriority: t.targetPriority,
      kills: t.kills,
    }));
    const saved: SavedBattleState = {
      levelId,
      wave: s.waveActive ? Math.max(0, s.wave - 1) : s.wave,
      gold: s.gold,
      lives: s.lives,
      maxLives: s.maxLives,
      towers: savedTowers,
      heroPos: { ...s.heroPos },
      bannerCooldown: Math.round(s.bannerCooldown),
      usedTowerTypes: Array.from(s.usedTowerTypes),
      timestamp: Date.now(),
    };
    audio.play('click');
    onSaveAndExit(saved);
  }, [levelId, onExitToMenu, onSaveAndExit]);

  // Keyboard shortcuts (1-5 tower brush, Space call wave, B banner, P pause)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (report || showExitConfirm) return;
      if (e.key >= '1' && e.key <= '5') {
        const idx = Number(e.key) - 1;
        if (equippedTowers[idx]) {
          setBuildBrush(equippedTowers[idx]);
          setMovingHeroMode(false);
        }
      } else if (e.key === ' ') {
        e.preventDefault();
        startNextWave();
      } else if (e.key.toLowerCase() === 'b') {
        triggerBanner();
      } else if (e.key.toLowerCase() === 'p') {
        setPaused((p) => !p);
      } else if (e.key === 'Escape') {
        setMovingHeroMode(false);
        setSelectedSlotId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [equippedTowers, report, showExitConfirm, startNextWave, triggerBanner]);

  // Main 60FPS Simulation & Canvas Render Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudAccumulator = 0;

    const stepSimulation = (dt: number) => {
      const s = simRef.current;
      if (!s || s.ended) return;

      // Cooldowns & Banner
      if (s.bannerTimer > 0) s.bannerTimer = Math.max(0, s.bannerTimer - dt);
      if (s.bannerCooldown > 0) s.bannerCooldown = Math.max(0, s.bannerCooldown - dt);

      // Auto-wave countdown
      if (!s.waveActive && s.wave > 0 && s.wave < level.waves && autoWaveRef.current) {
        s.autoWaveTimer += dt;
        if (s.autoWaveTimer >= 2.8) {
          startNextWave();
        }
      }

      // Spawn enemies from wave queue
      if (s.waveActive && s.spawnQueue.length > 0) {
        s.spawnTimer -= dt;
        if (s.spawnTimer <= 0) {
          const entry = s.spawnQueue.shift()!;
          const enemy = createEnemy(
            s.nextUid++,
            entry.kind,
            level.order,
            s.wave,
            level.bossName,
            level.path[0]
          );
          s.enemies.push(enemy);
          s.spawnTimer = s.spawnQueue.length > 0 ? s.spawnQueue[0].delay : 0;
        }
      }

      // Move Hero Osman Ghazi
      const heroDist = dist(s.heroPos.x, s.heroPos.y, s.heroTarget.x, s.heroTarget.y);
      if (heroDist > 4) {
        const moveStep = Math.min(heroDist, 145 * dt);
        s.heroPos.x += ((s.heroTarget.x - s.heroPos.x) / heroDist) * moveStep;
        s.heroPos.y += ((s.heroTarget.y - s.heroPos.y) / heroDist) * moveStep;
      }

      // Hero attack
      s.heroCooldown = Math.max(0, s.heroCooldown - dt);
      if (s.heroCooldown <= 0 && s.enemies.length > 0) {
        const heroTargetEnemy = s.enemies.find(
          (e) => dist(s.heroPos.x, s.heroPos.y, e.x, e.y) <= HERO_ATTACK_RANGE
        );
        if (heroTargetEnemy) {
          const heroDmg = 22 + (state.hero.rank - 1) * 9;
          s.projectiles.push({
            x: s.heroPos.x,
            y: s.heroPos.y - 6,
            tx: heroTargetEnemy.x,
            ty: heroTargetEnemy.y,
            targetUid: heroTargetEnemy.uid,
            type: 'hero',
            speed: 440,
            damage: heroDmg,
            splashRadius: 0,
            burnDps: 0,
          });
          s.heroCooldown = 0.72;
        }
      }

      // Update enemies (status effects + movement)
      for (let i = s.enemies.length - 1; i >= 0; i--) {
        const e = s.enemies[i];

        if (e.slowTimer > 0) {
          e.slowTimer = Math.max(0, e.slowTimer - dt);
          if (e.slowTimer === 0) e.slowAmount = 0;
        }

        if (e.burnTimer > 0) {
          e.burnTimer = Math.max(0, e.burnTimer - dt);
          e.hp -= e.burnDps * dt;
        }

        if (e.hp <= 0) {
          const coinMult = hasMint ? 1.15 : 1;
          const reward = Math.round(e.reward * coinMult);
          s.gold += reward;
          s.goldEarnedTotal += reward;
          s.enemiesDefeated += 1;
          s.effects.push({
            kind: 'text',
            x: e.x,
            y: e.y - 12,
            radius: 0,
            maxRadius: 0,
            color: '#F0BF5C',
            text: `+${reward}g`,
            life: 0.75,
            maxLife: 0.75,
          });
          audio.play('coin');
          s.enemies.splice(i, 1);
          continue;
        }

        // Waypoint movement
        const targetWp = level.path[e.waypointIndex];
        if (!targetWp) {
          // Reached fortress gate
          const lifeCost = e.kind === 'boss' ? 8 : e.kind === 'ram' ? 3 : 1;
          s.lives = Math.max(0, s.lives - lifeCost);
          s.enemies.splice(i, 1);
          s.effects.push({
            kind: 'explosion',
            x: level.path[level.path.length - 1].x,
            y: level.path[level.path.length - 1].y,
            radius: 10,
            maxRadius: 48,
            color: '#BA1A1A',
            life: 0.45,
            maxLife: 0.45,
          });
          if (s.lives <= 0) {
            finishBattle(false);
            return;
          }
          continue;
        }

        const wpDist = dist(e.x, e.y, targetWp.x, targetWp.y);
        const effSpeed = e.speed * (1 - e.slowAmount);
        const moveAmt = effSpeed * dt;
        if (wpDist <= moveAmt) {
          e.x = targetWp.x;
          e.y = targetWp.y;
          e.distanceTraveled += wpDist;
          e.waypointIndex += 1;
        } else {
          e.x += ((targetWp.x - e.x) / wpDist) * moveAmt;
          e.y += ((targetWp.y - e.y) / wpDist) * moveAmt;
          e.distanceTraveled += moveAmt;
        }
      }

      // Tower targeting & firing
      const bannerActive = s.bannerTimer > 0;
      for (const tower of s.towers) {
        if (tower.recoil > 0) tower.recoil = Math.max(0, tower.recoil - dt * 4);
        tower.cooldown = Math.max(0, tower.cooldown - dt);
        if (tower.cooldown > 0) continue;

        const inAura =
          dist(tower.x, tower.y, s.heroPos.x, s.heroPos.y) <= HERO_AURA_RADIUS;
        const stats = getTowerStats(tower, bannerActive, inAura);

        const inRange = s.enemies.filter(
          (e) => dist(tower.x, tower.y, e.x, e.y) <= stats.range
        );
        if (inRange.length === 0) continue;

        // Bursa Rampart fires radial shockwave around itself
        if (tower.towerId === 'bursa') {
          for (const enemy of inRange) {
            const actualDmg = stats.damage * (1 - enemy.armor * 0.5);
            enemy.hp -= actualDmg;
            enemy.slowAmount = Math.max(enemy.slowAmount, stats.slowFactor);
            enemy.slowTimer = Math.max(enemy.slowTimer, 2.2);
            if (enemy.hp <= 0) tower.kills += 1;
          }
          s.effects.push({
            kind: 'ring',
            x: tower.x,
            y: tower.y,
            radius: 14,
            maxRadius: stats.range,
            color: '#F0BF5C',
            life: 0.4,
            maxLife: 0.4,
          });
          tower.cooldown = 1 / stats.fireRate;
          tower.recoil = 1;
          audio.play('shockwave');
          continue;
        }

        // Choose target according to priority
        let target = inRange[0];
        if (tower.targetPriority === 'first') {
          target = inRange.reduce((best, cur) =>
            cur.distanceTraveled > best.distanceTraveled ? cur : best
          );
        } else if (tower.targetPriority === 'strongest') {
          target = inRange.reduce((best, cur) => (cur.hp > best.hp ? cur : best));
        } else {
          target = inRange.reduce((best, cur) =>
            dist(tower.x, tower.y, cur.x, cur.y) <
            dist(tower.x, tower.y, best.x, best.y)
              ? cur
              : best
          );
        }

        tower.angle = Math.atan2(target.y - tower.y, target.x - tower.x);
        tower.cooldown = 1 / stats.fireRate;
        tower.recoil = 1;

        const projType =
          tower.towerId === 'karacahisa'
            ? 'arrow'
            : tower.towerId === 'yenisahar'
              ? 'bolt'
              : tower.towerId === 'iznik'
                ? 'firebomb'
                : 'cannonball';

        const projSpeed =
          projType === 'bolt'
            ? 560
            : projType === 'arrow'
              ? 460
              : projType === 'firebomb'
                ? 320
                : 290;

        s.projectiles.push({
          x: tower.x,
          y: tower.y,
          tx: target.x,
          ty: target.y,
          targetUid: target.uid,
          type: projType,
          speed: projSpeed,
          damage: stats.damage,
          splashRadius: stats.splashRadius,
          burnDps: stats.burnDps,
          sourceSlotId: tower.slotId,
        });
        audio.play(projType);
      }

      // Move projectiles & resolve impacts
      for (let i = s.projectiles.length - 1; i >= 0; i--) {
        const p = s.projectiles[i];
        const liveTarget = s.enemies.find((e) => e.uid === p.targetUid);
        if (liveTarget) {
          p.tx = liveTarget.x;
          p.ty = liveTarget.y;
        }

        const d = dist(p.x, p.y, p.tx, p.ty);
        const step = p.speed * dt;
        if (d <= step + 6) {
          // Impact!
          if (p.splashRadius > 0) {
            for (const enemy of s.enemies) {
              if (dist(p.tx, p.ty, enemy.x, enemy.y) <= p.splashRadius) {
                const dmg = p.damage * (1 - enemy.armor * 0.45);
                enemy.hp -= dmg;
                if (p.burnDps > 0) {
                  enemy.burnDps = Math.max(enemy.burnDps, p.burnDps);
                  enemy.burnTimer = 3.0;
                }
                if (enemy.hp <= 0 && p.sourceSlotId) {
                  const src = s.towers.find((t) => t.slotId === p.sourceSlotId);
                  if (src) src.kills += 1;
                }
              }
            }
            s.effects.push({
              kind: 'explosion',
              x: p.tx,
              y: p.ty,
              radius: 8,
              maxRadius: p.splashRadius,
              color: p.type === 'firebomb' ? '#FB923C' : '#F0BF5C',
              life: 0.35,
              maxLife: 0.35,
            });
          } else if (liveTarget) {
            const armorMit = p.type === 'bolt' ? liveTarget.armor * 0.25 : liveTarget.armor * 0.65;
            liveTarget.hp -= p.damage * (1 - armorMit);
            if (liveTarget.hp <= 0 && p.sourceSlotId) {
              const src = s.towers.find((t) => t.slotId === p.sourceSlotId);
              if (src) src.kills += 1;
            }
          }
          s.projectiles.splice(i, 1);
        } else {
          p.x += ((p.tx - p.x) / d) * step;
          p.y += ((p.ty - p.y) / d) * step;
        }
      }

      // Clean up enemies killed by projectiles/burn immediately
      for (let i = s.enemies.length - 1; i >= 0; i--) {
        const e = s.enemies[i];
        if (e.hp <= 0) {
          const coinMult = hasMint ? 1.15 : 1;
          const reward = Math.round(e.reward * coinMult);
          s.gold += reward;
          s.goldEarnedTotal += reward;
          s.enemiesDefeated += 1;
          s.effects.push({
            kind: 'text',
            x: e.x,
            y: e.y - 12,
            radius: 0,
            maxRadius: 0,
            color: '#F0BF5C',
            text: `+${reward}g`,
            life: 0.75,
            maxLife: 0.75,
          });
          audio.play('coin');
          s.enemies.splice(i, 1);
        }
      }

      // Update visual effects
      for (let i = s.effects.length - 1; i >= 0; i--) {
        const fx = s.effects[i];
        fx.life -= dt;
        if (fx.life <= 0) {
          s.effects.splice(i, 1);
        }
      }

      // Wave completion check
      if (s.waveActive && s.spawnQueue.length === 0 && s.enemies.length === 0) {
        s.waveActive = false;
        if (s.wave >= level.waves) {
          finishBattle(true);
          return;
        }
        // Wave clear bonus
        const waveBonus = 30 + s.wave * 8;
        s.gold += waveBonus;
        s.effects.push({
          kind: 'text',
          x: 500,
          y: 120,
          radius: 0,
          maxRadius: 0,
          color: '#81C784',
          text: `Wave ${s.wave} Cleared (+${waveBonus}g)`,
          life: 1.6,
          maxLife: 1.6,
        });
      }
    };

    const drawBattlefield = () => {
      const canvas = canvasRef.current;
      const s = simRef.current;
      if (!canvas || !s) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const pal = level.terrainPalette;

      // 1. Base ground
      ctx.fillStyle = pal.ground;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Subtle terrain contours
      ctx.fillStyle = pal.groundAccent;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.ellipse(
          140 + i * 160,
          (i % 2 === 0 ? 110 : 490) + (level.order * 13) % 40,
          120,
          55,
          0.2,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      // Lake / Sea accent on Chapters IV and V
      if (pal.water) {
        ctx.fillStyle = pal.water;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(CANVAS_W, 0);
        ctx.lineTo(CANVAS_W, 64);
        ctx.quadraticCurveTo(500, 96, 0, 56);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(181, 198, 243, 0.25)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 56);
        ctx.quadraticCurveTo(500, 96, CANVAS_W, 64);
        ctx.stroke();
      }

      // Tactical Grid Sub-lines
      ctx.strokeStyle = 'rgba(255,255,255,0.03)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < CANVAS_W; gx += 50) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, CANVAS_H);
        ctx.stroke();
      }
      for (let gy = 0; gy < CANVAS_H; gy += 50) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(CANVAS_W, gy);
        ctx.stroke();
      }

      // 2. Road (outer border then inner surface)
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = pal.roadEdge;
      ctx.lineWidth = 52;
      ctx.beginPath();
      level.path.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();

      ctx.strokeStyle = pal.road;
      ctx.lineWidth = 40;
      ctx.beginPath();
      level.path.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();

      // Road center dashed trail
      ctx.setLineDash([12, 16]);
      ctx.strokeStyle = 'rgba(240, 191, 92, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      level.path.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();
      ctx.setLineDash([]);

      // 3. Fortress Gate at path end
      const gate = level.path[level.path.length - 1];
      ctx.fillStyle = '#102347';
      ctx.strokeStyle = '#F0BF5C';
      ctx.lineWidth = 3;
      ctx.fillRect(gate.x - 24, gate.y - 36, 48, 72);
      ctx.strokeRect(gate.x - 24, gate.y - 36, 48, 72);
      ctx.fillStyle = '#C89B3C';
      ctx.fillRect(gate.x - 10, gate.y - 16, 20, 32);

      // Entry Marker
      const entry = level.path[0];
      ctx.fillStyle = '#BA1A1A';
      ctx.beginPath();
      ctx.arc(entry.x + 12, entry.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFB4AB';
      ctx.lineWidth = 2;
      ctx.stroke();

      // 4. Tower Build Pads & Towers
      const bannerActive = s.bannerTimer > 0;

      for (const slot of level.slots) {
        const built = s.towers.find((t) => t.slotId === slot.id);
        const isSelected = selectedSlotId === slot.id;
        const isHovered = hoverSlotId === slot.id;

        if (!built) {
          ctx.fillStyle = isHovered ? 'rgba(200, 155, 60, 0.28)' : 'rgba(23, 28, 36, 0.85)';
          ctx.strokeStyle = isSelected || isHovered ? '#F0BF5C' : '#575c68';
          ctx.lineWidth = isSelected || isHovered ? 2.5 : 1.5;
          ctx.beginPath();
          ctx.arc(slot.x, slot.y, 22, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = 'rgba(240, 191, 92, 0.65)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(slot.x - 6, slot.y);
          ctx.lineTo(slot.x + 6, slot.y);
          ctx.moveTo(slot.x, slot.y - 6);
          ctx.lineTo(slot.x, slot.y + 6);
          ctx.stroke();
        } else {
          const def = TOWERS[built.towerId];
          const inAura =
            dist(built.x, built.y, s.heroPos.x, s.heroPos.y) <= HERO_AURA_RADIUS;
          const stats = getTowerStats(built, bannerActive, inAura);

          // Range ring if selected or Show Ranges enabled
          if (isSelected || showRangesRef.current) {
            ctx.beginPath();
            ctx.arc(built.x, built.y, stats.range, 0, Math.PI * 2);
            ctx.fillStyle = isSelected
              ? 'rgba(240, 191, 92, 0.08)'
              : 'rgba(181, 198, 243, 0.03)';
            ctx.fill();
            ctx.strokeStyle = isSelected
              ? 'rgba(240, 191, 92, 0.55)'
              : 'rgba(181, 198, 243, 0.16)';
            ctx.lineWidth = isSelected ? 1.8 : 1;
            ctx.stroke();
          }

          // Stone base
          ctx.fillStyle = '#171C24';
          ctx.strokeStyle = isSelected ? '#F0BF5C' : '#C89B3C';
          ctx.lineWidth = isSelected ? 3 : 2;
          ctx.beginPath();
          ctx.arc(built.x, built.y, 24, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Colored Bastion Core
          ctx.fillStyle = def.color;
          ctx.beginPath();
          ctx.arc(built.x, built.y, 17, 0, Math.PI * 2);
          ctx.fill();

          // Rotating turret barrel / bow
          ctx.save();
          ctx.translate(built.x, built.y);
          ctx.rotate(built.angle);
          const kick = built.recoil * 4;
          ctx.fillStyle = def.accentColor;
          if (built.towerId === 'constantinople') {
            ctx.fillRect(2 - kick, -5, 22, 10);
          } else if (built.towerId === 'bursa') {
            ctx.strokeStyle = '#F0BF5C';
            ctx.lineWidth = 2.5;
            ctx.strokeRect(-9, -9, 18, 18);
          } else {
            ctx.fillRect(2 - kick, -2.5, 18, 5);
          }
          ctx.restore();

          // Leadership Aura golden glint
          if (inAura || bannerActive) {
            ctx.strokeStyle = '#F0BF5C';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(built.x, built.y, 27, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Tier Pips
          for (let p = 0; p < built.tier; p++) {
            ctx.fillStyle = '#F0BF5C';
            ctx.beginPath();
            ctx.arc(built.x - (built.tier - 1) * 5 + p * 10, built.y + 28, 3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 5. Osman Ghazi Hero Aura & Unit
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = bannerActive
        ? 'rgba(240, 191, 92, 0.75)'
        : 'rgba(200, 155, 60, 0.35)';
      ctx.lineWidth = bannerActive ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.arc(s.heroPos.x, s.heroPos.y, HERO_AURA_RADIUS, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Hero destination marker if moving
      if (dist(s.heroPos.x, s.heroPos.y, s.heroTarget.x, s.heroTarget.y) > 8) {
        ctx.strokeStyle = '#F0BF5C';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(s.heroTarget.x, s.heroTarget.y, 8, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Osman Ghazi token
      ctx.fillStyle = '#102347';
      ctx.strokeStyle = '#F0BF5C';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(s.heroPos.x, s.heroPos.y, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F0BF5C';
      ctx.font = '700 13px Alegreya, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('OG', s.heroPos.x, s.heroPos.y + 1);

      // 6. Enemies
      for (const e of s.enemies) {
        // Slow / Burn aura
        if (e.slowTimer > 0) {
          ctx.strokeStyle = '#64B5F6';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.radius + 4, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (e.burnTimer > 0) {
          ctx.strokeStyle = '#FB923C';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.radius + 2, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = e.color;
        ctx.strokeStyle = e.kind === 'boss' ? '#F0BF5C' : '#090E16';
        ctx.lineWidth = e.kind === 'boss' ? 3 : 2;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Boss crown mark
        if (e.kind === 'boss') {
          ctx.fillStyle = '#F0BF5C';
          ctx.font = '700 12px Recursive, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('★', e.x, e.y + 4);
        }

        // HP Bar
        const barW = e.kind === 'boss' ? 46 : 26;
        const barH = 4;
        const ratio = Math.max(0, e.hp / e.maxHp);
        ctx.fillStyle = '#090E16';
        ctx.fillRect(e.x - barW / 2, e.y - e.radius - 9, barW, barH);
        ctx.fillStyle = ratio > 0.5 ? '#4ADE80' : ratio > 0.25 ? '#FBBF24' : '#EF4444';
        ctx.fillRect(e.x - barW / 2, e.y - e.radius - 9, barW * ratio, barH);
      }

      // 7. Projectiles
      for (const p of s.projectiles) {
        ctx.fillStyle =
          p.type === 'arrow'
            ? '#81C784'
            : p.type === 'bolt'
              ? '#64B5F6'
              : p.type === 'firebomb'
                ? '#FB923C'
                : p.type === 'hero'
                  ? '#F0BF5C'
                  : '#E2E8F0';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.type === 'cannonball' ? 5.5 : 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // 8. Visual Effects
      for (const fx of s.effects) {
        const progress = 1 - fx.life / fx.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - progress);
        if (fx.kind === 'ring') {
          const r = fx.radius + (fx.maxRadius - fx.radius) * progress;
          ctx.strokeStyle = fx.color;
          ctx.lineWidth = 3 * (1 - progress) + 1;
          ctx.beginPath();
          ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
          ctx.stroke();
        } else if (fx.kind === 'explosion') {
          const r = fx.radius + (fx.maxRadius - fx.radius) * progress;
          ctx.fillStyle = fx.color;
          ctx.beginPath();
          ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
          ctx.fill();
        } else if (fx.kind === 'text' && fx.text) {
          ctx.fillStyle = fx.color;
          ctx.font = '700 13px "Spline Sans Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(fx.text, fx.x, fx.y - progress * 22);
        }
        ctx.restore();
      }
    };

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!pausedRef.current) {
        const dt = rawDt * speedRef.current;
        stepSimulation(dt);
        hudAccumulator += rawDt;
        if (hudAccumulator >= 0.12) {
          hudAccumulator = 0;
          syncHud();
        }
      }

      drawBattlefield();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    finishBattle,
    getTowerStats,
    hasMint,
    hoverSlotId,
    level,
    selectedSlotId,
    startNextWave,
    state.hero.rank,
    syncHud,
  ]);

  // Canvas pointer helpers
  const getCanvasPoint = (e: React.MouseEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_H,
    };
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const s = simRef.current;
    if (!s || s.ended) return;
    const pt = getCanvasPoint(e);

    if (movingHeroMode) {
      s.heroTarget = pt;
      setMovingHeroMode(false);
      audio.play('click');
      return;
    }

    // Check if clicked on a tower slot
    const hitSlot = level.slots.find((sl) => dist(pt.x, pt.y, sl.x, sl.y) <= 28);
    if (hitSlot) {
      const existing = s.towers.find((t) => t.slotId === hitSlot.id);
      if (existing) {
        setSelectedSlotId(hitSlot.id);
        audio.play('click');
      } else {
        setSelectedSlotId(hitSlot.id);
        buildTowerOnSlot(hitSlot.id, buildBrush);
      }
      return;
    }

    // Clicking hero selects hero move mode
    if (dist(pt.x, pt.y, s.heroPos.x, s.heroPos.y) <= 24) {
      setMovingHeroMode(true);
      audio.play('click');
      return;
    }

    setSelectedSlotId(null);
  };

  const handleCanvasContextMenu = (e: React.MouseEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const s = simRef.current;
    if (!s || s.ended) return;
    s.heroTarget = getCanvasPoint(e);
    setMovingHeroMode(false);
    audio.play('click');
  };

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);
    const hitSlot = level.slots.find((sl) => dist(pt.x, pt.y, sl.x, sl.y) <= 28);
    setHoverSlotId(hitSlot ? hitSlot.id : null);
  };

  const selectedTower =
    simRef.current?.towers.find((t) => t.slotId === selectedSlotId) || null;
  const selectedTowerDef = selectedTower ? TOWERS[selectedTower.towerId] : null;
  const selectedUpgradeCost =
    selectedTower && selectedTower.tier < 3 && selectedTowerDef
      ? selectedTowerDef.tiers[selectedTower.tier === 1 ? 1 : 2].upgradeCost
      : null;

  const currentLevelIdx = ['karacahisa', 'yenisahar', 'bursa', 'iznik', 'constantinople'].indexOf(
    levelId
  );
  const nextLevelId =
    currentLevelIdx >= 0 && currentLevelIdx < 4
      ? (['karacahisa', 'yenisahar', 'bursa', 'iznik', 'constantinople'][
          currentLevelIdx + 1
        ] as LevelId)
      : null;

  return (
    <div className="min-h-screen w-full bg-dark-surface text-dark-on-surface flex flex-col">
      {/* Top Tactical HUD */}
      <header className="w-full bg-royal-blue border-b border-gold px-gutter-md md:px-gutter-lg py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-md">
          <button
            type="button"
            onClick={() => {
              audio.play('click');
              setShowExitConfirm(true);
            }}
            className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded bg-dark-surface-container border border-dark-outline-variant hover:border-gold text-dark-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-gold text-lg">arrow_back</span>
            <span className="font-label text-label-sm uppercase">Command</span>
          </button>

          <div>
            <span className="font-label text-[11px] uppercase text-gold block">
              {level.chapter}
            </span>
            <h1 className="font-headline text-title-lg text-gold-bright leading-tight">
              {level.name}
            </h1>
          </div>
        </div>

        {/* Center Live Meters */}
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <div className="px-gutter-md py-gutter-xs rounded bg-dark-surface-container border border-dark-outline-variant flex items-center gap-gutter-xs">
            <span className="material-symbols-outlined text-danger text-lg">favorite</span>
            <span className="font-mono text-mono-md text-dark-on-surface tabular-nums">
              {hud.lives} / {hud.maxLives}
            </span>
          </div>

          <div className="px-gutter-md py-gutter-xs rounded bg-dark-surface-container border border-gold flex items-center gap-gutter-xs">
            <span className="material-symbols-outlined text-gold-bright text-lg">
              payments
            </span>
            <span className="font-mono text-mono-md text-gold-bright tabular-nums">
              {hud.gold}g
            </span>
          </div>

          <div className="px-gutter-md py-gutter-xs rounded bg-dark-surface-container border border-dark-outline-variant flex items-center gap-gutter-xs">
            <span className="material-symbols-outlined text-gold text-lg">swords</span>
            <span className="font-mono text-mono-md text-dark-on-surface tabular-nums">
              Wave {hud.wave} / {level.waves}
            </span>
          </div>
        </div>

        {/* Right Speed / Pause / Sound */}
        <div className="flex items-center gap-gutter-xs">
          <button
            type="button"
            onClick={() => {
              audio.play('click');
              setSpeed((sp) => (sp === 1 ? 2 : 1));
            }}
            className={`px-gutter-sm py-gutter-xs rounded border font-mono text-label-sm cursor-pointer ${
              speed === 2
                ? 'bg-gold text-dark-on-secondary border-gold-bright'
                : 'bg-dark-surface-container text-dark-on-surface border-dark-outline-variant hover:border-gold'
            }`}
          >
            {speed}x
          </button>

          <button
            type="button"
            onClick={() => {
              audio.play('click');
              setPaused((p) => !p);
            }}
            className="px-gutter-sm py-gutter-xs rounded bg-dark-surface-container border border-dark-outline-variant hover:border-gold text-dark-on-surface inline-flex items-center gap-1 cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">
              {paused ? 'play_arrow' : 'pause'}
            </span>
            <span className="font-label text-label-sm uppercase">
              {paused ? 'Resume' : 'Pause'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label="Toggle sound effects"
            className="p-gutter-xs rounded bg-dark-surface-container border border-dark-outline-variant hover:border-gold text-gold-bright cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">
              {state.settings.sfxEnabled ? 'volume_up' : 'volume_off'}
            </span>
          </button>
        </div>
      </header>

      {/* Boss Alert Banner if Boss is on field */}
      {hud.bossHp ? (
        <div className="w-full bg-dark-error-container/90 border-b border-danger px-gutter-lg py-1.5 flex items-center justify-center gap-gutter-md">
          <span className="font-label text-label-sm uppercase text-gold-bright">
            Boss Approaching: {hud.bossHp.name}
          </span>
          <div className="w-48 h-2.5 bg-dark-surface-dim rounded-full overflow-hidden border border-gold/50">
            <div
              className="h-full bg-danger transition-all"
              style={{
                width: `${Math.max(
                  0,
                  Math.round((hud.bossHp.hp / hud.bossHp.maxHp) * 100)
                )}%`,
              }}
            />
          </div>
          <span className="font-mono text-label-sm text-dark-on-surface tabular-nums">
            {Math.max(0, Math.round(hud.bossHp.hp))} HP
          </span>
        </div>
      ) : null}

      {/* Main Battlefield + Right Inspector */}
      <main className="flex-1 w-full max-w-[1400px] mx-auto p-gutter-md grid grid-cols-1 xl:grid-cols-12 gap-gutter-md items-start">
        {/* Battlefield Canvas */}
        <section className="xl:col-span-9 flex flex-col gap-gutter-sm">
          <div className="relative rounded-lg border-2 border-gold overflow-hidden bg-dark-surface-dim shadow-2xl">
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              onClick={handleCanvasClick}
              onContextMenu={handleCanvasContextMenu}
              onMouseMove={handleCanvasMove}
              className={`w-full aspect-[5/3] block ${
                movingHeroMode ? 'cursor-crosshair' : 'cursor-pointer'
              }`}
            />

            {paused && !report ? (
              <div className="absolute inset-0 bg-dark-surface-dim/75 flex flex-col items-center justify-center gap-gutter-md">
                <h2 className="font-display text-display-md text-gold-bright">
                  Battle Paused
                </h2>
                <div className="flex items-center gap-gutter-md">
                  <button
                    type="button"
                    onClick={() => setPaused(false)}
                    className="px-gutter-lg py-gutter-sm rounded bg-gold text-dark-on-secondary border border-gold-bright font-label text-label-lg uppercase cursor-pointer"
                  >
                    Resume Battle
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveAndReturn}
                    className="px-gutter-lg py-gutter-sm rounded bg-royal-blue text-gold-bright border border-gold font-label text-label-lg uppercase cursor-pointer"
                  >
                    Save &amp; Exit
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          {/* Bottom Build Palette & Wave Bar */}
          <div className="bg-dark-surface-container border border-gold rounded-lg p-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
            {/* Tower Build Brushes */}
            <div className="flex flex-wrap items-center gap-gutter-xs">
              {equippedTowers.map((tid, idx) => {
                const def = TOWERS[tid];
                const active = buildBrush === tid && !movingHeroMode;
                const affordable = hud.gold >= def.buildCost;
                return (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => {
                      audio.play('click');
                      setBuildBrush(tid);
                      setMovingHeroMode(false);
                    }}
                    className={`px-gutter-sm py-gutter-xs rounded border flex items-center gap-gutter-xs transition-colors cursor-pointer ${
                      active
                        ? 'bg-royal-blue border-gold-bright text-gold-bright'
                        : 'bg-dark-surface-container-low border-dark-outline-variant text-dark-on-surface hover:border-gold'
                    } ${!affordable ? 'opacity-60' : ''}`}
                  >
                    <span
                      className="w-6 h-6 rounded flex items-center justify-center text-white text-sm"
                      style={{ backgroundColor: def.color }}
                    >
                      <span className="material-symbols-outlined text-base">
                        {def.icon}
                      </span>
                    </span>
                    <div className="text-left">
                      <span className="font-label text-[11px] uppercase block leading-none">
                        [{idx + 1}] {def.shortName}
                      </span>
                      <span className="font-mono text-[11px] text-gold-bright tabular-nums">
                        {def.buildCost}g
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Call Wave & Hero Ability */}
            <div className="flex items-center gap-gutter-sm ml-auto">
              <button
                type="button"
                onClick={startNextWave}
                disabled={hud.waveActive || hud.wave >= level.waves}
                className={`px-gutter-md py-gutter-sm rounded border font-label text-label-sm uppercase inline-flex items-center gap-gutter-xs transition-colors ${
                  hud.waveActive || hud.wave >= level.waves
                    ? 'bg-dark-surface-container-high border-dark-outline-variant text-dark-outline cursor-not-allowed'
                    : 'bg-gold border-gold-bright text-dark-on-secondary hover:bg-gold-bright cursor-pointer'
                }`}
              >
                <span className="material-symbols-outlined text-lg">campaign</span>
                <span>
                  {hud.wave === 0
                    ? 'Start Wave 1'
                    : hud.wave >= level.waves
                      ? 'Final Wave'
                      : hud.waveActive
                        ? `Wave ${hud.wave} Active`
                        : `Call Wave ${hud.wave + 1}`}
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* Right Column: Hero Command + Selected Bastion Inspector */}
        <aside className="xl:col-span-3 flex flex-col gap-gutter-md">
          {/* Osman Ghazi Tactical Control */}
          <div className="bg-dark-surface-container border border-gold rounded-lg p-gutter-md flex flex-col gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <ImageWithFallback
                src={OSMAN_GHAZI_PORTRAIT}
                alt="Osman Ghazi"
                className="w-12 h-12 rounded-lg object-cover border border-gold-bright shrink-0"
                fallbackIcon="military_tech"
              />
              <div>
                <span className="font-label text-[11px] uppercase text-gold block">
                  Commander • Rank {state.hero.rank}
                </span>
                <h2 className="font-headline text-title-lg text-gold-bright">
                  Osman Ghazi
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-gutter-xs">
              <button
                type="button"
                onClick={() => {
                  audio.play('click');
                  setMovingHeroMode((m) => !m);
                }}
                className={`px-gutter-sm py-gutter-xs rounded border font-label text-label-sm uppercase cursor-pointer ${
                  movingHeroMode
                    ? 'bg-gold text-dark-on-secondary border-gold-bright'
                    : 'bg-royal-blue text-dark-on-primary-container border-gold hover:bg-dark-surface-container-high'
                }`}
              >
                {movingHeroMode ? 'Click Map...' : 'Move Hero'}
              </button>

              <button
                type="button"
                disabled={hud.bannerCooldown > 0}
                onClick={triggerBanner}
                className={`px-gutter-sm py-gutter-xs rounded border font-label text-label-sm uppercase tabular-nums ${
                  hud.bannerTimer > 0
                    ? 'bg-success text-on-success border-gold-bright'
                    : hud.bannerCooldown > 0
                      ? 'bg-dark-surface-container-high text-dark-outline border-dark-outline-variant cursor-not-allowed'
                      : 'bg-gold text-dark-on-secondary border-gold-bright hover:bg-gold-bright cursor-pointer'
                }`}
              >
                {hud.bannerTimer > 0
                  ? `Rally ${Math.ceil(hud.bannerTimer)}s`
                  : hud.bannerCooldown > 0
                    ? `Banner ${Math.ceil(hud.bannerCooldown)}s`
                    : "Gazi's Banner"}
              </button>
            </div>
            <p className="font-body text-[12px] text-dark-on-surface-variant">
              Tip: Right-click anywhere on the map to reposition Osman Ghazi and extend his +
              {12 + (state.hero.rank - 1) * 6}% damage aura.
            </p>
          </div>

          {/* Selected Tower or Empty Slot Inspector */}
          <div className="bg-dark-surface-container border border-gold rounded-lg p-gutter-md flex flex-col gap-gutter-sm">
            {selectedTower && selectedTowerDef ? (
              <>
                <div className="flex items-center justify-between border-b border-dark-outline-variant pb-gutter-xs">
                  <div>
                    <span className="font-label text-[11px] uppercase text-gold block">
                      Tier {selectedTower.tier} Bastion
                    </span>
                    <h3 className="font-headline text-title-md text-gold-bright">
                      {selectedTowerDef.tiers[selectedTower.tier - 1].name}
                    </h3>
                  </div>
                  <span className="font-mono text-label-sm text-dark-on-surface-variant tabular-nums">
                    {selectedTower.kills} Kills
                  </span>
                </div>

                {(() => {
                  const s = simRef.current!;
                  const inAura =
                    dist(
                      selectedTower.x,
                      selectedTower.y,
                      s.heroPos.x,
                      s.heroPos.y
                    ) <= HERO_AURA_RADIUS;
                  const stats = getTowerStats(
                    selectedTower,
                    s.bannerTimer > 0,
                    inAura
                  );
                  return (
                    <div className="grid grid-cols-3 gap-gutter-xs font-mono text-[12px] tabular-nums">
                      <div className="p-gutter-xs rounded bg-dark-surface-container-low">
                        <span className="text-dark-on-surface-variant block">DMG</span>
                        <span className="text-gold-bright">{stats.damage}</span>
                      </div>
                      <div className="p-gutter-xs rounded bg-dark-surface-container-low">
                        <span className="text-dark-on-surface-variant block">RNG</span>
                        <span className="text-dark-on-surface">{stats.range}</span>
                      </div>
                      <div className="p-gutter-xs rounded bg-dark-surface-container-low">
                        <span className="text-dark-on-surface-variant block">SPD</span>
                        <span className="text-dark-on-surface">
                          {stats.fireRate.toFixed(1)}/s
                        </span>
                      </div>
                    </div>
                  );
                })()}

                <div className="flex flex-col gap-gutter-xs pt-gutter-xs">
                  {selectedUpgradeCost !== null ? (
                    <button
                      type="button"
                      disabled={hud.gold < selectedUpgradeCost}
                      onClick={upgradeSelectedTower}
                      className={`w-full py-gutter-xs px-gutter-sm rounded border font-label text-label-sm uppercase ${
                        hud.gold >= selectedUpgradeCost
                          ? 'bg-gold text-dark-on-secondary border-gold-bright hover:bg-gold-bright cursor-pointer'
                          : 'bg-dark-surface-container-high text-dark-outline border-dark-outline-variant cursor-not-allowed'
                      }`}
                    >
                      Upgrade Tier {selectedTower.tier + 1} ({selectedUpgradeCost}g)
                    </button>
                  ) : (
                    <span className="w-full py-gutter-xs px-gutter-sm rounded bg-success/30 border border-success text-center font-label text-label-sm uppercase text-gold-bright">
                      Max Tier III Reached
                    </span>
                  )}

                  <div className="grid grid-cols-2 gap-gutter-xs">
                    <button
                      type="button"
                      onClick={cycleTargetPriority}
                      className="py-gutter-xs px-gutter-sm rounded bg-royal-blue border border-gold text-dark-on-primary-container font-label text-[11px] uppercase cursor-pointer"
                    >
                      Aim: {selectedTower.targetPriority}
                    </button>

                    <button
                      type="button"
                      onClick={sellSelectedTower}
                      className="py-gutter-xs px-gutter-sm rounded bg-danger/85 text-on-danger font-label text-[11px] uppercase hover:opacity-90 cursor-pointer"
                    >
                      Sell (70%)
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm uppercase text-gold">
                  Tactical Orders
                </span>
                <p className="font-body text-body-md text-dark-on-surface-variant">
                  Select a bastion brush below, then click any stone pad on the map to build{' '}
                  <span className="text-gold-bright font-semibold">
                    {TOWERS[buildBrush].name}
                  </span>{' '}
                  ({TOWERS[buildBrush].buildCost}g).
                </p>
                <p className="font-body text-[12px] text-dark-on-surface-variant">
                  Click an existing tower to upgrade up to Tier III or adjust targeting.
                </p>
              </div>
            )}
          </div>
        </aside>
      </main>

      {/* Exit / Save Confirm Modal */}
      {showExitConfirm ? (
        <div className="fixed inset-0 z-50 bg-dark-surface-dim/80 flex items-center justify-center p-gutter-md">
          <div className="bg-dark-surface-container border border-gold rounded-lg max-w-md w-full overflow-hidden shadow-2xl">
            <header className="p-gutter-lg bg-royal-blue border-b border-dark-outline-variant">
              <h2 className="font-headline text-headline-md text-gold-bright">
                Leave Battlefield?
              </h2>
              <p className="font-body text-body-md text-dark-on-primary-container">
                You may suspend your garrison and resume this battle later.
              </p>
            </header>
            <div className="p-gutter-lg flex flex-wrap items-center justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="px-gutter-md py-gutter-sm rounded bg-dark-surface-container-high text-dark-on-surface font-label text-label-sm uppercase cursor-pointer"
              >
                Continue Battle
              </button>
              <button
                type="button"
                onClick={handleSaveAndReturn}
                className="px-gutter-md py-gutter-sm rounded bg-gold text-dark-on-secondary border border-gold-bright font-label text-label-sm uppercase cursor-pointer"
              >
                Save &amp; Main Menu
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Victory / Defeat Battle Report Modal */}
      {report ? (
        <div className="fixed inset-0 z-50 bg-dark-surface-dim/85 flex items-center justify-center p-gutter-md">
          <div className="bg-dark-surface-container border-2 border-gold rounded-lg max-w-lg w-full overflow-hidden shadow-2xl">
            <header
              className={`p-gutter-lg border-b border-dark-outline-variant ${
                report.victory ? 'bg-royal-blue' : 'bg-dark-error-container'
              } flex items-center justify-between`}
            >
              <div>
                <span className="font-label text-label-sm uppercase text-gold">
                  {level.chapter}
                </span>
                <h2 className="font-display text-display-md text-gold-bright">
                  {report.victory ? 'Glorious Victory!' : 'Fortress Breached'}
                </h2>
              </div>
              <div className="flex items-center gap-1 text-gold-bright">
                {[1, 2, 3].map((n) => (
                  <span
                    key={n}
                    className="material-symbols-outlined text-3xl"
                    style={{
                      fontVariationSettings:
                        n <= report.stars ? "'FILL' 1" : "'FILL' 0",
                    }}
                  >
                    star
                  </span>
                ))}
              </div>
            </header>

            <div className="p-gutter-lg flex flex-col gap-gutter-md">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm font-mono tabular-nums">
                <div className="p-gutter-sm rounded bg-dark-surface-container-low border border-dark-outline-variant">
                  <span className="font-label text-[11px] uppercase text-dark-on-surface-variant block">
                    Waves
                  </span>
                  <span className="text-mono-lg text-dark-on-surface">
                    {report.wavesCleared}/{report.totalWaves}
                  </span>
                </div>
                <div className="p-gutter-sm rounded bg-dark-surface-container-low border border-dark-outline-variant">
                  <span className="font-label text-[11px] uppercase text-dark-on-surface-variant block">
                    Integrity
                  </span>
                  <span className="text-mono-lg text-dark-on-surface">
                    {report.livesRemaining}/{report.maxLives}
                  </span>
                </div>
                <div className="p-gutter-sm rounded bg-dark-surface-container-low border border-dark-outline-variant">
                  <span className="font-label text-[11px] uppercase text-dark-on-surface-variant block">
                    Slain
                  </span>
                  <span className="text-mono-lg text-dark-on-surface">
                    {report.enemiesDefeated}
                  </span>
                </div>
                <div className="p-gutter-sm rounded bg-dark-surface-container-low border border-dark-outline-variant">
                  <span className="font-label text-[11px] uppercase text-dark-on-surface-variant block">
                    Treasury
                  </span>
                  <span className="text-mono-lg text-gold-bright">
                    +{report.goldEarned}g
                  </span>
                </div>
              </div>

              {report.newlyUnlockedAchievements.length > 0 ? (
                <div className="p-gutter-md rounded bg-royal-blue/50 border border-gold">
                  <span className="font-label text-label-sm uppercase text-gold-bright block mb-1">
                    Imperial Honors Unlocked!
                  </span>
                  <p className="font-body text-body-md text-dark-on-surface">
                    {report.newlyUnlockedAchievements.length} new honor(s) added to your
                    chronicles with Treasury gold rewards.
                  </p>
                </div>
              ) : null}
            </div>

            <footer className="p-gutter-lg pt-0 flex flex-wrap items-center justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => {
                  audio.play('click');
                  onExitToMenu();
                }}
                className="px-gutter-md py-gutter-sm rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-label text-label-sm uppercase cursor-pointer"
              >
                Main Menu
              </button>

              <button
                type="button"
                onClick={() => {
                  audio.play('horn');
                  simRef.current = null;
                  setReport(null);
                  setSelectedSlotId(null);
                  setPaused(false);
                }}
                className="px-gutter-md py-gutter-sm rounded bg-royal-blue border border-gold text-gold-bright font-label text-label-sm uppercase cursor-pointer"
              >
                Replay Chapter
              </button>

              {report.victory && nextLevelId ? (
                <button
                  type="button"
                  onClick={() => {
                    audio.play('horn');
                    simRef.current = null;
                    setReport(null);
                    setSelectedSlotId(null);
                    setPaused(false);
                    onNavigateLevel(nextLevelId);
                  }}
                  className="px-gutter-lg py-gutter-sm rounded bg-gold border border-gold-bright text-dark-on-secondary font-label text-label-sm uppercase cursor-pointer"
                >
                  Next Chapter
                </button>
              ) : null}
            </footer>
          </div>
        </div>
      ) : null}
    </div>
  );
};
