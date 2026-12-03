import React, { useState } from 'react';
import {
  ACHIEVEMENTS,
  FORTRESS_HERO_BG,
  LEVELS,
  OSMAN_GHAZI_PORTRAIT,
} from '../data/gameData';
import type { GameSettings, GameState, LevelId } from '../types/game';
import { audio } from '../utils/audio';
import { AchievementsModal } from './AchievementsModal';
import { CommanderModal } from './CommanderModal';
import { CreditsModal } from './CreditsModal';
import { ImageWithFallback } from './ImageWithFallback';
import { ResearchModal } from './ResearchModal';
import { SettingsModal } from './SettingsModal';

interface MainMenuProps {
  state: GameState;
  onNavigateCampaign: () => void;
  onNavigateArmory: () => void;
  onStartOrResumeBattle: (levelId: LevelId, resume: boolean) => void;
  onTrainHero: () => void;
  onBuyResearch: (id: string) => void;
  onSaveSettings: (settings: GameSettings) => void;
  onResetSave: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  state,
  onNavigateCampaign,
  onNavigateArmory,
  onStartOrResumeBattle,
  onTrainHero,
  onBuyResearch,
  onSaveSettings,
  onResetSave,
}) => {
  const [activeModal, setActiveModal] = useState<
    null | 'settings' | 'credits' | 'commander' | 'research' | 'achievements'
  >(null);

  const highestId =
    state.unlockedLevels[state.unlockedLevels.length - 1] || 'karacahisa';
  const activeLvl = LEVELS[highestId] || LEVELS.karacahisa;
  const totalStars = Object.values(state.levelStars || {}).reduce(
    (sum, s) => sum + (s || 0),
    0
  );
  const auraPct = 12 + (state.hero.rank - 1) * 6;

  const hasSavedBattle = Boolean(
    state.savedBattle && state.savedBattle.levelId && LEVELS[state.savedBattle.levelId]
  );
  const savedLvl = hasSavedBattle
    ? LEVELS[state.savedBattle!.levelId]
    : activeLvl;

  const openModal = (
    modal: 'settings' | 'credits' | 'commander' | 'research' | 'achievements'
  ) => {
    audio.play('click');
    setActiveModal(modal);
  };

  return (
    <div className="relative min-h-screen w-full flex flex-col justify-between overflow-x-hidden bg-dark-surface">
      {/* Background Fortress Artwork + Scrim */}
      <ImageWithFallback
        src={FORTRESS_HERO_BG}
        alt="Medieval Ottoman mountain fortress at twilight"
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
        fallbackIcon="fort"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-dark-surface-dim/95 via-royal-blue-deep/80 to-dark-surface-dim/60 pointer-events-none" />

      {/* Top Imperial Bar */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-gutter-md md:px-gutter-xl pt-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm px-gutter-md py-gutter-xs rounded bg-dark-surface-container/90 border border-dark-outline-variant">
          <span className="material-symbols-outlined text-gold-bright">shield</span>
          <span className="font-label text-label-sm uppercase tracking-wider text-dark-on-surface whitespace-nowrap">
            Imperial Garrison • v2.0
          </span>
        </div>

        <nav aria-label="Quick navigation" className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => openModal('commander')}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-dark-surface-container/90 border border-dark-outline-variant hover:border-gold text-dark-on-surface transition-colors duration-state-change cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-gold">military_tech</span>
            <span className="font-label text-label-sm uppercase">Osman Ghazi</span>
          </button>

          <button
            type="button"
            onClick={() => openModal('research')}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-dark-surface-container/90 border border-dark-outline-variant hover:border-gold text-dark-on-surface transition-colors duration-state-change cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-gold">science</span>
            <span className="font-label text-label-sm uppercase">Research</span>
          </button>

          <button
            type="button"
            onClick={() => openModal('achievements')}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-dark-surface-container/90 border border-dark-outline-variant hover:border-gold text-dark-on-surface transition-colors duration-state-change cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-gold">emoji_events</span>
            <span className="font-label text-label-sm uppercase">Honors</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audio.play('click');
              onNavigateArmory();
            }}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-dark-surface-container/90 border border-dark-outline-variant hover:border-gold text-dark-on-surface transition-colors duration-state-change cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-gold">castle</span>
            <span className="font-label text-label-sm uppercase">Armory</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audio.play('click');
              onNavigateCampaign();
            }}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-dark-surface-container/90 border border-dark-outline-variant hover:border-gold text-dark-on-surface transition-colors duration-state-change cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-gold">map</span>
            <span className="font-label text-label-sm uppercase">Campaign</span>
          </button>
        </nav>
      </header>

      {/* Main Hero & Command Column */}
      <main className="relative z-10 w-full max-w-7xl mx-auto px-gutter-md md:px-gutter-xl py-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
        <section className="lg:col-span-7 flex flex-col gap-gutter-lg">
          {/* Crest & Title Lockup */}
          <div className="flex flex-col gap-gutter-md">
            <div className="inline-flex items-center gap-gutter-sm self-start px-gutter-md py-gutter-xs rounded-full bg-royal-blue border border-gold">
              <span
                className="material-symbols-outlined text-gold-bright"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                military_tech
              </span>
              <span className="font-label text-label-sm uppercase tracking-widest text-gold-bright">
                Ottoman Siege Strategy
              </span>
            </div>

            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-gold-bright drop-shadow-lg tracking-wider text-balance">
              GOKBORU: THE POWER
            </h1>

            <p className="font-body text-body-lg text-dark-on-surface max-w-prose text-pretty">
              Lead Osman Ghazi and five historic Anatolian bastions. Fortify mountain passes,
              command bronze bombards, and hold the frontier against relentless siege waves.
            </p>
          </div>

          {/* Primary Menu Buttons */}
          <div className="flex flex-col items-stretch gap-gutter-md max-w-sm">
            <button
              type="button"
              onClick={() => {
                audio.play('click');
                onNavigateCampaign();
              }}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded bg-gold text-dark-on-secondary border border-gold-bright shadow-xl hover:bg-gold-bright active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-bright transition-colors duration-state-change ease-state-change cursor-pointer"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                swords
              </span>
              <span className="font-label text-label-lg uppercase tracking-widest">
                Play Campaign
              </span>
            </button>

            <div className="grid grid-cols-2 gap-gutter-md w-full">
              <button
                type="button"
                onClick={() => openModal('settings')}
                className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-royal-blue text-dark-on-primary-container border border-gold hover:bg-dark-surface-container-high active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold transition-colors duration-state-change ease-state-change cursor-pointer"
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  tune
                </span>
                <span className="font-label text-label-lg uppercase">Settings</span>
              </button>

              <button
                type="button"
                onClick={() => openModal('credits')}
                className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-royal-blue text-dark-on-primary-container border border-gold hover:bg-dark-surface-container-high active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold transition-colors duration-state-change ease-state-change cursor-pointer"
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  history_edu
                </span>
                <span className="font-label text-label-lg uppercase">Credits</span>
              </button>
            </div>
          </div>
        </section>

        {/* Right Column: Hero Commander + Active Campaign Summary Plaque */}
        <aside className="lg:col-span-5 flex flex-col gap-gutter-md">
          {/* Osman Ghazi Commander Strip */}
          <div className="bg-dark-surface-container border border-gold rounded-lg p-gutter-md flex items-center justify-between gap-gutter-md shadow-xl">
            <div className="flex items-center gap-gutter-md">
              <ImageWithFallback
                src={OSMAN_GHAZI_PORTRAIT}
                alt="Osman Ghazi Hero Commander"
                className="w-16 h-16 rounded-lg object-cover border-2 border-gold-bright shrink-0"
                fallbackIcon="military_tech"
              />
              <div>
                <span className="font-label text-label-sm uppercase tracking-wider text-gold">
                  Hero Commander
                </span>
                <h2 className="font-headline text-headline-md text-gold-bright">
                  Osman Ghazi
                </h2>
                <p className="font-body text-body-md text-dark-on-surface-variant">
                  Rank {state.hero.rank} • +{auraPct}% Aura
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openModal('commander')}
              className="shrink-0 px-gutter-md py-gutter-xs rounded bg-royal-blue text-gold-bright border border-gold hover:bg-dark-surface-container-high font-label text-label-sm uppercase transition-colors cursor-pointer"
            >
              Profile
            </button>
          </div>

          {/* Active Frontier Plaque */}
          <article className="bg-dark-surface-container border border-gold rounded-lg overflow-hidden shadow-2xl flex flex-col">
            <header className="p-gutter-lg border-b border-dark-outline-variant bg-royal-blue flex items-center justify-between gap-gutter-md">
              <div>
                <h2 className="font-headline text-headline-md text-gold-bright">
                  Active Frontier
                </h2>
                <p className="font-body text-body-md text-dark-on-primary-container text-balance">
                  {activeLvl.name} • Ch. {activeLvl.roman}
                </p>
              </div>
              <span
                role="status"
                className="shrink-0 inline-flex items-center justify-center px-gutter-sm py-gutter-xs rounded-full bg-dark-surface-container text-gold-bright border border-gold tabular-nums"
              >
                <span className="font-mono text-label-sm">{totalStars} / 15</span>
              </span>
            </header>

            <div className="p-gutter-lg grid grid-cols-3 gap-gutter-md border-b border-dark-outline-variant">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm uppercase text-dark-on-surface-variant">
                  Treasury
                </span>
                <span className="font-mono text-mono-lg text-gold-bright tabular-nums">
                  {state.treasury.toLocaleString()}
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm uppercase text-dark-on-surface-variant">
                  Unlocked
                </span>
                <span className="font-mono text-mono-lg text-dark-on-surface tabular-nums">
                  {state.unlockedLevels.length} / 5
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm uppercase text-dark-on-surface-variant">
                  Honors
                </span>
                <span className="font-mono text-mono-lg text-dark-on-surface tabular-nums">
                  {state.achievements.length} / {ACHIEVEMENTS.length}
                </span>
              </div>
            </div>

            <footer className="p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
              <button
                type="button"
                onClick={() => {
                  audio.play('click');
                  onNavigateArmory();
                }}
                className="font-label text-label-lg text-gold-bright hover:underline inline-flex items-center gap-gutter-xs shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined">fort</span>
                <span>Armory</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  audio.play('horn');
                  onStartOrResumeBattle(
                    hasSavedBattle ? state.savedBattle!.levelId : activeLvl.id,
                    hasSavedBattle
                  );
                }}
                className="shrink-0 px-gutter-md py-gutter-sm rounded bg-gold text-dark-on-secondary border border-gold-bright hover:bg-gold-bright transition-colors duration-state-change cursor-pointer"
              >
                <span className="font-label text-label-lg uppercase">
                  {hasSavedBattle ? 'Resume Battle' : 'Start Battle'}
                </span>
              </button>
            </footer>
          </article>
        </aside>
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-gutter-md md:px-gutter-xl pb-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md text-dark-on-surface-variant">
        <span className="font-label text-label-sm">
          © 1288–1453 Imperial Tactical Archives • Gokboru Interactive
        </span>
        <span className="font-label text-label-sm text-gold">
          {hasSavedBattle
            ? `Saved Battle: ${savedLvl.name} (Wave ${state.savedBattle!.wave}/${savedLvl.waves})`
            : 'Ready to deploy to frontier'}
        </span>
      </footer>

      {/* Modals */}
      <SettingsModal
        open={activeModal === 'settings'}
        settings={state.settings}
        onClose={() => setActiveModal(null)}
        onSave={onSaveSettings}
        onResetSave={onResetSave}
      />

      <CreditsModal
        open={activeModal === 'credits'}
        onClose={() => setActiveModal(null)}
      />

      <CommanderModal
        open={activeModal === 'commander'}
        rank={state.hero.rank}
        treasury={state.treasury}
        onClose={() => setActiveModal(null)}
        onTrainHero={onTrainHero}
      />

      <ResearchModal
        open={activeModal === 'research'}
        treasury={state.treasury}
        unlockedResearch={state.research}
        onClose={() => setActiveModal(null)}
        onBuyResearch={onBuyResearch}
      />

      <AchievementsModal
        open={activeModal === 'achievements'}
        unlockedAchievements={state.achievements}
        onClose={() => setActiveModal(null)}
      />
    </div>
  );
};
