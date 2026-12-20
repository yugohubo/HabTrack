import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeDailyProgress,
  computeHabitDayProgress,
  isHabitScheduledForDate,
} from './core/calculations';
import { formatLocalDate } from './core/config';
import { haptics } from './core/platform/haptics';
import { flowNotifications } from './core/platform/notifications';
import { localHabitRepository } from './core/storage/repository';
import {
  DailyPlanOverride,
  HabTrackSnapshot,
  UILayer,
  WeekdayIndex,
} from './core/types';
import {
  FocusDeck,
  loadPersistedPairedHabitId,
} from './features/focus/FocusDeck';
import { FramePage } from './features/frame/FramePage';
import { DayOverrideAction } from './features/frame/WeeklyFlowPlanner';
import { NewHabitPayload } from './features/habits/AddHabitForm';
import { HabitChecklist } from './features/habits/HabitChecklist';
import { HabitUpdatePatch } from './features/habits/HabitSettingsModal';
import { DailyImprintBar } from './features/imprint/DailyImprintBar';
import { useI18n } from './i18n';
import { Button } from './ui/Button';
import { SubliminalNav } from './ui/SubliminalNav';
import { useTheme } from './ui/ThemeProvider';

function createUniqueId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const App: React.FC = () => {
  const { t } = useI18n();
  const { isLight, setTheme } = useTheme();
  const [snapshot, setSnapshot] = useState<HabTrackSnapshot>(() =>
    localHabitRepository.load()
  );
  const snapshotRef = useRef<HabTrackSnapshot>(snapshot);
  snapshotRef.current = snapshot;
  const [activeLayer, setActiveLayer] = useState<UILayer>('flow');
  const [isLockedIn, setIsLockedIn] = useState<boolean>(false);
  const [pairedHabitId, setPairedHabitId] = useState<string | null>(() =>
    loadPersistedPairedHabitId()
  );
  const [pendingPairHabitId, setPendingPairHabitId] = useState<string | null>(
    null
  );
  const completedSessionTsSetRef = useRef<Set<number>>(new Set());
  const [isStorageDurable, setIsStorageDurable] = useState<boolean>(false);

  // Flow <-> Frame geçişlerinde her zaman sayfanın en üstünden başla
  useEffect(() => {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [activeLayer]);

  // Cihazda kalıcı depolamayı etkinleştir, bildirim iznini hazırla ve gerekirse IndexedDB yedeğinden kurtar
  useEffect(() => {
    void flowNotifications.initOnLaunch();
    void localHabitRepository.requestDurableStorage().then(setIsStorageDurable);
    void localHabitRepository.hydrateDurable().then((idbSnap) => {
      if (!idbSnap) return;
      setSnapshot((current) => localHabitRepository.reconcile(current, idbSnap));
    });
  }, []);

  const today = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => formatLocalDate(today), [today]);

  const todayImprint = useMemo(() => {
    return snapshot.imprints.find((imp) => imp.date === todayStr)?.note ?? '';
  }, [snapshot.imprints, todayStr]);

  const formattedHeaderDate = useMemo(() => {
    const dayNum = String(today.getDate()).padStart(2, '0');
    const mon = t.calendar.monthsShort[today.getMonth()];
    const yr = today.getFullYear();
    const dow = t.calendar.weekdaysSunFirst[today.getDay()];
    return `${dayNum} ${mon} ${yr} // ${dow}`;
  }, [today, t.calendar.monthsShort, t.calendar.weekdaysSunFirst]);

  useEffect(() => {
    localHabitRepository.save(snapshot);
  }, [snapshot]);

  const todayCountsByHabit = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of snapshot.completions) {
      if (c.date === todayStr) {
        map.set(c.habitId, (map.get(c.habitId) ?? 0) + 1);
      }
    }
    return map;
  }, [snapshot.completions, todayStr]);

  const activeHabits = useMemo(
    () =>
      snapshot.habits
        .filter(
          (h) =>
            !h.archived &&
            (isHabitScheduledForDate(h, todayStr, snapshot.dayOverrides) ||
              todayCountsByHabit.has(h.id))
        )
        .sort((a, b) => a.order - b.order),
    [snapshot.dayOverrides, snapshot.habits, todayCountsByHabit, todayStr]
  );

  // Bağlı görev arşivlenmişse veya tekil olup başka yerden tamamlanmışsa temizle
  useEffect(() => {
    if (!pairedHabitId) return;
    const found = activeHabits.find((h) => h.id === pairedHabitId);
    if (!found) {
      setPairedHabitId(null);
      return;
    }
    if (!found.additive && (todayCountsByHabit.get(found.id) ?? 0) > 0) {
      setPairedHabitId(null);
    }
  }, [activeHabits, pairedHabitId, todayCountsByHabit]);

  // Odak değiştirme onay penceresinde Escape kısayolu
  useEffect(() => {
    if (!pendingPairHabitId) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPendingPairHabitId(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [pendingPairHabitId]);

  const handleRequestPairHabit = useCallback(
    (nextHabitId: string | null) => {
      if (nextHabitId === null || nextHabitId === pairedHabitId) {
        setPairedHabitId(nextHabitId);
        if (nextHabitId !== null) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }

      const currentPaired = pairedHabitId
        ? activeHabits.find((h) => h.id === pairedHabitId) ?? null
        : null;

      if (currentPaired) {
        setPendingPairHabitId(nextHabitId);
        return;
      }

      setPairedHabitId(nextHabitId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [activeHabits, pairedHabitId]
  );

  const { completedCount: completedTodayCount, percentage: completionPct } =
    useMemo(
      () =>
        computeDailyProgress(activeHabits, snapshot.completions, todayStr),
      [activeHabits, snapshot.completions, todayStr]
    );

  const handleToggleHabit = useCallback(
    (habitId: string) => {
      setSnapshot((prev) => {
        const habit = prev.habits.find((h) => h.id === habitId);
        const isAdditive = Boolean(habit?.additive);
        const exists = prev.completions.some(
          (c) => c.habitId === habitId && c.date === todayStr
        );

        // Birikimli görevde her dokunuş +1 tekrar ekler; tekil görevde aç/kapat yapar
        const shouldAppend = isAdditive || !exists;

        const removedKeysToAdd: string[] = shouldAppend
          ? []
          : prev.completions
              .filter((c) => c.habitId === habitId && c.date === todayStr)
              .map((c) => `${c.habitId}::${c.date}::${c.completedAt}`);

        const nextTombstones =
          removedKeysToAdd.length > 0
            ? Array.from(
                new Set([
                  ...(prev.removedCompletionKeys ?? []),
                  ...removedKeysToAdd,
                ])
              ).slice(-500)
            : prev.removedCompletionKeys;

        if (shouldAppend && !isAdditive) {
          setPairedHabitId((cur) => (cur === habitId ? null : cur));
        }

        const nextCompletions = shouldAppend
          ? [
              ...prev.completions,
              {
                habitId,
                date: todayStr,
                completedAt: new Date().toISOString(),
              },
            ]
          : prev.completions.filter(
              (c) => !(c.habitId === habitId && c.date === todayStr)
            );

        if (shouldAppend) {
          const activeIds = new Set(
            prev.habits.filter((h) => !h.archived).map((h) => h.id)
          );
          const prevDoneCount = new Set(
            prev.completions
              .filter((c) => c.date === todayStr && activeIds.has(c.habitId))
              .map((c) => c.habitId)
          ).size;
          const doneTodayCount = new Set(
            nextCompletions
              .filter((c) => c.date === todayStr && activeIds.has(c.habitId))
              .map((c) => c.habitId)
          ).size;
          if (
            activeIds.size > 0 &&
            doneTodayCount === activeIds.size &&
            prevDoneCount < activeIds.size
          ) {
            haptics.celebrateSuccess();
          } else {
            haptics.lockHabit(true);
          }
        } else {
          haptics.lockHabit(false);
        }

        return {
          ...prev,
          completions: nextCompletions,
          removedCompletionKeys: nextTombstones,
        };
      });
    },
    [todayStr]
  );

  const handleDecrementHabit = useCallback(
    (habitId: string) => {
      haptics.lockHabit(false);
      setSnapshot((prev) => {
        let removeIdx = -1;
        for (let i = prev.completions.length - 1; i >= 0; i -= 1) {
          const c = prev.completions[i];
          if (c.habitId === habitId && c.date === todayStr) {
            removeIdx = i;
            break;
          }
        }
        if (removeIdx === -1) return prev;
        const removedItem = prev.completions[removeIdx];
        const tombstoneKey = `${removedItem.habitId}::${removedItem.date}::${removedItem.completedAt}`;
        const nextCompletions = [...prev.completions];
        nextCompletions.splice(removeIdx, 1);
        const nextTombstones = Array.from(
          new Set([...(prev.removedCompletionKeys ?? []), tombstoneKey])
        ).slice(-500);
        return {
          ...prev,
          completions: nextCompletions,
          removedCompletionKeys: nextTombstones,
        };
      });
    },
    [todayStr]
  );

  const handleCompletePairedHabit = useCallback(
    (habitId: string) => {
      const targetHabit = snapshotRef.current.habits.find(
        (h) => h.id === habitId
      );
      const isAdditive = Boolean(targetHabit?.additive);
      const currentTodayCount = snapshotRef.current.completions.filter(
        (c) => c.habitId === habitId && c.date === todayStr
      ).length;
      const shouldUnpairAfter = targetHabit
        ? !isAdditive ||
          computeHabitDayProgress(targetHabit, currentTodayCount + 1).isSatisfied
        : true;

      setSnapshot((prev) => {
        const habit = prev.habits.find((h) => h.id === habitId);
        const additiveFlag = Boolean(habit?.additive);
        const alreadyDone = prev.completions.some(
          (c) => c.habitId === habitId && c.date === todayStr
        );
        if (!additiveFlag && alreadyDone) return prev;

        haptics.lockHabit(true);
        return {
          ...prev,
          completions: [
            ...prev.completions,
            {
              habitId,
              date: todayStr,
              completedAt: new Date().toISOString(),
            },
          ],
        };
      });

      if (shouldUnpairAfter) {
        setPairedHabitId(null);
      }
    },
    [todayStr]
  );

  const handleAddHabit = useCallback(
    (payload: NewHabitPayload) => {
      const newId = createUniqueId('hab');
      setSnapshot((prev) => {
        const nextOrder =
          prev.habits.length === 0
            ? 0
            : Math.max(...prev.habits.map((h) => h.order)) + 1;

        return {
          ...prev,
          habits: [
            ...prev.habits,
            {
              id: newId,
              name: payload.name,
              category: payload.category,
              focusMinutes: payload.focusMinutes,
              additive: Boolean(payload.additive),
              targetCount: payload.additive ? payload.targetCount : undefined,
              scheduleDays: payload.scheduleDays,
              onlyDate: payload.onlyToday ? todayStr : undefined,
              createdAt: new Date().toISOString(),
              order: nextOrder,
            },
          ],
        };
      });

      if (payload.pairImmediately) {
        setActiveLayer('flow');
        handleRequestPairHabit(newId);
      }
    },
    [handleRequestPairHabit, todayStr]
  );

  const handleUpdateHabit = useCallback(
    (habitId: string, patch: HabitUpdatePatch) => {
      setSnapshot((prev) => ({
        ...prev,
        habits: prev.habits.map((h) =>
          h.id === habitId
            ? {
                ...h,
                name: patch.name,
                category: patch.category,
                focusMinutes: patch.focusMinutes,
                additive: Boolean(patch.additive),
                targetCount: patch.additive ? patch.targetCount : undefined,
                scheduleDays: h.onlyDate ? undefined : patch.scheduleDays,
              }
            : h
        ),
      }));
    },
    []
  );

  const handleMoveHabit = useCallback(
    (habitId: string, direction: 'up' | 'down') => {
      setSnapshot((prev) => {
        const visible = prev.habits
          .filter((h) => !h.archived)
          .sort((a, b) => a.order - b.order);
        const idx = visible.findIndex((h) => h.id === habitId);
        if (idx === -1) return prev;
        const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (swapIdx < 0 || swapIdx >= visible.length) return prev;

        const reordered = [...visible];
        const [moved] = reordered.splice(idx, 1);
        reordered.splice(swapIdx, 0, moved);

        const orderMap = new Map<string, number>();
        reordered.forEach((h, i) => orderMap.set(h.id, i));

        return {
          ...prev,
          habits: prev.habits.map((h) =>
            orderMap.has(h.id) ? { ...h, order: orderMap.get(h.id)! } : h
          ),
        };
      });
    },
    []
  );

  const handleReorderHabits = useCallback((orderedVisibleIds: string[]) => {
    setSnapshot((prev) => {
      const visible = prev.habits
        .filter((h) => !h.archived)
        .sort((a, b) => a.order - b.order);
      const subsetPositions: number[] = [];
      const idSet = new Set(orderedVisibleIds);
      visible.forEach((h, idx) => {
        if (idSet.has(h.id)) subsetPositions.push(idx);
      });
      if (subsetPositions.length !== orderedVisibleIds.length) return prev;

      const byId = new Map(visible.map((h) => [h.id, h]));
      const nextVisible = [...visible];
      orderedVisibleIds.forEach((id, i) => {
        const item = byId.get(id);
        if (item) {
          nextVisible[subsetPositions[i]] = item;
        }
      });

      const orderMap = new Map<string, number>();
      nextVisible.forEach((h, idx) => orderMap.set(h.id, idx));

      return {
        ...prev,
        habits: prev.habits.map((h) =>
          orderMap.has(h.id) ? { ...h, order: orderMap.get(h.id)! } : h
        ),
      };
    });
  }, []);

  const handleDeleteHabit = useCallback((habitId: string) => {
    setPairedHabitId((cur) => (cur === habitId ? null : cur));
    setPendingPairHabitId((cur) => (cur === habitId ? null : cur));

    setSnapshot((prev) => {
      const cleanedOverrides: Record<string, DailyPlanOverride> = {};
      if (prev.dayOverrides) {
        for (const [ds, ov] of Object.entries(prev.dayOverrides)) {
          const added = ov.addedHabitIds?.filter((id) => id !== habitId);
          const skipped = ov.skippedHabitIds?.filter((id) => id !== habitId);
          if ((added && added.length > 0) || (skipped && skipped.length > 0)) {
            cleanedOverrides[ds] = {
              addedHabitIds: added && added.length > 0 ? added : undefined,
              skippedHabitIds: skipped && skipped.length > 0 ? skipped : undefined,
            };
          }
        }
      }

      return {
        ...prev,
        habits: prev.habits.filter((h) => h.id !== habitId),
        completions: prev.completions.filter((c) => c.habitId !== habitId),
        removedCompletionKeys: (prev.removedCompletionKeys ?? []).filter(
          (k) => !k.startsWith(`${habitId}::`)
        ),
        dayOverrides: cleanedOverrides,
      };
    });
  }, []);

  const handleToggleHabitWeekday = useCallback(
    (habitId: string, weekday: WeekdayIndex) => {
      setSnapshot((prev) => ({
        ...prev,
        habits: prev.habits.map((h) => {
          if (h.id !== habitId || h.onlyDate) return h;
          const current: WeekdayIndex[] = Array.isArray(h.scheduleDays)
            ? [...h.scheduleDays]
            : [0, 1, 2, 3, 4, 5, 6];
          const next: WeekdayIndex[] = current.includes(weekday)
            ? current.filter((d) => d !== weekday)
            : ([...current, weekday].sort((a, b) => a - b) as WeekdayIndex[]);
          return {
            ...h,
            scheduleDays: next.length === 7 ? undefined : next,
          };
        }),
      }));
    },
    []
  );

  const handleModifyDateFlow = useCallback(
    (dateStr: string, habitId: string, action: DayOverrideAction) => {
      setSnapshot((prev) => {
        const existingMap = prev.dayOverrides ?? {};
        const cur: DailyPlanOverride = existingMap[dateStr] ?? {};
        const added = new Set(cur.addedHabitIds ?? []);
        const skipped = new Set(cur.skippedHabitIds ?? []);

        if (action === 'skip') {
          if (added.has(habitId)) {
            added.delete(habitId);
          } else {
            skipped.add(habitId);
          }
        } else if (action === 'pull') {
          skipped.delete(habitId);
          added.add(habitId);
        } else if (action === 'restore') {
          skipped.delete(habitId);
        }

        const nextOverrides = { ...existingMap };
        if (added.size === 0 && skipped.size === 0) {
          delete nextOverrides[dateStr];
        } else {
          nextOverrides[dateStr] = {
            addedHabitIds: added.size > 0 ? Array.from(added) : undefined,
            skippedHabitIds: skipped.size > 0 ? Array.from(skipped) : undefined,
          };
        }

        return {
          ...prev,
          dayOverrides: nextOverrides,
        };
      });
    },
    []
  );

  const handleFocusSessionComplete = useCallback(
    (
      durationMinutes: number,
      completedHabitId?: string,
      sessionEndTs?: number
    ) => {
      if (typeof sessionEndTs === 'number') {
        if (completedSessionTsSetRef.current.has(sessionEndTs)) {
          return;
        }
        completedSessionTsSetRef.current.add(sessionEndTs);
      }

      const deterministicSessionId =
        typeof sessionEndTs === 'number'
          ? `focus-${sessionEndTs}`
          : createUniqueId('focus');

      // Daha önce kalıcı depolamaya işlenmiş bir oturumsa ikinci kez sayma
      if (
        typeof sessionEndTs === 'number' &&
        snapshotRef.current.focusSessions.some(
          (s) => s.id === deterministicSessionId
        )
      ) {
        return;
      }

      haptics.celebrateSuccess();
      const nowIso = new Date().toISOString();
      const targetHabit = completedHabitId
        ? snapshotRef.current.habits.find((h) => h.id === completedHabitId)
        : undefined;
      const currentTodayCount = completedHabitId
        ? snapshotRef.current.completions.filter(
            (c) => c.habitId === completedHabitId && c.date === todayStr
          ).length
        : 0;
      const shouldUnpairAfter = Boolean(
        completedHabitId &&
          targetHabit &&
          (!targetHabit.additive ||
            computeHabitDayProgress(targetHabit, currentTodayCount + 1)
              .isSatisfied)
      );

      setSnapshot((prev) => {
        if (
          typeof sessionEndTs === 'number' &&
          prev.focusSessions.some((s) => s.id === deterministicSessionId)
        ) {
          return prev;
        }

        let nextCompletions = prev.completions;
        if (completedHabitId) {
          const habit = prev.habits.find((h) => h.id === completedHabitId);
          const isAdditive = Boolean(habit?.additive);
          const alreadyDone = prev.completions.some(
            (c) => c.habitId === completedHabitId && c.date === todayStr
          );
          if (isAdditive || !alreadyDone) {
            nextCompletions = [
              ...prev.completions,
              {
                habitId: completedHabitId,
                date: todayStr,
                completedAt: nowIso,
              },
            ];
          }
        }

        return {
          ...prev,
          completions: nextCompletions,
          focusSessions: [
            ...prev.focusSessions,
            {
              id: deterministicSessionId,
              date: todayStr,
              durationMinutes,
              habitId: completedHabitId,
              completedAt: nowIso,
            },
          ],
        };
      });

      if (shouldUnpairAfter) {
        setPairedHabitId(null);
      }
    },
    [todayStr]
  );

  const handleSaveImprint = useCallback(
    (rawNote: string) => {
      const cleaned = rawNote.trim();
      setSnapshot((prev) => {
        const others = prev.imprints.filter((imp) => imp.date !== todayStr);
        const nextImprints = cleaned
          ? [
              ...others,
              {
                date: todayStr,
                note: cleaned,
                updatedAt: new Date().toISOString(),
              },
            ]
          : others;
        return {
          ...prev,
          imprints: nextImprints,
        };
      });
    },
    [todayStr]
  );

  const handleExportJson = useCallback(() => {
    const json = localHabitRepository.exportJson(snapshot);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `habtrack-experiencia-${todayStr}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }, [snapshot, todayStr]);

  const handleImportJsonFile = useCallback(async (file: File): Promise<boolean> => {
    try {
      const text = await file.text();
      const imported = localHabitRepository.parseImportJson(text);
      if (!imported) return false;
      localHabitRepository.save(imported);
      setPairedHabitId(null);
      setSnapshot(imported);
      return true;
    } catch {
      return false;
    }
  }, []);

  const handleResetStarter = useCallback(() => {
    const fresh = localHabitRepository.resetToStarter();
    setPairedHabitId(null);
    setSnapshot(fresh);
  }, []);

  const currentPairedHabitObj = useMemo(
    () =>
      pairedHabitId
        ? snapshot.habits.find((h) => h.id === pairedHabitId) ?? null
        : null,
    [pairedHabitId, snapshot.habits]
  );

  const pendingPairHabitObj = useMemo(
    () =>
      pendingPairHabitId
        ? snapshot.habits.find((h) => h.id === pendingPairHabitId) ?? null
        : null,
    [pendingPairHabitId, snapshot.habits]
  );

  return (
    <>
      <div
        className={`noir-shell ${
          isLockedIn && activeLayer === 'flow' ? 'in-deep-flow' : ''
        }`}
      >
        <header className="noir-header dimmable-chrome">
          <div className="header-top-row">
            <div className="brand-cluster">
              <span
                className={`status-beacon ${isLockedIn ? 'locked' : ''}`}
                aria-hidden="true"
              />
              <h1 className="brand-wordmark">{t.brand.name}</h1>
              <span className="subliminal-whisper">{t.brand.essence}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className="date-readout">{formattedHeaderDate}</span>
              <div
                className="theme-pill-switch"
                role="group"
                aria-label={t.brand.themeToggleAria}
              >
                <button
                  type="button"
                  className={`theme-pill-opt ${!isLight ? 'active' : ''}`}
                  onClick={() => setTheme('dark')}
                >
                  {t.brand.themeDark}
                </button>
                <button
                  type="button"
                  className={`theme-pill-opt ${isLight ? 'active' : ''}`}
                  onClick={() => setTheme('light')}
                >
                  {t.brand.themeLight}
                </button>
              </div>
            </div>
          </div>

          <div className="daily-rail-block">
            <div className="rail-meta">
              <span className="rail-meta-label">
                {t.header.dailyProgressPrefix} {completedTodayCount} /{' '}
                {activeHabits.length} {t.header.protocolUnit}
              </span>
              <span className="rail-meta-value">%{completionPct}</span>
            </div>
            <div className="rail-track">
              <div className="rail-fill" style={{ width: `${completionPct}%` }} />
            </div>
          </div>
        </header>

        {/* KATMAN 1: FLOW */}
        <main
          style={{
            display: activeLayer === 'flow' ? 'flex' : 'none',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          <FocusDeck
            activeHabits={activeHabits}
            todayCountsByHabit={todayCountsByHabit}
            pairedHabitId={pairedHabitId}
            onChangePairedHabit={setPairedHabitId}
            onCompletePairedHabit={handleCompletePairedHabit}
            onSessionComplete={handleFocusSessionComplete}
            onLockStateChange={setIsLockedIn}
          />

          <div className="dimmable-checklist">
            <HabitChecklist
              habits={snapshot.habits}
              completions={snapshot.completions}
              dayOverrides={snapshot.dayOverrides}
              todayStr={todayStr}
              pairedHabitId={pairedHabitId}
              onToggleHabit={handleToggleHabit}
              onDecrementHabit={handleDecrementHabit}
              onUpdateHabit={handleUpdateHabit}
              onMoveHabit={handleMoveHabit}
              onReorderHabits={handleReorderHabits}
              onModifyTodayFlow={(habitId, action) =>
                handleModifyDateFlow(todayStr, habitId, action)
              }
              onDeleteHabit={handleDeleteHabit}
              onPairHabit={handleRequestPairHabit}
            />
          </div>

          <DailyImprintBar
            savedNote={todayImprint}
            onSaveNote={handleSaveImprint}
          />
        </main>

        {/* KATMAN 2: FRAME */}
        {activeLayer === 'frame' && (
          <main>
            <FramePage
              snapshot={snapshot}
              isStorageDurable={isStorageDurable}
              onToggleHabitWeekday={handleToggleHabitWeekday}
              onAddHabit={handleAddHabit}
              onUpdateHabit={handleUpdateHabit}
              onMoveHabit={handleMoveHabit}
              onDeleteHabit={handleDeleteHabit}
              onExportJson={handleExportJson}
              onImportJsonFile={handleImportJsonFile}
              onResetStarter={handleResetStarter}
            />
          </main>
        )}
      </div>

      <SubliminalNav
        activeLayer={activeLayer}
        onChangeLayer={setActiveLayer}
      />

      {pendingPairHabitObj && currentPairedHabitObj && (
        <div
          className="noir-modal-backdrop"
          style={{ zIndex: 115 }}
          onClick={() => setPendingPairHabitId(null)}
          role="dialog"
          aria-modal="true"
          aria-label={t.focus.switchConfirmTitle}
        >
          <div
            className="noir-modal-sheet focus-switch-sheet"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="panel-bar">
              <span className="micro-label">{t.focus.switchConfirmTitle}</span>
              <Button size="micro" onClick={() => setPendingPairHabitId(null)}>
                ×
              </Button>
            </div>
            <div className="modal-sheet-body">
              <p className="focus-switch-prompt">{t.focus.switchConfirmPrompt}</p>
              <div className="focus-switch-compare">
                <div className="focus-switch-row">
                  <span className="micro-label">
                    {t.focus.switchCurrentPrefix}
                  </span>
                  <span className="focus-switch-name is-current">
                    {currentPairedHabitObj.name}
                  </span>
                </div>
                <div className="focus-switch-row">
                  <span className="micro-label">
                    {t.focus.switchTargetPrefix}
                  </span>
                  <span className="focus-switch-name is-next">
                    {pendingPairHabitObj.name}
                  </span>
                </div>
              </div>
            </div>
            <div
              className="modal-sheet-footer"
              style={{ justifyContent: 'flex-end' }}
            >
              <Button
                size="micro"
                onClick={() => {
                  haptics.tapLight();
                  setPendingPairHabitId(null);
                }}
              >
                {t.focus.switchConfirmCancel}
              </Button>
              <Button
                size="micro"
                variant="inverted"
                onClick={() => {
                  haptics.tapLight();
                  setPairedHabitId(pendingPairHabitObj.id);
                  setPendingPairHabitId(null);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                {t.focus.switchConfirmYes}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
