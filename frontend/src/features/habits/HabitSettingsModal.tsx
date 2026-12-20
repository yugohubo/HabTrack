import React, { useEffect, useState } from 'react';
import {
  ADDITIVE_TARGET_PRESETS,
  CATEGORIES,
  HABIT_DURATION_OPTIONS,
} from '../../core/config';
import { Category, Habit, WeekdayIndex } from '../../core/types';
import { useI18n } from '../../i18n';
import { Button } from '../../ui/Button';
import { NoirInput } from '../../ui/NoirKeyboard';

export interface HabitUpdatePatch {
  name: string;
  category: Category;
  focusMinutes?: number;
  additive?: boolean;
  targetCount?: number;
  scheduleDays?: WeekdayIndex[];
}

interface HabitSettingsModalProps {
  habit: Habit;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onSave: (habitId: string, patch: HabitUpdatePatch) => void;
  onMove: (habitId: string, direction: 'up' | 'down') => void;
  onPairWithFocus?: (habitId: string, patch: HabitUpdatePatch) => void;
  onSkipForToday?: (habitId: string) => void;
  onDelete: (habitId: string) => void;
  onClose: () => void;
}

const ALL_WEEKDAYS: readonly WeekdayIndex[] = [0, 1, 2, 3, 4, 5, 6] as const;

