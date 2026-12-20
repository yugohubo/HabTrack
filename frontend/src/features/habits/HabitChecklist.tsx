import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  buildCompletionLookup,
  computeHabitDayProgress,
  computeHabitStreaks,
  getHabitTargetCount,
  isHabitScheduledForDate,
} from '../../core/calculations';
import { CATEGORIES, CATEGORY_CODES } from '../../core/config';
import { haptics } from '../../core/platform/haptics';
import {
  Category,
  DailyPlanOverride,
  Habit,
  HabitCompletion,
} from '../../core/types';
import { useI18n } from '../../i18n';
import { Button } from '../../ui/Button';
import { Panel } from '../../ui/Panel';
import { HabitSettingsModal, HabitUpdatePatch } from './HabitSettingsModal';

interface HabitChecklistProps {
  habits: Habit[];
  completions: HabitCompletion[];
  dayOverrides?: Record<string, DailyPlanOverride>;
  todayStr: string;
  pairedHabitId: string | null;
  onToggleHabit: (habitId: string) => void;
  onDecrementHabit: (habitId: string) => void;
  onUpdateHabit: (habitId: string, patch: HabitUpdatePatch) => void;
  onMoveHabit: (habitId: string, direction: 'up' | 'down') => void;
  onReorderHabits: (orderedVisibleIds: string[]) => void;
  onModifyTodayFlow: (
    habitId: string,
    action: 'skip' | 'pull' | 'restore'
  ) => void;
  onDeleteHabit: (habitId: string) => void;
  onPairHabit: (habitId: string | null) => void;
}

const DRAG_HOLD_MS = 320;

