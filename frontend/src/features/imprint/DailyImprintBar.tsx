import React, { useEffect, useState } from 'react';
import { useI18n } from '../../i18n';
import { NoirInput } from '../../ui/NoirKeyboard';

interface DailyImprintBarProps {
  savedNote: string;
  onSaveNote: (note: string) => void;
}

export const DailyImprintBar: React.FC<DailyImprintBarProps> = ({
  savedNote,
  onSaveNote,
}) => {
  const { t } = useI18n();
  const [draft, setDraft] = useState<string>(savedNote);
  const [savedPulse, setSavedPulse] = useState<boolean>(false);

  useEffect(() => {
    setDraft(savedNote);
  }, [savedNote]);

  const commitIfChanged = () => {
    if (draft.trim() !== savedNote) {
      onSaveNote(draft);
      setSavedPulse(true);
      window.setTimeout(() => setSavedPulse(false), 1400);
    }
  };

  return (
    <section
      className="noir-panel imprint-panel dimmable-chrome"
      aria-label={t.imprint.ariaLabel}
    >
      <div className="imprint-row">
        <span className="imprint-label">
          {savedPulse ? t.imprint.labelSaved : t.imprint.labelDefault}
        </span>
        <NoirInput
          type="text"
          className="imprint-input"
          placeholder={t.imprint.placeholder}
          maxLength={140}
          value={draft}
          onValueChange={setDraft}
          onBlur={commitIfChanged}
          onEnterKey={commitIfChanged}
        />
      </div>
    </section>
  );
};
