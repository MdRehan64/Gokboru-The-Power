import React from 'react';
import { RESEARCH } from '../data/gameData';
import { ModalShell } from './ModalShell';

interface ResearchModalProps {
  open: boolean;
  treasury: number;
  unlockedResearch: string[];
  onClose: () => void;
  onBuyResearch: (researchId: string) => void;
}

export const ResearchModal: React.FC<ResearchModalProps> = ({
  open,
  treasury,
  unlockedResearch,
  onClose,
  onBuyResearch,
}) => {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      titleId="research-title"
      title="Imperial Research & Technology"
      subtitle="Spend Treasury Gold to permanently empower your army."
      maxWidthClass="max-w-2xl"
      headerRight={
        <span className="px-gutter-sm py-gutter-xs rounded bg-dark-surface-container border border-gold font-mono text-mono-md text-gold-bright tabular-nums">
          {treasury}g
        </span>
      }
      footer={
        <button
          type="button"
          onClick={onClose}
          className="px-gutter-md py-gutter-sm rounded bg-royal-blue text-dark-on-primary-container border border-gold hover:bg-dark-surface-container-high transition-colors cursor-pointer"
        >
          <span className="font-label text-label-lg uppercase">Done</span>
        </button>
      }
    >
      <div className="p-gutter-lg grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
        {RESEARCH.map((node) => {
          const unlocked = unlockedResearch.includes(node.id);
          const reqMet = !node.requires || unlockedResearch.includes(node.requires);
          const canAfford = treasury >= node.cost;
          const reqName =
            RESEARCH.find((r) => r.id === node.requires)?.name || 'Prior Tech';

          return (
            <div
              key={node.id}
              className={`p-gutter-md rounded-lg border ${
                unlocked
                  ? 'border-gold bg-royal-blue/60'
                  : 'border-dark-outline-variant bg-dark-surface-container-low'
              } flex flex-col justify-between gap-gutter-sm`}
            >
              <div>
                <span className="font-label text-label-sm uppercase text-gold">
                  {node.category}
                </span>
                <h3 className="font-title text-title-md text-dark-on-surface">
                  {node.name}
                </h3>
                <p className="font-body text-body-md text-dark-on-surface-variant mt-gutter-xs">
                  {node.desc}
                </p>
              </div>

              {unlocked ? (
                <span className="px-gutter-sm py-gutter-xs rounded bg-success text-on-success font-label text-label-sm uppercase self-start">
                  Completed
                </span>
              ) : !reqMet ? (
                <span className="px-gutter-sm py-gutter-xs rounded bg-dark-surface-container-high text-dark-on-surface-variant font-label text-label-sm uppercase self-start">
                  Requires {reqName}
                </span>
              ) : (
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onBuyResearch(node.id)}
                  className={`px-gutter-md py-gutter-xs rounded font-label text-label-sm uppercase self-start transition-colors ${
                    canAfford
                      ? 'bg-gold text-dark-on-secondary hover:bg-gold-bright cursor-pointer'
                      : 'bg-dark-surface-container-high text-dark-outline cursor-not-allowed'
                  }`}
                >
                  Research ({node.cost}g)
                </button>
              )}
            </div>
          );
        })}
      </div>
    </ModalShell>
  );
};