export const HabitChecklist: React.FC<HabitChecklistProps> = ({
  habits,
  completions,
  dayOverrides,
  todayStr,
  pairedHabitId,
  onToggleHabit,
  onDecrementHabit,
  onUpdateHabit,
  onMoveHabit,
  onReorderHabits,
  onModifyTodayFlow,
  onDeleteHabit,
  onPairHabit,
}) => {
  const { t } = useI18n();
  const [selectedCategory, setSelectedCategory] = useState<Category | 'ALL'>('ALL');
  const [showDayFlex, setShowDayFlex] = useState<boolean>(false);
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [holdingHabitId, setHoldingHabitId] = useState<string | null>(null);

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOrderIds, setDragOrderIds] = useState<string[] | null>(null);

  const listRef = useRef<HTMLUListElement | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number; pointerId: number } | null>(
    null
  );
  const draggingIdRef = useRef<string | null>(null);
  const dragOrderRef = useRef<string[] | null>(null);
  const suppressNextClickRef = useRef<boolean>(false);

  const allUnarchivedHabits = useMemo(
    () => habits.filter((h) => !h.archived).sort((a, b) => a.order - b.order),
    [habits]
  );

  const completedTodayHabitIdSet = useMemo(() => {
    const s = new Set<string>();
    for (const c of completions) {
      if (c.date === todayStr) s.add(c.habitId);
    }
    return s;
  }, [completions, todayStr]);

  // Bugünün aktif akışında yer alan görevler (planlı olanlar + bugün tamamlanmış olanlar)
  const activeHabits = useMemo(
    () =>
      allUnarchivedHabits.filter(
        (h) =>
          isHabitScheduledForDate(h, todayStr, dayOverrides) ||
          completedTodayHabitIdSet.has(h.id)
      ),
    [allUnarchivedHabits, completedTodayHabitIdSet, dayOverrides, todayStr]
  );

  const todayOverride = dayOverrides?.[todayStr];

  const skippedTodayHabits = useMemo(() => {
    const skippedSet = new Set(todayOverride?.skippedHabitIds ?? []);
    return allUnarchivedHabits.filter(
      (h) => skippedSet.has(h.id) && !completedTodayHabitIdSet.has(h.id)
    );
  }, [allUnarchivedHabits, completedTodayHabitIdSet, todayOverride]);

  const offdayPullableHabits = useMemo(() => {
    const activeIdSet = new Set(activeHabits.map((h) => h.id));
    const skippedSet = new Set(todayOverride?.skippedHabitIds ?? []);
    return allUnarchivedHabits.filter(
      (h) => !h.onlyDate && !activeIdSet.has(h.id) && !skippedSet.has(h.id)
    );
  }, [activeHabits, allUnarchivedHabits, todayOverride]);

  const baseVisibleHabits = useMemo(() => {
    if (selectedCategory === 'ALL') return activeHabits;
    return activeHabits.filter((h) => h.category === selectedCategory);
  }, [activeHabits, selectedCategory]);

  const visibleHabits = useMemo(() => {
    if (!dragOrderIds) return baseVisibleHabits;
    const byId = new Map(baseVisibleHabits.map((h) => [h.id, h]));
    const ordered: Habit[] = [];
    for (const id of dragOrderIds) {
      const found = byId.get(id);
      if (found) ordered.push(found);
    }
    for (const h of baseVisibleHabits) {
      if (!dragOrderIds.includes(h.id)) ordered.push(h);
    }
    return ordered;
  }, [baseVisibleHabits, dragOrderIds]);

  const completionLookup = useMemo(
    () => buildCompletionLookup(completions),
    [completions]
  );

  const todayStatsByHabit = useMemo(() => {
    const map = new Map<string, { count: number; latestAt: string }>();
    for (const c of completions) {
      if (c.date !== todayStr) continue;
      const prev = map.get(c.habitId);
      if (!prev) {
        map.set(c.habitId, { count: 1, latestAt: c.completedAt });
      } else {
        map.set(c.habitId, {
          count: prev.count + 1,
          latestAt:
            c.completedAt > prev.latestAt ? c.completedAt : prev.latestAt,
        });
      }
    }
    return map;
  }, [completions, todayStr]);

  const today = useMemo(() => new Date(), []);

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldingHabitId(null);
  };

  useEffect(() => {
    if (!draggingId) return;
    const preventTouchScroll = (ev: TouchEvent) => {
      ev.preventDefault();
    };
    document.addEventListener('touchmove', preventTouchScroll, { passive: false });
    return () => {
      document.removeEventListener('touchmove', preventTouchScroll);
    };
  }, [draggingId]);

  const finishDragOrHold = () => {
    const wasDraggingOrHolding =
      draggingIdRef.current !== null || holdTimerRef.current !== null;
    clearHoldTimer();
    pointerStartRef.current = null;
    if (draggingIdRef.current && dragOrderRef.current) {
      const committedOrder = dragOrderRef.current;
      draggingIdRef.current = null;
      dragOrderRef.current = null;
      setDraggingId(null);
      setDragOrderIds(null);
      onReorderHabits(committedOrder);
    } else {
      draggingIdRef.current = null;
      dragOrderRef.current = null;
      setDraggingId(null);
      setDragOrderIds(null);
    }
    if (wasDraggingOrHolding && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

  const handleRowPointerDown = (
    habitId: string,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (baseVisibleHabits.length < 2) return;

    suppressNextClickRef.current = false;
    const pid = e.pointerId;
    const targetEl = e.currentTarget;
    pointerStartRef.current = { x: e.clientX, y: e.clientY, pointerId: pid };
    setHoldingHabitId(habitId);

    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      suppressNextClickRef.current = true;
      setHoldingHabitId(null);

      const initialIds = baseVisibleHabits.map((h) => h.id);
      draggingIdRef.current = habitId;
      dragOrderRef.current = initialIds;
      setDraggingId(habitId);
      setDragOrderIds(initialIds);
      haptics.longPressReady();

      try {
        targetEl.setPointerCapture(pid);
      } catch {
        // Yoksay
      }
    }, DRAG_HOLD_MS);
  };

  const handleRowPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (draggingIdRef.current && dragOrderRef.current && listRef.current) {
      e.preventDefault();
      const activeId = draggingIdRef.current;
      const currentOrder = dragOrderRef.current;
      const currentIndex = currentOrder.indexOf(activeId);
      if (currentIndex === -1) return;

      const items = Array.from(
        listRef.current.querySelectorAll<HTMLLIElement>('li[data-habit-id]')
      );

      for (let i = 0; i < items.length; i += 1) {
        if (i === currentIndex) continue;
        const rect = items[i].getBoundingClientRect();
        const midY = rect.top + rect.height / 2;
        const shouldMoveUp = i < currentIndex && e.clientY < midY;
        const shouldMoveDown = i > currentIndex && e.clientY > midY;

        if (shouldMoveUp || shouldMoveDown) {
          const nextOrder = [...currentOrder];
          const [moved] = nextOrder.splice(currentIndex, 1);
          nextOrder.splice(i, 0, moved);
          dragOrderRef.current = nextOrder;
          setDragOrderIds(nextOrder);
          haptics.tapLight();
          break;
        }
      }
      return;
    }

    if (!pointerStartRef.current) return;
    const dx = Math.abs(e.clientX - pointerStartRef.current.x);
    const dy = Math.abs(e.clientY - pointerStartRef.current.y);
    if (dx > 10 || dy > 10) {
      clearHoldTimer();
      pointerStartRef.current = null;
    }
  };

  const editingHabit = useMemo(
    () => activeHabits.find((h) => h.id === editingHabitId) ?? null,
    [activeHabits, editingHabitId]
  );

  const editingIndex = editingHabit
    ? activeHabits.findIndex((h) => h.id === editingHabit.id)
    : -1;

  const totalCompletedToday = activeHabits.filter((h) => {
    const cnt = todayStatsByHabit.get(h.id)?.count ?? 0;
    return computeHabitDayProgress(h, cnt).isSatisfied;
  }).length;
  const allLocked =
    activeHabits.length > 0 && totalCompletedToday === activeHabits.length;

  return (
    <>
      <Panel
        ariaLabel={t.habits.ariaLabel}
        title={t.habits.panelTitle}
        centerTitle
      >
        <div
          className="category-strip"
          role="tablist"
          aria-label={t.habits.filterAriaLabel}
        >
          <Button
            size="micro"
            className="cat-chip"
            active={selectedCategory === 'ALL'}
            onClick={() => setSelectedCategory('ALL')}
          >
            {t.habits.filterAll} [{totalCompletedToday}/{activeHabits.length}]
          </Button>
          {CATEGORIES.map((cat) => {
            const catHabits = activeHabits.filter((h) => h.category === cat);
            const catDone = catHabits.filter((h) => {
              const cnt = todayStatsByHabit.get(h.id)?.count ?? 0;
              return computeHabitDayProgress(h, cnt).isSatisfied;
            }).length;
            return (
              <Button
                key={cat}
                size="micro"
                className="cat-chip"
                active={selectedCategory === cat}
                onClick={() => setSelectedCategory(cat)}
              >
                {t.categories[cat]} [{catDone}/{catHabits.length}]
              </Button>
            );
          })}
        </div>

        {visibleHabits.length === 0 ? (
          <div className="empty-protocol">{t.habits.emptyCategoryState}</div>
        ) : (
          <ul
            ref={listRef}
            className={`checklist-ul ${draggingId ? 'is-reordering' : ''}`}
          >
            {visibleHabits.map((habit) => {
              const stat = todayStatsByHabit.get(habit.id);
              const todayCount = stat?.count ?? 0;
              const isAdditive = Boolean(habit.additive);
              const targetCount = getHabitTargetCount(habit);
              const { isSatisfied } = computeHabitDayProgress(habit, todayCount);
              const isCompleted = isAdditive ? isSatisfied : todayCount > 0;
              const isPaired = pairedHabitId === habit.id;
              const isHolding = holdingHabitId === habit.id;
              const isDragging = draggingId === habit.id;
              const { current } = computeHabitStreaks(
                habit,
                completionLookup,
                today,
                dayOverrides
              );

              let timeStampText = '';
              if (stat) {
                const dt = new Date(stat.latestAt);
                if (!Number.isNaN(dt.getTime())) {
                  timeStampText = `${String(dt.getHours()).padStart(
                    2,
                    '0'
                  )}:${String(dt.getMinutes()).padStart(2, '0')}`;
                }
              }

              const rowStateClass = isAdditive
                ? isSatisfied
                  ? 'additive-done'
                  : todayCount > 0
                  ? 'additive-partial'
                  : ''
                : isCompleted
                ? 'completed'
                : '';

              const checkBoxDisplay = isAdditive
                ? targetCount > 1
                  ? `${todayCount}/${targetCount}`
                  : todayCount === 0
                  ? '+'
                  : `×${todayCount}`
                : '✓';

              return (
                <li
                  key={habit.id}
                  data-habit-id={habit.id}
                  className={`habit-item ${rowStateClass} ${
                    isPaired ? 'is-paired' : ''
                  } ${isHolding ? 'is-holding' : ''} ${
                    isDragging ? 'is-dragging' : ''
                  }`}
                >
                  {/* Sol Dokunma Alanı: Yalnızca kutucuğa basınca tamamlar (yanlışlıkla tamamlamayı önler) */}
                  <button
                    type="button"
                    className="habit-check-btn"
                    onClick={() => onToggleHabit(habit.id)}
                    aria-pressed={isCompleted}
                    title={t.habits.toggleCheckTitle}
                    aria-label={`${t.habits.toggleCheckTitle}: ${habit.name}`}
                  >
                    <span
                      className={`check-box ${
                        isAdditive ? 'is-additive-box' : ''
                      }`}
                      aria-hidden="true"
                    >
                      {checkBoxDisplay}
                    </span>
                  </button>

                  {/* Ana Satır Gövdesi: Dokun -> Odağa Bağla/Çıkar | Basılı Tut -> Sürükle-Bırak Sırala */}
                  <button
                    type="button"
                    className="habit-tap-target"
                    onPointerDown={(e) => handleRowPointerDown(habit.id, e)}
                    onPointerMove={handleRowPointerMove}
                    onPointerUp={finishDragOrHold}
                    onPointerCancel={finishDragOrHold}
                    onContextMenu={(e) => {
                      e.preventDefault();
                    }}
                    onClick={() => {
                      if (suppressNextClickRef.current) {
                        suppressNextClickRef.current = false;
                        return;
                      }
                      if (isCompleted && !isAdditive) {
                        return;
                      }
                      haptics.tapLight();
                      if (isPaired) {
                        onPairHabit(null);
                      } else {
                        onPairHabit(habit.id);
                      }
                    }}
                    title={t.habits.pairQuickTitle}
                  >
                    <span className="habit-body">
                      <span className="habit-title">{habit.name}</span>
                      <span className="habit-submeta">
                        <span
                          className="cat-tag"
                          data-cat={CATEGORY_CODES[habit.category]}
                        >
                          {CATEGORY_CODES[habit.category]} //{' '}
                          {t.categories[habit.category]}
                        </span>
                        {isAdditive && (
                          <span className="additive-inline-tag">
                            {targetCount > 1
                              ? `${targetCount}${t.habits.settings.targetUnitSuffix} `
                              : '+'}
                            {t.habits.additiveBadge}
                          </span>
                        )}
                        {habit.onlyDate === todayStr && (
                          <span className="additive-inline-tag">
                            {t.habits.onlyTodayBadge}
                          </span>
                        )}
                        {!habit.onlyDate &&
                          todayOverride?.addedHabitIds?.includes(habit.id) && (
                            <span className="additive-inline-tag">
                              {t.habits.pulledTodayBadge}
                            </span>
                          )}
                        {isPaired && (
                          <span className="paired-inline-tag">
                            ◎ {t.habits.pairedBadge}
                          </span>
                        )}
                        {habit.focusMinutes && (
                          <span>
                            {habit.focusMinutes}
                            {t.focus.minuteSuffix}
                          </span>
                        )}
                        <span
                          className={current > 0 ? 'streak-badge-active' : ''}
                        >
                          {t.habits.streakPrefix}{' '}
                          {String(current).padStart(2, '0')}
                          {t.habits.dayShortSuffix}
                        </span>
                        {timeStampText && (
                          <span>
                            {t.habits.lockedTimePrefix} {timeStampText}
                          </span>
                        )}
                      </span>
                    </span>
                  </button>

                  {/* Birikimli görevde yanlış dokunuşu geri alma (−1) butonu */}
                  {isAdditive && todayCount > 0 && (
                    <button
                      type="button"
                      className="habit-dec-btn"
                      onClick={() => onDecrementHabit(habit.id)}
                      title={t.habits.decrementAdditiveTitle}
                      aria-label={t.habits.decrementAdditiveTitle}
                    >
                      −
                    </button>
                  )}

                  {/* Doğrudan Görev Ayarları Butonu (1 dokunuşla açılır) */}
                  <button
                    type="button"
                    className="habit-settings-btn"
                    onClick={() => {
                      haptics.tapLight();
                      setEditingHabitId(habit.id);
                    }}
                    title={t.habits.settingsQuickTitle}
                    aria-label={t.habits.settingsQuickTitle}
                  >
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 16 16"
                      fill="none"
                      aria-hidden="true"
                    >
                      <line
                        x1="2.5"
                        y1="5"
                        x2="13.5"
                        y2="5"
                        stroke="currentColor"
                        strokeWidth="1.25"
                        strokeLinecap="round"
                      />
                      <circle
                        cx="6"
                        cy="5"
                        r="1.7"
                        fill="var(--bg-surface)"
                        stroke="currentColor"
                        strokeWidth="1.25"
                      />
                      <line
                        x1="2.5"
                        y1="11"
                        x2="13.5"
                        y2="11"
                        stroke="currentColor"
                        strokeWidth="1.25"
                      />
                      <circle
                        cx="10.2"
                        cy="11"
                        r="1.7"
                        fill="var(--bg-surface)"
                        stroke="currentColor"
                        strokeWidth="1.25"
                      />
                    </svg>
                  </button>

                  {/* Basılı Tutma Görsel İlerleme İzi */}
                  <span className="hold-progress-line" aria-hidden="true" />
                </li>
              );
            })}
          </ul>
        )}

        {(skippedTodayHabits.length > 0 || offdayPullableHabits.length > 0) && (
          <div className="day-flex-footer">
            <button
              type="button"
              className="day-flex-toggle"
              onClick={() => {
                haptics.tapLight();
                setShowDayFlex((s) => !s);
              }}
            >
              <span>
                {showDayFlex
                  ? t.habits.dayFlexToggleClose
                  : `${t.habits.dayFlexToggleOpen} [${
                      skippedTodayHabits.length + offdayPullableHabits.length
                    }]`}
              </span>
              <span>{showDayFlex ? '▴' : '▾'}</span>
            </button>

            {showDayFlex && (
              <div className="day-flex-drawer">
                <span className="micro-label">{t.habits.dayFlexHint}</span>

                {skippedTodayHabits.length > 0 && (
                  <div className="planner-flex-box">
                    <span className="micro-label">
                      {t.habits.dayFlexSkippedLabel}
                    </span>
                    <div className="planner-chip-pool">
                      {skippedTodayHabits.map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          className="planner-flex-chip is-skipped-chip"
                          onClick={() => {
                            haptics.tapLight();
                            onModifyTodayFlow(h.id, 'restore');
                          }}
                        >
                          <span>{h.name}</span>
                          <strong>{t.habits.dayFlexRestoreBtn}</strong>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {offdayPullableHabits.length > 0 && (
                  <div className="planner-flex-box">
                    <span className="micro-label">
                      {t.habits.dayFlexOffdayLabel}
                    </span>
                    <div className="planner-chip-pool">
                      {offdayPullableHabits.map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          className="planner-flex-chip"
                          onClick={() => {
                            haptics.tapLight();
                            onModifyTodayFlow(h.id, 'pull');
                          }}
                        >
                          <span>{h.name}</span>
                          <strong>{t.habits.dayFlexPullBtn}</strong>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {allLocked && (
          <div className="all-locked-banner" role="status">
            {t.habits.allLockedBanner}
          </div>
        )}
      </Panel>

      {editingHabit && (
        <HabitSettingsModal
          habit={editingHabit}
          canMoveUp={editingIndex > 0}
          canMoveDown={
            editingIndex !== -1 && editingIndex < activeHabits.length - 1
          }
          onSave={onUpdateHabit}
          onMove={onMoveHabit}
          onPairWithFocus={(id, patch) => {
            onUpdateHabit(id, patch);
            onPairHabit(id);
          }}
          onSkipForToday={(id) => {
            if (pairedHabitId === id) {
              onPairHabit(null);
            }
            onModifyTodayFlow(id, 'skip');
          }}
          onDelete={(id) => {
            if (pairedHabitId === id) {
              onPairHabit(null);
            }
            onDeleteHabit(id);
          }}
          onClose={() => setEditingHabitId(null)}
        />
      )}
    </>
  );
};
