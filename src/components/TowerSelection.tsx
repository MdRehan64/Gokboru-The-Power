import React, { useState } from 'react';
import { FORTRESS_HERO_BG, RESEARCH, TOWER_ORDER, TOWERS } from '../data/gameData';
import type { GameState, TowerId } from '../types/game';
import { audio } from '../utils/audio';
import { ImageWithFallback } from './ImageWithFallback';

interface TowerSelectionProps {
  state: GameState;
  onBack: () => void;
  onNavigateCampaign: () => void;
  onToggleTower: (towerId: TowerId) => void;
}

export const TowerSelection: React.FC<TowerSelectionProps> = ({
  state,
  onBack,
  onNavigateCampaign,
  onToggleTower,
}) => {
  const [inspectId, setInspectId] = useState<TowerId>('karacahisa');
  const tower = TOWERS[inspectId];
  const isEquipped = state.selectedTowers.includes(inspectId);

  const getResearchBonuses = (id: TowerId): string[] => {
    const bonuses: string[] = [];
    if (id === 'karacahisa') {
      if (state.research.includes('composite_bows')) bonuses.push('Composite Bows (+15% DMG)');
      if (state.research.includes('bodkin_arrows')) bonuses.push('Bodkin Arrows (+15% Range)');
    }
    if (id === 'yenisahar' && state.research.includes('steel_windlass')) {
      bonuses.push('Steel Windlass (+18% Speed)');
    }
    if (id === 'bursa' && state.research.includes('bursa_shields')) {
      bonuses.push('Bursa Iron Shields (+20% DMG & Slow)');
    }
    if (
      (id === 'iznik' || id === 'constantinople') &&
      state.research.includes('refined_gunpowder')
    ) {
      bonuses.push('Refined Gunpowder (+20% DMG)');
    }
    return bonuses;
  };

  const activeBonuses = getResearchBonuses(inspectId);

  return (
    <div className="relative min-h-screen w-full flex flex-col justify-between overflow-x-hidden bg-dark-surface">
      <ImageWithFallback
        src={FORTRESS_HERO_BG}
        alt="Imperial Armory background"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-20 pointer-events-none"
        fallbackIcon="castle"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-dark-surface-dim/95 via-royal-blue-deep/75 to-dark-surface/95 pointer-events-none" />

      {/* Header */}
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

          <h1 className="font-headline text-headline-md md:text-headline-lg text-gold-bright">
            Imperial Bastion Armory
          </h1>
        </div>

        <div className="flex items-center gap-gutter-sm">
          <span className="px-gutter-md py-gutter-xs rounded bg-dark-surface-container border border-dark-outline-variant font-mono text-label-sm text-gold-bright tabular-nums">
            {state.selectedTowers.length} / 5 Equipped
          </span>

          <button
            type="button"
            onClick={() => {
              audio.play('click');
              onNavigateCampaign();
            }}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-gold text-dark-on-secondary border border-gold-bright hover:bg-gold-bright transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined">map</span>
            <span className="font-label text-label-sm uppercase">Campaign Map</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 w-full max-w-7xl mx-auto px-gutter-md md:px-gutter-xl py-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start flex-1">
        {/* Left: 5 Bastion Roster */}
        <section className="lg:col-span-5 flex flex-col gap-gutter-sm">
          {TOWER_ORDER.map((id) => {
            const def = TOWERS[id];
            const selected = inspectId === id;
            const equipped = state.selectedTowers.includes(id);

            return (
              <div
                key={id}
                onClick={() => {
                  audio.play('click');
                  setInspectId(id);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    audio.play('click');
                    setInspectId(id);
                  }
                }}
                className={`p-gutter-md rounded-lg border transition-colors flex items-center justify-between gap-gutter-md cursor-pointer ${
                  selected
                    ? 'bg-royal-blue border-gold shadow-xl'
                    : 'bg-dark-surface-container border-dark-outline-variant hover:border-gold/70'
                }`}
              >
                <div className="flex items-center gap-gutter-md">
                  <div
                    className="w-12 h-12 rounded-lg flex items-center justify-center border border-gold-bright shrink-0"
                    style={{ backgroundColor: def.color }}
                  >
                    <span className="material-symbols-outlined text-2xl text-white">
                      {def.icon}
                    </span>
                  </div>
                  <div>
                    <h2 className="font-title text-title-md text-gold-bright">
                      {def.name}
                    </h2>
                    <p className="font-body text-body-md text-dark-on-surface-variant">
                      {def.role} • {def.buildCost}g
                    </p>
                  </div>
                </div>

                <span
                  className={`px-gutter-sm py-gutter-xs rounded font-label text-label-sm uppercase shrink-0 ${
                    equipped
                      ? 'bg-success/85 text-on-success'
                      : 'bg-dark-surface-container-high text-dark-outline'
                  }`}
                >
                  {equipped ? 'Equipped' : 'Reserve'}
                </span>
              </div>
            );
          })}

          <p className="font-body text-body-md text-dark-on-surface-variant pt-gutter-xs">
            Select a bastion to inspect Tier I–III siege specifications. At least 3 bastions
            must remain equipped for frontier defense.
          </p>
        </section>

        {/* Right: Bastion Inspector */}
        <section className="lg:col-span-7">
          <article className="bg-dark-surface-container border border-gold rounded-lg overflow-hidden shadow-2xl flex flex-col">
            <header className="p-gutter-lg bg-royal-blue border-b border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-md">
                <div
                  className="w-14 h-14 rounded-lg flex items-center justify-center border-2 border-gold-bright shrink-0"
                  style={{ backgroundColor: tower.color }}
                >
                  <span className="material-symbols-outlined text-3xl text-white">
                    {tower.icon}
                  </span>
                </div>
                <div>
                  <span className="font-label text-label-sm uppercase tracking-wider text-gold">
                    {tower.role}
                  </span>
                  <h2 className="font-headline text-headline-md text-gold-bright">
                    {tower.name}
                  </h2>
                </div>
              </div>

              <button
                type="button"
                disabled={isEquipped && state.selectedTowers.length <= 3}
                onClick={() => {
                  audio.play('click');
                  onToggleTower(inspectId);
                }}
                className={`px-gutter-md py-gutter-sm rounded border font-label text-label-sm uppercase transition-colors ${
                  isEquipped
                    ? state.selectedTowers.length <= 3
                      ? 'bg-dark-surface-container-high border-dark-outline-variant text-dark-outline cursor-not-allowed'
                      : 'bg-dark-surface-container border-gold text-gold-bright hover:bg-dark-surface-container-high cursor-pointer'
                    : 'bg-gold border-gold-bright text-dark-on-secondary hover:bg-gold-bright cursor-pointer'
                }`}
              >
                {isEquipped ? 'Unequip Bastion' : 'Equip for Battle'}
              </button>
            </header>

            <div className="p-gutter-lg flex flex-col gap-gutter-lg">
              <div className="flex flex-col gap-gutter-xs">
                <p className="font-body text-body-lg text-dark-on-surface">
                  {tower.description}
                </p>
                <p className="font-body text-body-md text-gold">
                  Specialty: {tower.specialty}
                </p>
              </div>

              {/* Active Research Bonuses */}
              <div className="p-gutter-md rounded bg-dark-surface-container-low border border-dark-outline-variant">
                <span className="font-label text-label-sm uppercase text-gold block mb-gutter-xs">
                  Active Imperial Research Modifiers ({state.research.length}/{RESEARCH.length})
                </span>
                {activeBonuses.length > 0 ? (
                  <div className="flex flex-wrap gap-gutter-sm">
                    {activeBonuses.map((b) => (
                      <span
                        key={b}
                        className="px-gutter-sm py-gutter-xs rounded bg-success/30 border border-success text-dark-on-surface font-label text-label-sm"
                      >
                        {b}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="font-body text-body-md text-dark-on-surface-variant">
                    No active research modifiers for this bastion yet. Unlock upgrades in the
                    Research menu.
                  </span>
                )}
              </div>

              {/* Tier I - III Progression */}
              <div>
                <h3 className="font-label text-label-sm uppercase tracking-wider text-dark-on-surface-variant mb-gutter-sm">
                  Bastion Upgrade Tiers
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
                  {tower.tiers.map((tierStat) => (
                    <div
                      key={tierStat.tier}
                      className="p-gutter-md rounded-lg bg-dark-surface-container-low border border-dark-outline-variant flex flex-col gap-gutter-sm"
                    >
                      <div className="flex items-center justify-between border-b border-dark-outline-variant pb-gutter-xs">
                        <span className="font-label text-label-sm uppercase text-gold">
                          Tier {tierStat.tier === 1 ? 'I' : tierStat.tier === 2 ? 'II' : 'III'}
                        </span>
                        <span className="font-mono text-label-sm text-gold-bright tabular-nums">
                          {tierStat.upgradeCost}g
                        </span>
                      </div>

                      <h4 className="font-title text-title-md text-dark-on-surface">
                        {tierStat.name}
                      </h4>

                      <div className="flex flex-col gap-gutter-xs font-mono text-label-sm tabular-nums">
                        <div className="flex justify-between">
                          <span className="text-dark-on-surface-variant">Damage</span>
                          <span className="text-dark-on-surface">{tierStat.damage}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-dark-on-surface-variant">Range</span>
                          <span className="text-dark-on-surface">{tierStat.range}px</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-dark-on-surface-variant">Fire Rate</span>
                          <span className="text-dark-on-surface">{tierStat.fireRate}/s</span>
                        </div>
                        {tierStat.splashRadius ? (
                          <div className="flex justify-between">
                            <span className="text-dark-on-surface-variant">Splash</span>
                            <span className="text-gold-bright">{tierStat.splashRadius}px</span>
                          </div>
                        ) : null}
                        {tierStat.slowFactor ? (
                          <div className="flex justify-between">
                            <span className="text-dark-on-surface-variant">Slow</span>
                            <span className="text-gold-bright">
                              {Math.round(tierStat.slowFactor * 100)}%
                            </span>
                          </div>
                        ) : null}
                        {tierStat.burnDps ? (
                          <div className="flex justify-between">
                            <span className="text-dark-on-surface-variant">Burn DPS</span>
                            <span className="text-gold-bright">{tierStat.burnDps}/s</span>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </article>
        </section>
      </main>
    </div>
  );
};
