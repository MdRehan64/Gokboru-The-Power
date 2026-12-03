import React, { useState } from 'react';
import { FORTRESS_HERO_BG, LEVEL_ORDER, LEVELS } from '../data/gameData';
import type { GameState, LevelId } from '../types/game';
import { audio } from '../utils/audio';
import { ImageWithFallback } from './ImageWithFallback';

interface LevelSelectionProps {
  state: GameState;
  onBack: () => void;
  onNavigateArmory: () => void;
  onDeployLevel: (levelId: LevelId, resume: boolean) => void;
}

export const LevelSelection: React.FC<LevelSelectionProps> = ({
  state,
  onBack,
  onNavigateArmory,
  onDeployLevel,
}) => {
  const [selectedId, setSelectedId] = useState<LevelId>(
    state.selectedLevel && LEVELS[state.selectedLevel]
      ? state.selectedLevel
      : 'karacahisa'
  );

  const selectedLevel = LEVELS[selectedId];
  const isUnlocked = state.unlockedLevels.includes(selectedId);
  const stars = state.levelStars[selectedId] || 0;
  const totalStars = Object.values(state.levelStars || {}).reduce(
    (sum, s) => sum + (s || 0),
    0
  );
  const hasMint = state.research.includes('imperial_mint');
  const hasRamparts = state.research.includes('reinforced_ramparts');
  const effectiveStartGold = selectedLevel.startGold + (hasMint ? 60 : 0);
  const effectiveHp = selectedLevel.fortressHp + (hasRamparts ? 5 : 0);

  const hasSavedForThis =
    state.savedBattle && state.savedBattle.levelId === selectedId;

  return (
    <div className="relative min-h-screen w-full flex flex-col justify-between overflow-x-hidden bg-dark-surface">
      <ImageWithFallback
        src={FORTRESS_HERO_BG}
        alt="Anatolian frontier backdrop"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-20 pointer-events-none"
        fallbackIcon="map"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-dark-surface-dim/95 via-royal-blue-deep/75 to-dark-surface/95 pointer-events-none" />

      {/* Top Navigation Bar */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-gutter-md md:px-gutter-xl pt-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <button
            type="button"
            onClick={() => {
              audio.play('click');
              onBack();
            }}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-dark-surface-container/90 border border-dark-outline-variant hover:border-gold text-dark-on-surface transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-gold">arrow_back</span>
            <span className="font-label text-label-sm uppercase">Main Menu</span>
          </button>

          <div>
            <h1 className="font-headline text-headline-md md:text-headline-lg text-gold-bright">
              Anatolian Campaign
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <div className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-dark-surface-container border border-dark-outline-variant">
            <span
              className="material-symbols-outlined text-gold-bright"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              star
            </span>
            <span className="font-mono text-label-sm text-gold-bright tabular-nums">
              {totalStars} / 15
            </span>
          </div>

          <div className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-dark-surface-container border border-dark-outline-variant">
            <span className="material-symbols-outlined text-gold">payments</span>
            <span className="font-mono text-label-sm text-dark-on-surface tabular-nums">
              {state.treasury.toLocaleString()}g
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              audio.play('click');
              onNavigateArmory();
            }}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-royal-blue border border-gold hover:bg-dark-surface-container-high text-gold-bright transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined">castle</span>
            <span className="font-label text-label-sm uppercase">Armory</span>
          </button>
        </div>
      </header>

      {/* Main Campaign Grid */}
      <main className="relative z-10 w-full max-w-7xl mx-auto px-gutter-md md:px-gutter-xl py-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start flex-1">
        {/* Left: Cartographic Strategic Map */}
        <section className="lg:col-span-7 flex flex-col gap-gutter-md">
          <div className="relative bg-dark-surface-container border border-gold rounded-lg overflow-hidden shadow-2xl">
            <div className="px-gutter-lg py-gutter-sm bg-royal-blue border-b border-dark-outline-variant flex items-center justify-between">
              <span className="font-label text-label-sm uppercase tracking-wider text-gold-bright">
                Western Anatolian &amp; Marmara Theater (1288–1453)
              </span>
              <span className="font-mono text-label-sm text-dark-on-primary-container tabular-nums">
                {state.unlockedLevels.length} / 5 Unlocked
              </span>
            </div>

            {/* Interactive SVG Map */}
            <div className="relative aspect-[16/10] w-full bg-[#131a24] select-none overflow-hidden">
              <svg
                viewBox="0 0 800 500"
                className="w-full h-full"
                aria-label="Anatolian campaign map"
              >
                <defs>
                  <radialGradient id="mapGlow" cx="50%" cy="50%" r="70%">
                    <stop offset="0%" stopColor="#1e2d42" />
                    <stop offset="100%" stopColor="#0d131c" />
                  </radialGradient>
                  <pattern
                    id="gridLines"
                    width="40"
                    height="40"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 40 0 L 0 0 0 40"
                      fill="none"
                      stroke="#253247"
                      strokeWidth="0.6"
                      opacity="0.5"
                    />
                  </pattern>
                </defs>

                {/* Base Parchment/Slate Sea & Grid */}
                <rect width="800" height="500" fill="url(#mapGlow)" />
                <rect width="800" height="500" fill="url(#gridLines)" />

                {/* Sea of Marmara & Bosphorus water mass */}
                <path
                  d="M 0,140 C 120,130 220,170 330,155 C 440,140 530,90 610,105 C 670,115 710,80 760,40 L 800,40 L 800,0 L 0,0 Z"
                  fill="#0b192c"
                  stroke="#274060"
                  strokeWidth="1.5"
                />
                {/* Lake Iznik */}
                <ellipse
                  cx="555"
                  cy="205"
                  rx="48"
                  ry="20"
                  fill="#0d223b"
                  stroke="#2b486b"
                  strokeWidth="1.5"
                />
                <text
                  x="555"
                  y="209"
                  textAnchor="middle"
                  fill="#5e82ab"
                  fontSize="10"
                  fontFamily="Recursive, sans-serif"
                >
                  Lake Iznik
                </text>
                <text
                  x="260"
                  y="75"
                  textAnchor="middle"
                  fill="#496a91"
                  fontSize="13"
                  letterSpacing="4"
                  fontFamily="Alegreya, serif"
                >
                  SEA OF MARMARA
                </text>

                {/* Topographic Mountain Ridges */}
                <path
                  d="M 90,370 L 130,320 L 170,365 L 210,335 L 245,380"
                  fill="none"
                  stroke="#364152"
                  strokeWidth="2"
                />
                <path
                  d="M 350,365 L 395,310 L 440,365 L 475,335 L 515,375"
                  fill="none"
                  stroke="#364152"
                  strokeWidth="2"
                />
                <text
                  x="415"
                  y="392"
                  textAnchor="middle"
                  fill="#6c788a"
                  fontSize="10"
                  fontFamily="Recursive, sans-serif"
                >
                  Mt. Uludag Foothills
                </text>

                {/* Campaign March Route */}
                <polyline
                  points={LEVEL_ORDER.map((id) => {
                    const c = LEVELS[id].mapCoords;
                    return `${(c.x / 100) * 800},${(c.y / 100) * 500}`;
                  }).join(' ')}
                  fill="none"
                  stroke="#C89B3C"
                  strokeWidth="2.5"
                  strokeDasharray="7 6"
                  opacity="0.65"
                />

                {/* Compass Rose */}
                <g transform="translate(74, 430)" opacity="0.65">
                  <circle cx="0" cy="0" r="24" fill="none" stroke="#C89B3C" strokeWidth="1" />
                  <path d="M 0,-22 L 5,-5 L 22,0 L 5,5 L 0,22 L -5,5 L -22,0 L -5,-5 Z" fill="#C89B3C" opacity="0.4" />
                  <text x="0" y="-27" textAnchor="middle" fill="#F0BF5C" fontSize="10" fontWeight="700">
                    N
                  </text>
                </g>
              </svg>

              {/* Interactive Chapter Pins */}
              {LEVEL_ORDER.map((id) => {
                const lvl = LEVELS[id];
                const unlocked = state.unlockedLevels.includes(id);
                const completed = state.completedLevels.includes(id);
                const lvlStars = state.levelStars[id] || 0;
                const isSelected = selectedId === id;

                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      audio.play('click');
                      setSelectedId(id);
                    }}
                    style={{
                      left: `${lvl.mapCoords.x}%`,
                      top: `${lvl.mapCoords.y}%`,
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 group flex flex-col items-center cursor-pointer focus-visible:outline-none`}
                  >
                    <div
                      className={`w-11 h-11 rounded-full flex items-center justify-center border-2 transition-transform duration-state-change shadow-lg ${
                        isSelected
                          ? 'scale-115 bg-gold text-dark-on-secondary border-gold-bright ring-4 ring-gold/30'
                          : unlocked
                            ? completed
                              ? 'bg-royal-blue text-gold-bright border-gold group-hover:scale-105'
                              : 'bg-dark-surface-container-high text-gold-bright border-gold group-hover:scale-105'
                            : 'bg-dark-surface-container-low text-dark-outline border-dark-outline-variant opacity-80'
                      }`}
                    >
                      <span className="material-symbols-outlined text-xl">
                        {!unlocked ? 'lock' : completed ? 'military_tech' : 'castle'}
                      </span>
                    </div>

                    <div
                      className={`mt-1 px-2 py-0.5 rounded text-center border transition-colors ${
                        isSelected
                          ? 'bg-royal-blue border-gold text-gold-bright'
                          : 'bg-dark-surface-dim/90 border-dark-outline-variant text-dark-on-surface'
                      }`}
                    >
                      <span className="font-label text-[11px] uppercase whitespace-nowrap block">
                        {lvl.shortName}
                      </span>
                      {unlocked ? (
                        <span className="flex items-center justify-center gap-0.5 text-gold-bright">
                          {[1, 2, 3].map((n) => (
                            <span
                              key={n}
                              className="material-symbols-outlined text-[11px]"
                              style={{
                                fontVariationSettings:
                                  n <= lvlStars ? "'FILL' 1" : "'FILL' 0",
                              }}
                            >
                              star
                            </span>
                          ))}
                        </span>
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Chapter Quick Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-gutter-sm">
            {LEVEL_ORDER.map((id) => {
              const lvl = LEVELS[id];
              const unlocked = state.unlockedLevels.includes(id);
              const isSelected = selectedId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    audio.play('click');
                    setSelectedId(id);
                  }}
                  className={`p-gutter-sm rounded border text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-royal-blue border-gold text-gold-bright'
                      : unlocked
                        ? 'bg-dark-surface-container border-dark-outline-variant hover:border-gold text-dark-on-surface'
                        : 'bg-dark-surface-container-low border-dark-outline-variant text-dark-outline opacity-75'
                  }`}
                >
                  <span className="font-mono text-label-sm block">Ch. {lvl.roman}</span>
                  <span className="font-label text-label-sm truncate block">
                    {lvl.name.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right: Selected Chapter Briefing Card */}
        <aside className="lg:col-span-5">
          <article className="bg-dark-surface-container border border-gold rounded-lg overflow-hidden shadow-2xl flex flex-col">
            <header className="p-gutter-lg border-b border-dark-outline-variant bg-royal-blue flex items-start justify-between gap-gutter-md">
              <div>
                <span className="font-label text-label-sm uppercase tracking-wider text-gold">
                  {selectedLevel.chapter}
                </span>
                <h2 className="font-headline text-headline-md text-gold-bright mt-0.5">
                  {selectedLevel.name}
                </h2>
              </div>

              <div className="flex items-center gap-0.5 px-gutter-sm py-gutter-xs rounded-full bg-dark-surface-container border border-gold text-gold-bright shrink-0">
                {[1, 2, 3].map((n) => (
                  <span
                    key={n}
                    className="material-symbols-outlined text-base"
                    style={{
                      fontVariationSettings: n <= stars ? "'FILL' 1" : "'FILL' 0",
                    }}
                  >
                    star
                  </span>
                ))}
              </div>
            </header>

            <div className="p-gutter-lg flex flex-col gap-gutter-md">
              <p className="font-body text-body-md text-dark-on-surface">
                {selectedLevel.intro}
              </p>

              <blockquote className="p-gutter-md rounded bg-dark-surface-container-low border border-dark-outline-variant italic font-body text-body-md text-gold-bright">
                {selectedLevel.dialogue}
              </blockquote>

              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm uppercase text-gold">
                  Strategic Objective
                </span>
                <p className="font-body text-body-md text-dark-on-surface-variant">
                  {selectedLevel.objective}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs">
                <div className="p-gutter-sm rounded bg-dark-surface-container-low border border-dark-outline-variant">
                  <span className="font-label text-label-sm uppercase text-dark-on-surface-variant block">
                    Enemy Commander
                  </span>
                  <span className="font-title text-title-md text-dark-error">
                    {selectedLevel.bossName}
                  </span>
                </div>
                <div className="p-gutter-sm rounded bg-dark-surface-container-low border border-dark-outline-variant">
                  <span className="font-label text-label-sm uppercase text-dark-on-surface-variant block">
                    Siege Waves
                  </span>
                  <span className="font-mono text-mono-lg text-dark-on-surface tabular-nums">
                    {selectedLevel.waves} Waves
                  </span>
                </div>
                <div className="p-gutter-sm rounded bg-dark-surface-container-low border border-dark-outline-variant">
                  <span className="font-label text-label-sm uppercase text-dark-on-surface-variant block">
                    War Chest
                  </span>
                  <span className="font-mono text-mono-lg text-gold-bright tabular-nums">
                    {effectiveStartGold}g
                  </span>
                </div>
                <div className="p-gutter-sm rounded bg-dark-surface-container-low border border-dark-outline-variant">
                  <span className="font-label text-label-sm uppercase text-dark-on-surface-variant block">
                    Fortress Integrity
                  </span>
                  <span className="font-mono text-mono-lg text-dark-on-surface tabular-nums">
                    {effectiveHp} HP
                  </span>
                </div>
              </div>
            </div>

            <footer className="p-gutter-lg pt-0 flex flex-wrap items-center justify-between gap-gutter-md">
              {!isUnlocked ? (
                <div className="w-full p-gutter-md rounded bg-dark-surface-container-low border border-dark-outline-variant flex items-center gap-gutter-sm text-dark-on-surface-variant">
                  <span className="material-symbols-outlined text-dark-outline">lock</span>
                  <span className="font-body text-body-md">
                    Complete Chapter {selectedLevel.order - 1} to unlock this frontier.
                  </span>
                </div>
              ) : (
                <>
                  {hasSavedForThis ? (
                    <button
                      type="button"
                      onClick={() => {
                        audio.play('click');
                        onDeployLevel(selectedId, false);
                      }}
                      className="px-gutter-md py-gutter-sm rounded bg-royal-blue text-dark-on-primary-container border border-gold hover:bg-dark-surface-container-high font-label text-label-sm uppercase cursor-pointer"
                    >
                      Restart Chapter
                    </button>
                  ) : (
                    <span className="font-label text-label-sm text-dark-on-surface-variant">
                      {state.selectedTowers.length} Bastions Equipped
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      audio.play('horn');
                      onDeployLevel(selectedId, Boolean(hasSavedForThis));
                    }}
                    className="ml-auto inline-flex items-center gap-gutter-sm px-gutter-xl py-gutter-sm rounded bg-gold text-dark-on-secondary border border-gold-bright hover:bg-gold-bright transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined">swords</span>
                    <span className="font-label text-label-lg uppercase">
                      {hasSavedForThis
                        ? `Resume Wave ${state.savedBattle!.wave}`
                        : 'Deploy to Battle'}
                    </span>
                  </button>
                </>
              )}
            </footer>
          </article>
        </aside>
      </main>
    </div>
  );
};
