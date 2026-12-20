import React, { useEffect, useState } from 'react';
import { BuiltinSynthId } from '../../core/audio/synthEngine';
import { haptics } from '../../core/platform/haptics';
import { useI18n } from '../../i18n';
import { Button } from '../../ui/Button';
import { NoirInput } from '../../ui/NoirKeyboard';

export interface PersonalStation {
  id: string;
  name: string;
  url: string;
}

export type ActiveAcousticSelection =
  | { kind: 'synth'; synthId: BuiltinSynthId }
  | { kind: 'station'; stationId: string };

interface AcousticSheetProps {
  selection: ActiveAcousticSelection;
  isSynthPlaying: boolean;
  volume: number;
  stations: PersonalStation[];
  onSelectSynth: (synthId: BuiltinSynthId) => void;
  onChangeVolume: (vol: number) => void;
  onSelectStation: (station: PersonalStation, launchNow: boolean) => void;
  onAddStation: (name: string, url: string) => void;
  onDeleteStation: (stationId: string) => void;
  onClose: () => void;
}

const SYNTH_ORDER: readonly BuiltinSynthId[] = [
  'gamma-40hz',
  'alpha-10hz',
  'brown-void',
  'silent',
] as const;

function normalizeStationUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed) || /^spotify:/i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export const AcousticSheet: React.FC<AcousticSheetProps> = ({
  selection,
  isSynthPlaying,
  volume,
  stations,
  onSelectSynth,
  onChangeVolume,
  onSelectStation,
  onAddStation,
  onDeleteStation,
  onClose,
}) => {
  const { t } = useI18n();
  const ac = t.focus.acoustic;

  const [addingStation, setAddingStation] = useState<boolean>(false);
  const [draftName, setDraftName] = useState<string>('');
  const [draftUrl, setDraftUrl] = useState<string>('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSaveNewStation = (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleanUrl = normalizeStationUrl(draftUrl);
    if (!cleanUrl) return;
    const cleanName = draftName.trim() || t.focus.customChannelLabel;
    haptics.tapLight();
    onAddStation(cleanName, cleanUrl);
    setDraftName('');
    setDraftUrl('');
    setAddingStation(false);
  };

  const showVolumeBar =
    selection.kind === 'synth' && selection.synthId !== 'silent';

  return (
    <div
      className="acoustic-sheet-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={ac.sheetTitle}
    >
      <div
        className="acoustic-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="acoustic-sheet-handle" aria-hidden="true" />

        <div className="acoustic-sheet-header">
          <span className="micro-label">{ac.sheetTitle}</span>
          <Button size="micro" onClick={onClose}>
            {t.focus.closeButton}
          </Button>
        </div>

        <div className="acoustic-sheet-body">
          {/* KATMAN 1: DAHİLİ SAF FREKANSLAR (İnternetsiz WebAudio) */}
          <div className="acoustic-section">
            <span className="micro-label">{ac.builtinSectionLabel}</span>

            <div className="acoustic-synth-grid">
              {SYNTH_ORDER.map((id) => {
                const preset = ac.presets[id];
                const isSelected =
                  selection.kind === 'synth' && selection.synthId === id;
                const isAudible =
                  isSelected && id !== 'silent' && isSynthPlaying;

                return (
                  <button
                    key={id}
                    type="button"
                    className={`acoustic-synth-card ${
                      isSelected ? 'is-selected' : ''
                    }`}
                    onClick={() => {
                      haptics.tapLight();
                      onSelectSynth(id);
                    }}
                  >
                    <div className="acoustic-card-top">
                      <span className="acoustic-card-title">
                        <span
                          className={`acoustic-pip ${isAudible ? 'is-live' : ''}`}
                          aria-hidden="true"
                        />
                        {preset.label}
                      </span>
                      {isAudible && (
                        <span className="acoustic-wave-mini" aria-hidden="true">
                          <i />
                          <i />
                          <i />
                        </span>
                      )}
                    </div>
                    <span className="acoustic-card-sub">{preset.subtitle}</span>
                  </button>
                );
              })}
            </div>

            {showVolumeBar && (
              <div className="acoustic-volume-row">
                <span className="micro-label">
                  {ac.volumeLabel} // %{Math.round(volume * 100)}
                </span>
                <input
                  type="range"
                  min={5}
                  max={100}
                  value={Math.round(volume * 100)}
                  onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
                  className="acoustic-volume-slider"
                  aria-label={ac.volumeLabel}
                />
              </div>
            )}
          </div>

          {/* KATMAN 2: KİŞİSEL İSTASYONLAR (Temiz İsimli Harici Bağlantılar) */}
          <div className="acoustic-section">
            <span className="micro-label">{ac.stationsSectionLabel}</span>

            <ul className="acoustic-station-list">
              {stations.map((st) => {
                const isSelected =
                  selection.kind === 'station' && selection.stationId === st.id;
                return (
                  <li
                    key={st.id}
                    className={`acoustic-station-row ${
                      isSelected ? 'is-selected' : ''
                    }`}
                  >
                    <button
                      type="button"
                      className="acoustic-station-main"
                      onClick={() => {
                        haptics.tapLight();
                        onSelectStation(st, false);
                      }}
                    >
                      <span className="station-glyph" aria-hidden="true">
                        ♫
                      </span>
                      <span className="station-name">{st.name}</span>
                    </button>

                    <div className="acoustic-station-actions">
                      <button
                        type="button"
                        className="station-launch-btn"
                        onClick={() => {
                          haptics.tapLight();
                          onSelectStation(st, true);
                          onClose();
                        }}
                        title={ac.launchStationTitle}
                      >
                        {ac.externalBadge}
                      </button>

                      {stations.length > 1 && (
                        <button
                          type="button"
                          className="station-del-btn"
                          onClick={() => {
                            haptics.tapLight();
                            onDeleteStation(st.id);
                          }}
                          title={ac.deleteStationTitle}
                          aria-label={ac.deleteStationTitle}
                        >
                          ×
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>

            {addingStation ? (
              <form
                className="acoustic-add-station-form"
                onSubmit={handleSaveNewStation}
              >
                <NoirInput
                  type="text"
                  className="noir-input"
                  maxLength={36}
                  placeholder={ac.stationNamePlaceholder}
                  value={draftName}
                  onValueChange={setDraftName}
                />
                <NoirInput
                  type="text"
                  className="noir-input"
                  placeholder={ac.stationUrlPlaceholder}
                  value={draftUrl}
                  onValueChange={setDraftUrl}
                  onEnterKey={() => handleSaveNewStation()}
                />
                <div className="acoustic-add-actions">
                  <Button
                    size="micro"
                    onClick={() => {
                      setAddingStation(false);
                      setDraftName('');
                      setDraftUrl('');
                    }}
                  >
                    {ac.cancelStationButton}
                  </Button>
                  <Button
                    type="submit"
                    size="micro"
                    variant="inverted"
                    disabled={!draftUrl.trim()}
                  >
                    {ac.saveStationButton}
                  </Button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                className="acoustic-add-trigger"
                onClick={() => {
                  haptics.tapLight();
                  setAddingStation(true);
                }}
              >
                {ac.addStationTrigger}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
