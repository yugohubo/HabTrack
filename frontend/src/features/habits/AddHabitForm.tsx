import React, { useEffect, useState } from 'react';
import {
  ADDITIVE_TARGET_PRESETS,
  CATEGORIES,
  CATEGORY_CODES,
  HABIT_DURATION_OPTIONS,
} from '../../core/config';
import { Category, WeekdayIndex } from '../../core/types';
import { useI18n } from '../../i18n';
import { NoirInput } from '../../ui/NoirKeyboard';

export interface NewHabitPayload {
  name: string;
  category: Category;
  focusMinutes?: number;
  additive?: boolean;
  targetCount?: number;
  scheduleDays?: WeekdayIndex[];
  onlyToday?: boolean;
  pairImmediately?: boolean;
}

interface AddHabitFormProps {
  initialCategory: Category;
  onAdd: (payload: NewHabitPayload) => void;
  onCancel: () => void;
}

const AXIS_ACCENTS: Record<Category, string> = {
  'DERİN ÇALIŞMA': '#A218FF',
  ÜRETİM: '#FFB410',
  YARATIM: '#10E898',
  ZİHİN: '#00D4FF',
  BEDEN: '#FF2258',
};

const ALL_DAYS: readonly WeekdayIndex[] = [0, 1, 2, 3, 4, 5, 6] as const;

