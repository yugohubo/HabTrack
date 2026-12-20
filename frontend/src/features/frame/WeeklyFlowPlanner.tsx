import React, { useMemo, useState } from 'react';
import {
  getHabitTargetCount,
  getMondayWeekdayIndex,
} from '../../core/calculations';
import { CATEGORY_CODES, formatLocalDate } from '../../core/config';
import { haptics } from '../../core/platform/haptics';
import { Habit, WeekdayIndex } from '../../core/types';
import { useI18n } from '../../i18n';
import { Button } from '../../ui/Button';
import { Panel } from '../../ui/Panel';

export type DayOverrideAction = 'skip' | 'pull' | 'restore';

interface WeeklyFlowPlannerProps {
  habits: Habit[];
  disabled?: boolean;
  onToggleHabitWeekday: (habitId: string, weekday: WeekdayIndex) => void;
  onEditHabit: (habitId: string) => void;
  onDeleteHabit: (habitId: string) => void;
}

const ALL_WEEKDAYS: readonly WeekdayIndex[] = [0, 1, 2, 3, 4, 5, 6] as const;

function isWeekdayActive(habit: Habit, day: WeekdayIndex): boolean {
  if (!habit.scheduleDays || habit.scheduleDays.length >= 7) {
    return true;
  }
  if (habit.scheduleDays.length === 0) {
    return false;
  }
  return habit.scheduleDays.includes(day);
}

