import React from 'react';
import { ModalShell } from './ModalShell';

interface CreditsModalProps {
  open: boolean;
  onClose: () => void;
}

export const CreditsModal: React.FC<CreditsModalProps> = ({ open, onClose }) => {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      titleId="credits-title"
      title="Royal Guild Credits"
      subtitle="Artisans of GOKBORU: THE POWER"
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
      <div className="p-gutter-lg flex flex-col gap-gutter-sm">
        <div className="flex justify-between border-b border-dark-outline-variant pb-gutter-xs">
          <span className="font-label text-label-sm text-dark-on-surface-variant uppercase">
            Direction &amp; Strategy
          </span>
          <span className="font-body text-body-md text-gold-bright">Gokboru Studio</span>
        </div>
        <div className="flex justify-between border-b border-dark-outline-variant pb-gutter-xs">
          <span className="font-label text-label-sm text-dark-on-surface-variant uppercase">
            Historical Inspiration
          </span>
          <span className="font-body text-body-md text-dark-on-surface">
            Anatolian Beylik Chronicles
          </span>
        </div>
        <div className="flex justify-between">
          <span className="font-label text-label-sm text-dark-on-surface-variant uppercase">
            Audio Synthesis
          </span>
          <span className="font-body text-body-md text-dark-on-surface">
            Imperial WebAudio Engine
          </span>
        </div>
      </div>
    </ModalShell>
  );
};
