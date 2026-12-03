import React from 'react';
import { OSMAN_GHAZI_PORTRAIT } from '../data/gameData';
import { ImageWithFallback } from './ImageWithFallback';
import { ModalShell } from './ModalShell';

interface CommanderModalProps {
  open: boolean;
  rank: number;
  treasury: number;
  onClose: () => void;
  onTrainHero: () => void;
}

export const CommanderModal: React.FC<CommanderModalProps> = ({
  open,
  rank,
  treasury,
  onClose,
  onTrainHero,
}) => {
  const auraPct = 12 + (rank - 1) * 6;
  const trainCost = rank * 200;
  const isMax = rank >= 5;
  const canAfford = !isMax && treasury >= trainCost;

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      titleId="commander-title"
      title="Osman Ghazi"
      subtitle={`Commander of the Frontier • Rank ${rank}`}
      maxWidthClass="max-w-lg"
      headerLeftMedia={
        <ImageWithFallback
          src={OSMAN_GHAZI_PORTRAIT}
          alt="Osman Ghazi"
          className="w-14 h-14 rounded-lg object-cover border border-gold-bright shrink-0"
          fallbackIcon="military_tech"
        />
      }
      footer={
        <button
          type="button"
          onClick={onClose}
          className="px-gutter-md py-gutter-sm rounded bg-royal-blue text-dark-on-primary-container border border-gold hover:bg-dark-surface-container-high transition-colors cursor-pointer"
        >
          <span className="font-label text-label-lg uppercase">Close</span>
        </button>
      }
    >
      <div className="p-gutter-lg flex flex-col gap-gutter-md">
        <p className="font-body text-body-md text-dark-on-surface-variant text-pretty">
          Founder of the frontier beylik, Osman Ghazi rides directly onto the battlefield to rally
          nearby garrisons. His presence sharpens tower aim and his War Banner inspires rapid
          volleys during critical siege waves.
        </p>

        <div className="grid grid-cols-2 gap-gutter-sm">
          <div className="p-gutter-md rounded bg-dark-surface-container-low border border-dark-outline-variant">
            <span className="font-label text-label-sm uppercase text-dark-on-surface-variant block">
              Leadership Aura
            </span>
            <span className="font-mono text-mono-lg text-gold-bright tabular-nums">
              +{auraPct}% DMG
            </span>
          </div>
          <div className="p-gutter-md rounded bg-dark-surface-container-low border border-dark-outline-variant">
            <span className="font-label text-label-sm uppercase text-dark-on-surface-variant block">
              Special Ability
            </span>
            <span className="font-title text-title-md text-dark-on-surface">
              Gazi&apos;s Banner
            </span>
          </div>
        </div>

        <div className="p-gutter-md rounded bg-dark-surface-container-low border border-dark-outline-variant flex items-center justify-between gap-gutter-md">
          <div>
            <span className="font-label text-label-sm uppercase text-gold block">
              Train Commander
            </span>
            <span className="font-body text-body-md text-dark-on-surface-variant">
              {isMax
                ? 'Osman Ghazi has reached Supreme Commander rank.'
                : `Advance to Rank ${rank + 1} (+${auraPct + 6}% Aura, stronger Banner)`}
            </span>
          </div>
          <button
            type="button"
            disabled={!canAfford}
            onClick={onTrainHero}
            className={`shrink-0 px-gutter-md py-gutter-sm rounded bg-gold text-dark-on-secondary border border-gold-bright font-label text-label-sm uppercase transition-colors ${
              canAfford
                ? 'hover:bg-gold-bright cursor-pointer'
                : 'opacity-50 cursor-not-allowed'
            }`}
          >
            {isMax ? 'Max Rank' : `Train (${trainCost}g)`}
          </button>
        </div>
      </div>
    </ModalShell>
  );
};