export const WeeklyFlowPlanner: React.FC<WeeklyFlowPlannerProps> = ({
  habits,
  disabled = false,
  onToggleHabitWeekday,
  onEditHabit,
  onDeleteHabit,
}) => {
  const { t } = useI18n();
  const pl = t.frame.planner;

  const todayStr = useMemo(() => formatLocalDate(new Date()), []);
  const todayWeekday = useMemo(() => getMondayWeekdayIndex(new Date()), []);
  const [selectedWeekday, setSelectedWeekday] =
    useState<WeekdayIndex>(todayWeekday);
  const [viewMode, setViewMode] = useState<'weekday' | 'matrix'>('weekday');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const recurringHabits = useMemo(
    () =>
      habits
        .filter((h) => !h.archived && !h.onlyDate)
        .sort((a, b) => a.order - b.order),
    [habits]
  );

  const todayOnlyHabits = useMemo(
    () =>
      habits
        .filter((h) => !h.archived && h.onlyDate === todayStr)
        .sort((a, b) => a.order - b.order),
    [habits, todayStr]
  );

  const activeForSelectedWeekday = useMemo(() => {
    const base = recurringHabits.filter((h) =>
      isWeekdayActive(h, selectedWeekday)
    );
    if (selectedWeekday === todayWeekday && todayOnlyHabits.length > 0) {
      return [...base, ...todayOnlyHabits];
    }
    return base;
  }, [recurringHabits, selectedWeekday, todayOnlyHabits, todayWeekday]);

  const inactiveForSelectedWeekday = useMemo(
    () =>
      recurringHabits.filter((h) => !isWeekdayActive(h, selectedWeekday)),
    [recurringHabits, selectedWeekday]
  );

  const renderEditDeleteControls = (habitId: string) => {
    if (disabled) return null;
    if (confirmDeleteId === habitId) {
      return (
        <div className="planner-inline-confirm">
          <Button
            size="micro"
            variant="inverted"
            onClick={() => {
              haptics.tapLight();
              setConfirmDeleteId(null);
              onDeleteHabit(habitId);
            }}
          >
            {pl.deleteYesShort}
          </Button>
          <Button
            size="micro"
            onClick={() => {
              haptics.tapLight();
              setConfirmDeleteId(null);
            }}
          >
            {pl.deleteNoShort}
          </Button>
        </div>
      );
    }

    return (
      <div className="planner-row-tools">
        <Button
          size="micro"
          onClick={() => {
            haptics.tapLight();
            onEditHabit(habitId);
          }}
          title={pl.editTaskTitle}
          aria-label={pl.editTaskTitle}
        >
          ⚙
        </Button>
        <Button
          size="micro"
          className="btn-danger-outline"
          onClick={() => {
            haptics.tapLight();
            setConfirmDeleteId(habitId);
          }}
        >
          {pl.deleteTaskBtn}
        </Button>
      </div>
    );
  };

  const renderHabitSubmeta = (h: Habit) => {
    const target = getHabitTargetCount(h);
    const isZeroDays =
      Array.isArray(h.scheduleDays) && h.scheduleDays.length === 0;
    return (
      <span className="habit-submeta">
        <span className="cat-tag" data-cat={CATEGORY_CODES[h.category]}>
          {CATEGORY_CODES[h.category]} // {t.categories[h.category]}
        </span>
        {h.additive && (
          <span className="additive-inline-tag">
            {target > 1 ? `${target}× ` : '+'}
            {t.habits.additiveBadge}
          </span>
        )}
        {h.focusMinutes && (
          <span>
            {h.focusMinutes}
            {t.focus.minuteSuffix}
          </span>
        )}
        {h.onlyDate && (
          <span className="additive-inline-tag">{t.habits.onlyTodayBadge}</span>
        )}
        {isZeroDays && (
          <span className="passive-inline-tag">{pl.noDayTag}</span>
        )}
      </span>
    );
  };

  return (
    <Panel
      ariaLabel={pl.ariaLabel}
      title={pl.title}
      rightSlot={
        <div className="theme-pill-switch" role="tablist">
          <button
            type="button"
            className={`theme-pill-opt ${viewMode === 'weekday' ? 'active' : ''}`}
            onClick={() => {
              haptics.tapLight();
              setConfirmDeleteId(null);
              setViewMode('weekday');
            }}
          >
            {pl.tabDayView}
          </button>
          <button
            type="button"
            className={`theme-pill-opt ${viewMode === 'matrix' ? 'active' : ''}`}
            onClick={() => {
              haptics.tapLight();
              setConfirmDeleteId(null);
              setViewMode('matrix');
            }}
          >
            {pl.tabWeekMatrix}
          </button>
        </div>
      }
    >
      {recurringHabits.length === 0 && todayOnlyHabits.length === 0 ? (
        <div className="planner-body">
          <div className="planner-empty-note">{pl.emptyAllTasks}</div>
        </div>
      ) : viewMode === 'weekday' ? (
        <div className="planner-body">
          {/* Yalnızca Haftanın 7 Günü (Tarihsiz, Saf Haftalık Döngü) */}
          <div className="planner-day-tabs" role="tablist">
            {ALL_WEEKDAYS.map((wd) => {
              const isSel = wd === selectedWeekday;
              const isToday = wd === todayWeekday;
              const count = recurringHabits.filter((h) =>
                isWeekdayActive(h, wd)
              ).length;

              return (
                <button
                  key={wd}
                  type="button"
                  role="tab"
                  aria-selected={isSel}
                  className={`planner-day-cell ${isSel ? 'is-selected' : ''} ${
                    isToday ? 'is-today' : ''
                  }`}
                  onClick={() => {
                    haptics.tapLight();
                    setConfirmDeleteId(null);
                    setSelectedWeekday(wd);
                  }}
                >
                  <span className="planner-day-name">
                    {t.calendar.weekdaysMonFirst[wd]}
                  </span>
                  <span className="planner-day-count">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="planner-day-section">
            <div className="planner-sec-head">
              <span className="micro-label">
                {t.calendar.weekdaysFullMonFirst[selectedWeekday]}
              </span>
              <span className="micro-label">
                [{activeForSelectedWeekday.length} {t.header.protocolUnit}]
              </span>
            </div>

            {activeForSelectedWeekday.length === 0 ? (
              <div className="planner-empty-note">{pl.emptyDayFlow}</div>
            ) : (
              <ul className="planner-task-list">
                {activeForSelectedWeekday.map((h) => (
                  <li key={h.id} className="planner-task-row">
                    <div className="planner-task-info">
                      <span className="planner-task-title">{h.name}</span>
                      {renderHabitSubmeta(h)}
                    </div>

                    {!disabled && (
                      <div className="planner-row-actions">
                        {!h.onlyDate && (
                          <Button
                            size="micro"
                            onClick={() => {
                              haptics.tapLight();
                              onToggleHabitWeekday(h.id, selectedWeekday);
                            }}
                          >
                            {pl.removeFromWeekdayBtn}
                          </Button>
                        )}
                        {renderEditDeleteControls(h.id)}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {!disabled && inactiveForSelectedWeekday.length > 0 && (
            <div className="planner-day-section">
              <span className="micro-label">{pl.inactiveForWeekdayLabel}</span>
              <ul className="planner-task-list is-inactive-pool">
                {inactiveForSelectedWeekday.map((h) => (
                  <li key={h.id} className="planner-task-row is-inactive-row">
                    <div className="planner-task-info">
                      <span className="planner-task-title">{h.name}</span>
                      {renderHabitSubmeta(h)}
                    </div>

                    <div className="planner-row-actions">
                      <Button
                        size="micro"
                        variant="inverted"
                        onClick={() => {
                          haptics.tapLight();
                          onToggleHabitWeekday(h.id, selectedWeekday);
                        }}
                      >
                        {pl.includeInWeekdayBtn}
                      </Button>
                      {renderEditDeleteControls(h.id)}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <div className="planner-body">
          <div className="micro-label">{pl.matrixHint}</div>

          <div className="planner-matrix-list">
            {recurringHabits.map((h) => {
              const allActive =
                !h.scheduleDays || h.scheduleDays.length >= 7;
              const noneActive =
                Array.isArray(h.scheduleDays) && h.scheduleDays.length === 0;
              const target = getHabitTargetCount(h);

              return (
                <div key={h.id} className="planner-matrix-row">
                  <div className="planner-matrix-meta">
                    <span className="planner-task-title">{h.name}</span>
                    <span className="habit-submeta">
                      <span
                        className="cat-tag"
                        data-cat={CATEGORY_CODES[h.category]}
                      >
                        {CATEGORY_CODES[h.category]} //{' '}
                        {t.categories[h.category]}
                      </span>
                      {h.additive && (
                        <span className="additive-inline-tag">
                          {target > 1 ? `${target}× ` : '+'}
                          {t.habits.additiveBadge}
                        </span>
                      )}
                      {allActive && (
                        <span className="micro-label">{pl.everyDayTag}</span>
                      )}
                      {noneActive && (
                        <span className="passive-inline-tag">
                          {pl.noDayTag}
                        </span>
                      )}
                    </span>
                  </div>

                  <div className="planner-matrix-controls">
                    <div className="planner-weekday-grid" role="group">
                      {ALL_WEEKDAYS.map((wd) => {
                        const active = isWeekdayActive(h, wd);
                        return (
                          <button
                            key={wd}
                            type="button"
                            disabled={disabled}
                            className={`weekday-dot-btn ${
                              active ? 'is-on' : ''
                            }`}
                            onClick={() => {
                              haptics.tapLight();
                              onToggleHabitWeekday(h.id, wd);
                            }}
                            title={t.calendar.weekdaysMonFirst[wd]}
                            aria-pressed={active}
                          >
                            {t.calendar.weekdaysSingle[wd]}
                          </button>
                        );
                      })}
                    </div>

                    {renderEditDeleteControls(h.id)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Panel>
  );
};
