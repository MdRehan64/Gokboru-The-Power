import React, { useEffect, useState } from 'react';
import type { GameSettings } from '../types/game';
import { ModalShell } from './ModalShell';

interface SettingsModalProps {
  open: boolean;
  settings: GameSettings;
  onClose: () => void;
  onSave: (settings: GameSettings) => void;
  onResetSave: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  onClose,
  onSave,
  onResetSave,
}) => {
  const [sfxEnabled, setSfxEnabled] = useState(settings.sfxEnabled);
  const [sfxVolume, setSfxVolume] = useState(settings.sfxVolume);
  const [showRanges, setShowRanges] = useState(settings.showRanges);
  const [autoWave, setAutoWave] = useState(settings.autoWave);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (open) {
      setSfxEnabled(settings.sfxEnabled);
      setSfxVolume(settings.sfxVolume);
      setShowRanges(settings.showRanges);
      setAutoWave(settings.autoWave);
      setConfirmReset(false);
    }
  }, [open, settings]);

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      titleId="settings-title"
      title="Imperial Settings"
      subtitle="Audio, tactical overlays, and save data."
      footer={
        <button
          type="button"
          onClick={() => {
            onSave({ sfxEnabled, sfxVolume, showRanges, autoWave });
            onClose();
          }}
          className="px-gutter-md py-gutter-sm rounded bg-gold text-dark-on-secondary border border-gold-bright hover:bg-gold-bright transition-colors cursor-pointer"
        >
          <span className="font-label text-label-lg uppercase">Save Settings</span>
        </button>
      }
    >
      <div className="p-gutter-lg flex flex-col gap-gutter-md">
        <label className="flex items-center justify-between gap-gutter-md cursor-pointer">
          <span className="font-body text-body-md text-dark-on-surface">
            Sound Effects Enabled
          </span>
          <input
            type="checkbox"
            checked={sfxEnabled}
            onChange={(e) => setSfxEnabled(e.target.checked)}
            className="w-4 h-4 rounded bg-dark-surface-container-high border-gold text-gold accent-gold cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between gap-gutter-md">
          <span className="font-body text-body-md text-dark-on-surface">
            SFX Volume ({sfxVolume}%)
          </span>
          <input
            type="range"
            min={0}
            max={100}
            value={sfxVolume}
            onChange={(e) => setSfxVolume(Number(e.target.value))}
            className="accent-gold cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between gap-gutter-md cursor-pointer">
          <span className="font-body text-body-md text-dark-on-surface">
            Always Show Range Rings
          </span>
          <input
            type="checkbox"
            checked={showRanges}
            onChange={(e) => setShowRanges(e.target.checked)}
            className="w-4 h-4 rounded bg-dark-surface-container-high border-gold text-gold accent-gold cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between gap-gutter-md cursor-pointer">
          <span className="font-body text-body-md text-dark-on-surface">
            Auto-Advance Siege Waves
          </span>
          <input
            type="checkbox"
            checked={autoWave}
            onChange={(e) => setAutoWave(e.target.checked)}
            className="w-4 h-4 rounded bg-dark-surface-container-high border-gold text-gold accent-gold cursor-pointer"
          />
        </label>

        <div className="pt-gutter-sm border-t border-dark-outline-variant flex items-center justify-between gap-gutter-md">
          <span className="font-body text-body-md text-dark-error">Campaign Save Data</span>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-gutter-md py-gutter-xs rounded bg-danger text-on-danger font-label text-label-sm uppercase hover:opacity-90 transition-opacity cursor-pointer"
            >
              Reset Progress
            </button>
          ) : (
            <div className="flex items-center gap-gutter-xs">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-gutter-sm py-gutter-xs rounded bg-dark-surface-container-high text-dark-on-surface font-label text-label-sm uppercase cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetSave();
                  onClose();
                }}
                className="px-gutter-sm py-gutter-xs rounded bg-danger text-on-danger font-label text-label-sm uppercase cursor-pointer"
              >
                Confirm Reset
              </button>
            </div>
          )}
        </div>
      </div>
    </ModalShell>
  );
};
