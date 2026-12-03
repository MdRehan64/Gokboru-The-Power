import React from 'react';
import { ACHIEVEMENTS } from '../data/gameData';
import { ModalShell } from './ModalShell';

interface AchievementsModalProps {
  open: boolean;
  unlockedAchievements: string[];
  onClose: () => void;
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  open,
  unlockedAchievements,
  onClose,
}) => {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      titleId="achievements-title"
      title="Imperial Honors & Achievements"
      subtitle="Earn treasury rewards through strategic mastery."
      maxWidthClass="max-w-2xl"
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
      <div className="p-gutter-lg grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
        {ACHIEVEMENTS.map((ach) => {
          const unlocked = unlockedAchievements.includes(ach.id);
          return (
            <div
              key={ach.id}
              className={`p-gutter-md rounded-lg border ${
                unlocked
                  ? 'border-gold bg-royal-blue/60'
                  : 'border-dark-outline-variant bg-dark-surface-container-low opacity-75'
              } flex items-start justify-between gap-gutter-sm`}
            >
              <div>
                <h3
                  className={`font-title text-title-md ${
                    unlocked ? 'text-gold-bright' : 'text-dark-on-surface'
                  }`}
                >
                  {ach.name}
                </h3>
                <p className="font-body text-body-md text-dark-on-surface-variant">
                  {ach.desc}
                </p>
                <span className="font-mono text-label-sm text-gold-bright mt-gutter-xs inline-block tabular-nums">
                  +{ach.reward}g Reward
                </span>
              </div>
              <span
                className={`material-symbols-outlined ${
                  unlocked ? 'text-gold-bright' : 'text-dark-outline'
                }`}
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                {unlocked ? 'emoji_events' : 'lock'}
              </span>
            </div>
          );
        })}
      </div>
    </ModalShell>
  );
};