export const AddHabitForm: React.FC<AddHabitFormProps> = ({
  initialCategory,
  onAdd,
  onCancel,
}) => {
  const { t } = useI18n();
  const [name, setName] = useState<string>('');
  const [category, setCategory] = useState<Category>(initialCategory);
  const [focusMinutes, setFocusMinutes] = useState<number | undefined>(
    initialCategory === 'DERİN ÇALIŞMA' ? 45 : undefined
  );
  const [additive, setAdditive] = useState<boolean>(false);
  const [targetCount, setTargetCount] = useState<number>(3);
  const [onlyToday, setOnlyToday] = useState<boolean>(false);
  const [selectedDays, setSelectedDays] = useState<WeekdayIndex[]>([...ALL_DAYS]);

  useEffect(() => {
    setCategory(initialCategory);
  }, [initialCategory]);

  const toggleDay = (d: WeekdayIndex) => {
    setSelectedDays((prev) => {
      if (prev.includes(d)) {
        return prev.filter((x) => x !== d);
      }
      return [...prev, d].sort((a, b) => a - b) as WeekdayIndex[];
    });
  };

  const stepTarget = (delta: number) => {
    setTargetCount((prev) => Math.max(2, Math.min(20, prev + delta)));
  };

  const submitWithMode = (pairImmediately: boolean) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    onAdd({
      name: trimmed,
      category,
      focusMinutes,
      additive,
      targetCount: additive ? targetCount : undefined,
      onlyToday,
      scheduleDays: onlyToday
        ? undefined
        : selectedDays.length === 7
        ? undefined
        : selectedDays,
      pairImmediately,
    });
    setName('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitWithMode(false);
  };

  const isReady = name.trim().length > 0;

  return (
    <form
      className="studio-composer"
      onSubmit={handleSubmit}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          onCancel();
        }
      }}
    >
      {/* Üst Mimari Başlık ve Karakter Sayacı */}
      <div className="studio-top-meta">
        <span className="micro-label">{t.habits.composerTitle}</span>
        <span className="studio-char-count">{name.length}/90</span>
      </div>

      {/* Çerçevesiz Tipografik Protokol Giriş Hattı */}
      <div className="studio-input-line-wrap">
        <span
          className="studio-active-pole-bar"
          style={{ backgroundColor: AXIS_ACCENTS[category] }}
          aria-hidden="true"
        />
        <NoirInput
          type="text"
          className="studio-hero-input"
          placeholder={t.habits.inputPlaceholder}
          maxLength={90}
          value={name}
          onValueChange={setName}
          onEnterKey={() => submitWithMode(false)}
          autoFocus
        />
      </div>

      {/* 4 Hücreli Mimari Eksen Matrisi */}
      <div className="studio-block">
        <span className="micro-label">{t.habits.settings.categoryLabel}</span>
        <div
          className="studio-axis-matrix"
          role="radiogroup"
          aria-label={t.habits.categorySelectAria}
        >
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            const accent = AXIS_ACCENTS[cat];
            return (
              <button
                key={cat}
                type="button"
                role="radio"
                aria-checked={active}
                className={`studio-axis-cell ${active ? 'is-selected' : ''}`}
                onClick={() => setCategory(cat)}
              >
                <span
                  className="studio-axis-bar"
                  style={{
                    backgroundColor: accent,
                    opacity: active ? 1 : 0.38,
                  }}
                  aria-hidden="true"
                />
                <span className="studio-axis-code">{CATEGORY_CODES[cat]}</span>
                <span className="studio-axis-name">{t.categories[cat]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Kamera Diyafram Kadranı Tarzı Bölümlü Süre Cetveli */}
      <div className="studio-block">
        <span className="micro-label">
          {t.habits.settings.focusDurationLabel}
        </span>
        <div className="studio-duration-ruler" role="radiogroup">
          <button
            type="button"
            role="radio"
            aria-checked={focusMinutes === undefined}
            className={`ruler-segment ${
              focusMinutes === undefined ? 'is-selected' : ''
            }`}
            onClick={() => setFocusMinutes(undefined)}
          >
            {t.habits.settings.durationNone}
          </button>
          {HABIT_DURATION_OPTIONS.map((mins) => {
            const active = focusMinutes === mins;
            return (
              <button
                key={mins}
                type="button"
                role="radio"
                aria-checked={active}
                className={`ruler-segment ${active ? 'is-selected' : ''}`}
                onClick={() => setFocusMinutes(mins)}
              >
                {mins}
                {t.focus.minuteSuffix}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tekrar Modu: Tekil (1x) vs Birikimli (+x) */}
      <div className="studio-block">
        <span className="micro-label">{t.habits.settings.modeLabel}</span>
        <div className="studio-mode-switch" role="radiogroup">
          <button
            type="button"
            role="radio"
            aria-checked={!additive}
            className={`ruler-segment ${!additive ? 'is-selected' : ''}`}
            onClick={() => setAdditive(false)}
          >
            {t.habits.settings.modeSingle}
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={additive}
            className={`ruler-segment ${additive ? 'is-selected' : ''}`}
            onClick={() => setAdditive(true)}
          >
            {t.habits.settings.modeAdditive}
          </button>
        </div>

        {additive && (
          <div className="additive-target-bar">
            <span className="micro-label">
              {t.habits.settings.targetCountLabel}
            </span>
            <div className="additive-target-controls">
              <div className="additive-target-presets" role="radiogroup">
                {ADDITIVE_TARGET_PRESETS.map((num) => (
                  <button
                    key={num}
                    type="button"
                    role="radio"
                    aria-checked={targetCount === num}
                    className={`weekday-dot-btn ${
                      targetCount === num ? 'is-on' : ''
                    }`}
                    onClick={() => setTargetCount(num)}
                  >
                    {num}
                    {t.habits.settings.targetUnitSuffix}
                  </button>
                ))}
              </div>
              <div className="additive-target-stepper">
                <button
                  type="button"
                  className="weekday-dot-btn"
                  onClick={() => stepTarget(-1)}
                  disabled={targetCount <= 2}
                >
                  −
                </button>
                <span className="target-count-readout">
                  {targetCount}
                  {t.habits.settings.targetUnitSuffix}
                </span>
                <button
                  type="button"
                  className="weekday-dot-btn"
                  onClick={() => stepTarget(1)}
                  disabled={targetCount >= 20}
                >
                  +
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Takvim Kapsamı: Haftalık Düzen vs Sadece Bugün (Haftayı Bükmez) */}
      <div className="studio-block">
        <span className="micro-label">
          {t.habits.settings.scheduleScopeLabel}
        </span>
        <div className="studio-mode-switch" role="radiogroup">
          <button
            type="button"
            role="radio"
            aria-checked={!onlyToday}
            className={`ruler-segment ${!onlyToday ? 'is-selected' : ''}`}
            onClick={() => setOnlyToday(false)}
          >
            {t.habits.settings.scopeWeekly}
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={onlyToday}
            className={`ruler-segment ${onlyToday ? 'is-selected' : ''}`}
            onClick={() => setOnlyToday(true)}
          >
            {t.habits.settings.scopeOnlyToday}
          </button>
        </div>

        {!onlyToday && (
          <div className="studio-weekday-bar">
            <div className="planner-weekday-grid">
              {ALL_DAYS.map((wd) => {
                const on = selectedDays.includes(wd);
                return (
                  <button
                    key={wd}
                    type="button"
                    className={`weekday-dot-btn ${on ? 'is-on' : ''}`}
                    onClick={() => toggleDay(wd)}
                    aria-pressed={on}
                  >
                    {t.calendar.weekdaysMonFirst[wd]}
                  </button>
                );
              })}
            </div>
            <div className="studio-day-presets">
              <button
                type="button"
                className="studio-cancel-link"
                onClick={() => setSelectedDays([...ALL_DAYS])}
              >
                {t.habits.settings.presetEveryDay}
              </button>
              <button
                type="button"
                className="studio-cancel-link"
                onClick={() => setSelectedDays([0, 1, 2, 3, 4])}
              >
                {t.habits.settings.presetWeekdays}
              </button>
              <button
                type="button"
                className="studio-cancel-link"
                onClick={() => setSelectedDays([])}
              >
                {t.habits.settings.presetClearDays}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Alt Komut Çubuğu */}
      <div className="studio-footer-bar">
        <button
          type="button"
          className="studio-cancel-link"
          onClick={onCancel}
        >
          {t.habits.closeAddButton}
        </button>

        <div className="studio-submit-cluster">
          <button
            type="button"
            disabled={!isReady}
            className="btn-noir"
            onClick={() => submitWithMode(true)}
          >
            {t.habits.saveAndPairButton}
          </button>
          <button
            type="submit"
            disabled={!isReady}
            className="btn-noir btn-noir-inverted studio-primary-btn"
          >
            {t.habits.saveHabitButton}
          </button>
        </div>
      </div>
    </form>
  );
};
