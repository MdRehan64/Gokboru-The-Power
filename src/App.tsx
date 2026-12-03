import { useCallback, useState } from 'react';
import { Gameplay } from './components/Gameplay';
import { LevelSelection } from './components/LevelSelection';
import { MainMenu } from './components/MainMenu';
import { TowerSelection } from './components/TowerSelection';
import { ACHIEVEMENTS, LEVEL_ORDER, RESEARCH } from './data/gameData';
import type {
  BattleReport,
  GameSettings,
  GameState,
  LevelId,
  SavedBattleState,
  ScreenView,
  TowerId,
} from './types/game';
import { audio } from './utils/audio';
import { defaultState, loadState, saveState } from './utils/storage';

export default function App() {
  const [state, setState] = useState<GameState>(() => loadState());
  const [screen, setScreen] = useState<ScreenView>('menu');
  const [activeLevelId, setActiveLevelId] = useState<LevelId>(
    () => state.selectedLevel || 'karacahisa'
  );
  const [resumeBattle, setResumeBattle] = useState(false);

  const updateState = useCallback((updater: (prev: GameState) => GameState) => {
    setState((prev) => {
      const next = updater(prev);
      saveState(next);
      return next;
    });
  }, []);

  const handleTrainHero = useCallback(() => {
    updateState((prev) => {
      const cost = prev.hero.rank * 200;
      if (prev.hero.rank >= 5 || prev.treasury < cost) return prev;
      audio.play('upgrade');
      return {
        ...prev,
        treasury: prev.treasury - cost,
        hero: {
          ...prev.hero,
          rank: prev.hero.rank + 1,
        },
      };
    });
  }, [updateState]);

  const handleBuyResearch = useCallback(
    (researchId: string) => {
      const node = RESEARCH.find((r) => r.id === researchId);
      if (!node) return;
      updateState((prev) => {
        if (prev.research.includes(researchId) || prev.treasury < node.cost) {
          return prev;
        }
        if (node.requires && !prev.research.includes(node.requires)) {
          return prev;
        }
        audio.play('upgrade');
        return {
          ...prev,
          treasury: prev.treasury - node.cost,
          research: [...prev.research, researchId],
        };
      });
    },
    [updateState]
  );

  const handleSaveSettings = useCallback(
    (settings: GameSettings) => {
      audio.play('click');
      updateState((prev) => ({
        ...prev,
        settings,
      }));
    },
    [updateState]
  );

  const handleResetSave = useCallback(() => {
    const fresh = defaultState();
    saveState(fresh);
    setState(fresh);
  }, []);

  const handleToggleTower = useCallback(
    (towerId: TowerId) => {
      updateState((prev) => {
        const exists = prev.selectedTowers.includes(towerId);
        if (exists) {
          if (prev.selectedTowers.length <= 3) return prev;
          return {
            ...prev,
            selectedTowers: prev.selectedTowers.filter((id) => id !== towerId),
          };
        }
        return {
          ...prev,
          selectedTowers: [...prev.selectedTowers, towerId],
        };
      });
    },
    [updateState]
  );

  const handleDeployBattle = useCallback(
    (levelId: LevelId, resume: boolean) => {
      updateState((prev) => ({
        ...prev,
        selectedLevel: levelId,
      }));
      setActiveLevelId(levelId);
      setResumeBattle(resume);
      setScreen('battle');
    },
    [updateState]
  );

  const handleSaveAndExit = useCallback(
    (saved: SavedBattleState) => {
      updateState((prev) => ({
        ...prev,
        savedBattle: saved,
      }));
      setScreen('menu');
    },
    [updateState]
  );

  const handleBattleComplete = useCallback(
    (report: BattleReport, _upgradedMaxTier: boolean) => {
      updateState((prev) => {
        let achievementBonus = 0;
        const mergedAch = [...prev.achievements];
        for (const achId of report.newlyUnlockedAchievements) {
          if (!mergedAch.includes(achId)) {
            mergedAch.push(achId);
            const def = ACHIEVEMENTS.find((a) => a.id === achId);
            if (def) achievementBonus += def.reward;
          }
        }

        const unlockedLevels = [...prev.unlockedLevels];
        const completedLevels = [...prev.completedLevels];
        const levelStars = { ...prev.levelStars };

        if (report.victory) {
          if (!completedLevels.includes(report.levelId)) {
            completedLevels.push(report.levelId);
          }
          const prevStars = levelStars[report.levelId] || 0;
          levelStars[report.levelId] = Math.max(prevStars, report.stars);

          const curOrderIdx = LEVEL_ORDER.indexOf(report.levelId);
          if (curOrderIdx >= 0 && curOrderIdx + 1 < LEVEL_ORDER.length) {
            const nextId = LEVEL_ORDER[curOrderIdx + 1];
            if (!unlockedLevels.includes(nextId)) {
              unlockedLevels.push(nextId);
            }
          }
        }

        return {
          ...prev,
          treasury: prev.treasury + report.goldEarned + achievementBonus,
          unlockedLevels,
          completedLevels,
          levelStars,
          achievements: mergedAch,
          savedBattle: null,
          lastBattleReport: report,
        };
      });
    },
    [updateState]
  );

  const handleToggleSoundInBattle = useCallback(() => {
    updateState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        sfxEnabled: !prev.settings.sfxEnabled,
      },
    }));
  }, [updateState]);

  if (screen === 'campaign') {
    return (
      <LevelSelection
        state={state}
        onBack={() => setScreen('menu')}
        onNavigateArmory={() => setScreen('armory')}
        onDeployLevel={handleDeployBattle}
      />
    );
  }

  if (screen === 'armory') {
    return (
      <TowerSelection
        state={state}
        onBack={() => setScreen('menu')}
        onNavigateCampaign={() => setScreen('campaign')}
        onToggleTower={handleToggleTower}
      />
    );
  }

  if (screen === 'battle') {
    return (
      <Gameplay
        key={`${activeLevelId}-${resumeBattle ? 'resume' : 'fresh'}`}
        state={state}
        levelId={activeLevelId}
        resumeSaved={resumeBattle}
        onExitToMenu={() => setScreen('menu')}
        onSaveAndExit={handleSaveAndExit}
        onBattleComplete={handleBattleComplete}
        onNavigateLevel={(nextId) => {
          setActiveLevelId(nextId);
          setResumeBattle(false);
        }}
        onToggleSound={handleToggleSoundInBattle}
      />
    );
  }

  return (
    <MainMenu
      state={state}
      onNavigateCampaign={() => setScreen('campaign')}
      onNavigateArmory={() => setScreen('armory')}
      onStartOrResumeBattle={handleDeployBattle}
      onTrainHero={handleTrainHero}
      onBuyResearch={handleBuyResearch}
      onSaveSettings={handleSaveSettings}
      onResetSave={handleResetSave}
    />
  );
}