export const HabitSettingsModal: React.FC<HabitSettingsModalProps> = ({
  habit,
  canMoveUp,
  canMoveDown,
  onSave,
  onMove,
  onPairWithFocus,
  onSkipForToday,
  onDelete,
  onClose,
}) => {
  const { t } = useI18n();
  const [name, setName] = useState<string>(habit.name);
  const [category, setCategory] = useState<Category>(habit.category);
  const [focusMinutes, setFocusMinutes] = useState<number | undefined>(
    habit.focusMinutes
  );
  const [additive, setAdditive] = useState<boolean>(Boolean(habit.additive));
  const [targetCount, setTargetCount] = useState<number>(
    habit.targetCount && habit.targetCount >= 2 ? habit.targetCount : 3
  );
  const [scheduleDays, setScheduleDays] = useState<WeekdayIndex[]>(() =>
    Array.isArray(habit.scheduleDays)
      ? [...habit.scheduleDays]
      : [...ALL_WEEKDAYS]
  );
  const [confirmDelete, setConfirmDelete] = useState<boolean>(false);

  const toggleDay = (wd: WeekdayIndex) => {
    setScheduleDays((prev) => {
      if (prev.includes(wd)) {
        return prev.filter((x) => x !== wd);
      }
      return [...prev, wd].sort((a, b) => a - b) as WeekdayIndex[];
    });
  };

  const stepTarget = (delta: number) => {
    setTargetCount((prev) => Math.max(2, Math.min(20, prev + delta)));
  };

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const buildPatch = (): HabitUpdatePatch => ({
    name: name.trim() || habit.name,
    category,
    focusMinutes,
    additive,
    targetCount: additive ? targetCount : undefined,
    scheduleDays:
      habit.onlyDate || scheduleDays.length === 7 ? undefined : scheduleDays,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(habit.id, buildPatch());
    onClose();
  };

  return (
    <div
      className="noir-modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.habits.settings.modalTitle}
    >
      <form
        className="noir-modal-sheet"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div className="panel-bar">
          <span className="micro-label">{t.habits.settings.modalTitle}</span>
          <Button size="micro" onClick={onClose}>
            {t.habits.settings.cancelButton}
          </Button>
        </div>

        <div className="modal-sheet-body">
          {/* Görev Adı */}
          <div className="setting-field">
            <label className="micro-label">{t.habits.settings.nameLabel}</label>
            <NoirInput
              type="text"
              className="noir-input"
              maxLength={90}
              value={name}
              onValueChange={setName}
            />
          </div>

          {/* Yaşam Ekseni Seçimi */}
          <div className="setting-field">
            <span className="micro-label">{t.habits.settings.categoryLabel}</span>
            <div className="setting-chip-wrap">
              {CATEGORIES.map((cat) => (
                <Button
                  key={cat}
                  size="micro"
                  active={category === cat}
                  onClick={() => setCategory(cat)}
                >
                  {t.categories[cat]}
                </Button>
              ))}
            </div>
          </div>

          {/* Varsayılan Odak Süresi */}
          <div className="setting-field">
            <span className="micro-label">
              {t.habits.settings.focusDurationLabel}
            </span>
            <div className="setting-chip-wrap">
              <Button
                size="micro"
                active={focusMinutes === undefined}
                onClick={() => setFocusMinutes(undefined)}
              >
                {t.habits.settings.durationNone}
              </Button>
              {HABIT_DURATION_OPTIONS.map((mins) => (
                <Button
                  key={mins}
                  size="micro"
                  active={focusMinutes === mins}
                  onClick={() => setFocusMinutes(mins)}
                >
                  {mins}
                  {t.focus.minuteSuffix}
                </Button>
              ))}
            </div>
          </div>

          {/* Tekrar Modu: Tekil (1x) vs Birikimli (+x) */}
          <div className="setting-field">
            <span className="micro-label">{t.habits.settings.modeLabel}</span>
            <div className="setting-chip-wrap">
              <Button
                size="micro"
                active={!additive}
                onClick={() => setAdditive(false)}
              >
                {t.habits.settings.modeSingle}
              </Button>
              <Button
                size="micro"
                active={additive}
                onClick={() => setAdditive(true)}
              >
                {t.habits.settings.modeAdditive}
              </Button>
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

          {/* Haftalık Aktif Günler (Tüm Günlerden Çıkarılabilir) */}
          {!habit.onlyDate && (
            <div className="setting-field">
              <div className="studio-weekday-bar" style={{ paddingTop: 0 }}>
                <span className="micro-label">
                  {t.habits.settings.activeDaysLabel}
                </span>
                <div className="studio-day-presets">
                  <button
                    type="button"
                    className="studio-cancel-link"
                    onClick={() => setScheduleDays([...ALL_WEEKDAYS])}
                  >
                    {t.habits.settings.presetEveryDay}
                  </button>
                  <button
                    type="button"
                    className="studio-cancel-link"
                    onClick={() => setScheduleDays([0, 1, 2, 3, 4])}
                  >
                    {t.habits.settings.presetWeekdays}
                  </button>
                  <button
                    type="button"
                    className="studio-cancel-link"
                    onClick={() => setScheduleDays([])}
                  >
                    {t.habits.settings.presetClearDays}
                  </button>
                </div>
              </div>
              <div className="planner-weekday-grid">
                {ALL_WEEKDAYS.map((wd) => {
                  const on = scheduleDays.includes(wd);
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
            </div>
          )}

          {/* Sıralama */}
          <div className="setting-field">
            <span className="micro-label">{t.habits.settings.orderLabel}</span>
            <div className="setting-chip-wrap">
              <Button
                size="micro"
                disabled={!canMoveUp}
                onClick={() => onMove(habit.id, 'up')}
              >
                {t.habits.settings.moveUpButton}
              </Button>
              <Button
                size="micro"
                disabled={!canMoveDown}
                onClick={() => onMove(habit.id, 'down')}
              >
                {t.habits.settings.moveDownButton}
              </Button>
            </div>
          </div>

          {/* Doğrudan Odak Portalına Eşleştir */}
          {onPairWithFocus && (
            <Button
              variant="inverted"
              onClick={() => {
                onPairWithFocus(habit.id, buildPatch());
                onClose();
              }}
            >
              {t.habits.settings.pairAndFocusButton}
            </Button>
          )}

          {/* Haftalık Şablonu Bozmadan Yalnızca Bugünden Çıkar */}
          {onSkipForToday && (
            <Button
              size="micro"
              onClick={() => {
                onSkipForToday(habit.id);
                onClose();
              }}
            >
              {t.habits.settings.skipTodayButton}
            </Button>
          )}
        </div>

        <div className="modal-sheet-footer">
          {!confirmDelete ? (
            <Button
              size="micro"
              className="btn-danger-outline"
              onClick={() => setConfirmDelete(true)}
            >
              {t.habits.settings.archiveButton}
            </Button>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <span className="micro-label" style={{ color: '#ff4f7b' }}>
                {t.habits.settings.deleteConfirmPrompt}
              </span>
              <Button
                size="micro"
                variant="inverted"
                onClick={() => {
                  onDelete(habit.id);
                  onClose();
                }}
              >
                {t.habits.settings.deleteConfirmYes}
              </Button>
              <Button size="micro" onClick={() => setConfirmDelete(false)}>
                {t.habits.settings.deleteConfirmCancel}
              </Button>
            </div>
          )}

          <Button type="submit" variant="inverted">
            {t.habits.settings.saveChangesButton}
          </Button>
        </div>
      </form>
    </div>
  );
};
