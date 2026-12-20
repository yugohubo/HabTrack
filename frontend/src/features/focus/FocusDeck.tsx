import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  acousticSynth,
  BuiltinSynthId,
} from '../../core/audio/synthEngine';
import {
  computeTimerProgress,
  computeTimerRemainingSeconds,
  formatTimerClock,
  getHabitTargetCount,
} from '../../core/calculations';
import { CURATED_SOUND_CHANNELS, FOCUS_PRESETS } from '../../core/config';
import { haptics } from '../../core/platform/haptics';
import { flowNotifications } from '../../core/platform/notifications';
import { Habit } from '../../core/types';
import { useI18n } from '../../i18n';
import { Button } from '../../ui/Button';
import { Panel } from '../../ui/Panel';
import {
  AcousticSheet,
  ActiveAcousticSelection,
  PersonalStation,
} from './AcousticSheet';
import { ConcentricRings } from './ConcentricRings';

interface FocusDeckProps {
  activeHabits: Habit[];
  todayCountsByHabit: ReadonlyMap<string, number>;
  pairedHabitId: string | null;
  onChangePairedHabit: (habitId: string | null) => void;
  onCompletePairedHabit: (habitId: string) => void;
  onSessionComplete: (
    durationMinutes: number,
    habitId?: string,
    sessionEndTs?: number
  ) => void;
  onLockStateChange?: (locked: boolean) => void;
}

const STATIONS_STORAGE_KEY = 'habtrack_personal_stations_v1';
const ACOUSTIC_SELECTION_KEY = 'habtrack_acoustic_selection_v1';
const ACOUSTIC_VOLUME_KEY = 'habtrack_acoustic_volume_v1';
const LEGACY_PLAYLIST_URL_KEY = 'habtrack_noir_playlist_url';
const LEGACY_PLAYLIST_LABEL_KEY = 'habtrack_noir_playlist_label';
const TIMER_STATE_STORAGE_KEY = 'habtrack_active_timer_v1';
const QUICK_CUSTOM_DURATIONS = [0.25, 1, 5, 15, 30, 90] as const;

function formatDurationChip(
  mins: number,
  minSuffix: string,
  secSuffix: string
): string {
  if (mins < 1) {
    return `${Math.round(mins * 60)}${secSuffix}`;
  }
  return `${mins}${minSuffix}`;
}

interface PersistedTimerState {
  selectedMinutes: number;
  endTimestamp: number | null;
  pausedRemainingSeconds: number;
  pairedHabitId: string | null;
  lastCompletedEndTs: number | null;
}

function loadPersistedTimer(): PersistedTimerState {
  try {
    const raw = localStorage.getItem(TIMER_STATE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedTimerState>;
      const mins =
        typeof parsed.selectedMinutes === 'number' && parsed.selectedMinutes > 0
          ? parsed.selectedMinutes
          : 60;
      const lastCompleted =
        typeof parsed.lastCompletedEndTs === 'number'
          ? parsed.lastCompletedEndTs
          : null;
      const rawEndTs =
        typeof parsed.endTimestamp === 'number' ? parsed.endTimestamp : null;
      // Daha önce tamamlanmış bir endTimestamp kaydı kalmışsa tekrar tetiklenmesini engelle
      const endTs =
        rawEndTs !== null && rawEndTs === lastCompleted ? null : rawEndTs;
      const pausedSecs =
        typeof parsed.pausedRemainingSeconds === 'number' &&
        parsed.pausedRemainingSeconds >= 0
          ? parsed.pausedRemainingSeconds
          : mins * 60;
      const pairedId =
        typeof parsed.pairedHabitId === 'string' && parsed.pairedHabitId.length > 0
          ? parsed.pairedHabitId
          : null;
      return {
        selectedMinutes: mins,
        endTimestamp: endTs,
        pausedRemainingSeconds: pausedSecs,
        pairedHabitId: pairedId,
        lastCompletedEndTs: lastCompleted,
      };
    }
  } catch {
    // Yoksay
  }
  return {
    selectedMinutes: 60,
    endTimestamp: null,
    pausedRemainingSeconds: 60 * 60,
    pairedHabitId: null,
    lastCompletedEndTs: null,
  };
}

export function loadPersistedPairedHabitId(): string | null {
  return loadPersistedTimer().pairedHabitId;
}

function savePersistedTimer(state: PersistedTimerState): void {
  try {
    localStorage.setItem(TIMER_STATE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Yoksay
  }
}

function loadInitialStations(
  hypnoticName: string,
  ambientName: string,
  fallbackCustomName: string
): PersonalStation[] {
  try {
    const raw = localStorage.getItem(STATIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersonalStation[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Yoksay
  }

  const starter: PersonalStation[] = [
    {
      id: 'st-hypnotic',
      name: hypnoticName,
      url: CURATED_SOUND_CHANNELS[0].url,
    },
    {
      id: 'st-ambient',
      name: ambientName,
      url: CURATED_SOUND_CHANNELS[1].url,
    },
  ];

  // Eski tekil playlist kaydı varsa kaybetmeden kişisel istasyonlara taşı
  try {
    const legacyUrl = localStorage.getItem(LEGACY_PLAYLIST_URL_KEY);
    const legacyLabel = localStorage.getItem(LEGACY_PLAYLIST_LABEL_KEY);
    if (
      legacyUrl &&
      !starter.some((s) => s.url === legacyUrl)
    ) {
      starter.unshift({
        id: 'st-legacy',
        name: legacyLabel || fallbackCustomName,
        url: legacyUrl,
      });
    }
  } catch {
    // Yoksay
  }

  return starter;
}

function loadInitialSelection(): ActiveAcousticSelection {
  try {
    const raw = localStorage.getItem(ACOUSTIC_SELECTION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ActiveAcousticSelection;
      if (
        parsed &&
        (parsed.kind === 'synth' || parsed.kind === 'station')
      ) {
        return parsed;
      }
    }
  } catch {
    // Yoksay
  }
  return { kind: 'synth', synthId: 'gamma-40hz' };
}

function loadInitialVolume(): number {
  try {
    const raw = localStorage.getItem(ACOUSTIC_VOLUME_KEY);
    if (raw) {
      const num = Number(raw);
      if (!Number.isNaN(num) && num >= 0.05 && num <= 1) {
        return num;
      }
    }
  } catch {
    // Yoksay
  }
  return 0.42;
}

export const FocusDeck: React.FC<FocusDeckProps> = ({
  activeHabits,
  todayCountsByHabit,
  pairedHabitId,
  onChangePairedHabit,
  onCompletePairedHabit,
  onSessionComplete,
  onLockStateChange,
}) => {
  const { t } = useI18n();
  const ac = t.focus.acoustic;
  const initialTimer = useMemo(() => loadPersistedTimer(), []);

  const [selectedMinutes, setSelectedMinutes] = useState<number>(
    initialTimer.selectedMinutes
  );
  const [endTimestamp, setEndTimestamp] = useState<number | null>(
    initialTimer.endTimestamp
  );
  // Senkron tekillik kilitleri: Bildirime basıldığında veya arka plandan dönüldüğünde
  // visibilitychange / resume / focus / interval aynı anda tetiklense bile tamamlama yalnızca 1 kez çalışır.
  const activeEndTsRef = useRef<number | null>(initialTimer.endTimestamp);
  const lastCompletedEndTsRef = useRef<number | null>(
    initialTimer.lastCompletedEndTs
  );
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() => {
    if (initialTimer.endTimestamp !== null) {
      return computeTimerRemainingSeconds(initialTimer.endTimestamp);
    }
    return initialTimer.pausedRemainingSeconds;
  });

  const [collapsed, setCollapsed] = useState<boolean>(false);
  const [ignitionKey, setIgnitionKey] = useState<number>(0);
  const [pairMenuOpen, setPairMenuOpen] = useState<boolean>(false);
  const [acousticOpen, setAcousticOpen] = useState<boolean>(false);
  const [durationTunerOpen, setDurationTunerOpen] = useState<boolean>(false);

  const [stations, setStations] = useState<PersonalStation[]>(() =>
    loadInitialStations(
      ac.starterStations.hypnotic,
      ac.starterStations.ambient,
      t.focus.customChannelLabel
    )
  );
  const [selection, setSelection] =
    useState<ActiveAcousticSelection>(loadInitialSelection);
  const [synthVolume, setSynthVolume] = useState<number>(() => {
    const v = loadInitialVolume();
    acousticSynth.setVolume(v);
    return v;
  });
  const [isSynthPlaying, setIsSynthPlaying] = useState<boolean>(false);

  const pairWrapRef = useRef<HTMLDivElement | null>(null);

  const isRunning = endTimestamp !== null;
  const totalSeconds = Math.max(5, Math.round(selectedMinutes * 60));
  const isPausedMidSession =
    !isRunning && remainingSeconds > 0 && remainingSeconds < totalSeconds;

  // Tekil görevler tamamlanınca listeden gizlenir; birikimli (additive) görevler gün boyu bağlanabilir kalır
  const pairableHabits = useMemo(
    () =>
      activeHabits.filter(
        (h) => h.additive || (todayCountsByHabit.get(h.id) ?? 0) === 0
      ),
    [activeHabits, todayCountsByHabit]
  );

  const pairedHabit = useMemo(
    () => activeHabits.find((h) => h.id === pairedHabitId) ?? null,
    [activeHabits, pairedHabitId]
  );

  const pairedTodayCount = pairedHabit
    ? todayCountsByHabit.get(pairedHabit.id) ?? 0
    : 0;

  const activeStation = useMemo(() => {
    if (selection.kind !== 'station') return null;
    return stations.find((s) => s.id === selection.stationId) ?? stations[0] ?? null;
  }, [selection, stations]);

  const activeAcousticLabel = useMemo(() => {
    if (selection.kind === 'synth') {
      return ac.presets[selection.synthId].label;
    }
    return activeStation?.name ?? ac.presets.silent.label;
  }, [ac.presets, activeStation, selection]);

  useEffect(() => {
    try {
      localStorage.setItem(STATIONS_STORAGE_KEY, JSON.stringify(stations));
    } catch {
      // Yoksay
    }
  }, [stations]);

  useEffect(() => {
    try {
      localStorage.setItem(ACOUSTIC_SELECTION_KEY, JSON.stringify(selection));
    } catch {
      // Yoksay
    }
  }, [selection]);

  // Bileşen kapanırsa ses sentezini temizle
  useEffect(() => {
    return () => {
      acousticSynth.stop();
    };
  }, []);

  const buildNotificationTitle = useCallback(
    (habitName?: string) =>
      habitName ? t.focus.notificationPairedTitle : t.focus.notificationTitle,
    [t.focus.notificationPairedTitle, t.focus.notificationTitle]
  );

  const buildNotificationBody = useCallback(
    (mins: number, habitName?: string) => {
      const label =
        mins < 1
          ? `${Math.round(mins * 60)} sn`
          : `${Math.round(mins)} dk`;
      if (habitName) {
        return t.focus.notificationPairedBody
          .replace('{minutes} dk', label)
          .replace('{minutes}', String(Math.round(mins)))
          .replace('{habit}', habitName);
      }
      return t.focus.notificationFreeBody
        .replace('{minutes} dk', label)
        .replace('{minutes}', String(Math.round(mins)));
    },
    [t.focus.notificationFreeBody, t.focus.notificationPairedBody]
  );

  useEffect(() => {
    if (!pairMenuOpen) return;
    const handleOut = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (pairWrapRef.current && target && !pairWrapRef.current.contains(target)) {
        setPairMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleOut);
    return () => document.removeEventListener('pointerdown', handleOut);
  }, [pairMenuOpen]);

  const prevPairedRef = useRef<string | null>(pairedHabitId);
  useEffect(() => {
    if (pairedHabitId !== prevPairedRef.current) {
      prevPairedRef.current = pairedHabitId;
      if (pairedHabit?.focusMinutes && endTimestamp === null) {
        setSelectedMinutes(pairedHabit.focusMinutes);
        setRemainingSeconds(pairedHabit.focusMinutes * 60);
      }
    }
  }, [pairedHabitId, pairedHabit, endTimestamp]);

  const onCompleteRef = useRef(onSessionComplete);
  onCompleteRef.current = onSessionComplete;
  const pairedHabitRef = useRef<Habit | null>(pairedHabit);
  pairedHabitRef.current = pairedHabit;

  const progress = computeTimerProgress(selectedMinutes, remainingSeconds);

  useEffect(() => {
    onLockStateChange?.(isRunning);
  }, [isRunning, onLockStateChange]);

  useEffect(() => {
    savePersistedTimer({
      selectedMinutes,
      endTimestamp,
      pausedRemainingSeconds: remainingSeconds,
      pairedHabitId,
      lastCompletedEndTs: lastCompletedEndTsRef.current,
    });
  }, [selectedMinutes, endTimestamp, remainingSeconds, pairedHabitId]);

  // Sayaç çalışırken bağlı görev değişirse yerel Android bildirimini yeni görev adıyla anında güncelle
  useEffect(() => {
    if (endTimestamp === null || endTimestamp <= Date.now() + 1000) return;
    void flowNotifications.scheduleCompletion(
      endTimestamp,
      buildNotificationTitle(pairedHabit?.name),
      buildNotificationBody(selectedMinutes, pairedHabit?.name),
      t.focus.ongoingNotificationTitle,
      pairedHabit
        ? pairedHabit.name
        : t.focus.ongoingFreeSubtitle.replace(
            '{minutes}',
            String(Math.max(1, Math.round(selectedMinutes)))
          )
    );
  }, [
    buildNotificationBody,
    buildNotificationTitle,
    endTimestamp,
    pairedHabit,
    selectedMinutes,
    t.focus.ongoingFreeSubtitle,
    t.focus.ongoingNotificationTitle,
  ]);

  const syncClock = useCallback(() => {
    const targetTs = activeEndTsRef.current;
    if (targetTs === null) return;
    if (lastCompletedEndTsRef.current === targetTs) {
      activeEndTsRef.current = null;
      setEndTimestamp(null);
      return;
    }

    const diffMs = targetTs - Date.now();
    if (diffMs <= 0) {
      // İlk yakalayan dinleyici atomik olarak kilidi kapatır; sonraki tüm resume/focus/bildirim olayları düşer
      activeEndTsRef.current = null;
      lastCompletedEndTsRef.current = targetTs;

      const finishedHabit = pairedHabitRef.current;
      const finishedHabitId = finishedHabit?.id ?? pairedHabitId ?? undefined;
      const resetSecs = Math.max(5, Math.round(selectedMinutes * 60));

      savePersistedTimer({
        selectedMinutes,
        endTimestamp: null,
        pausedRemainingSeconds: resetSecs,
        pairedHabitId: finishedHabit?.additive ? pairedHabitId : null,
        lastCompletedEndTs: targetTs,
      });

      setEndTimestamp(null);
      setRemainingSeconds(resetSecs);
      acousticSynth.stop();
      setIsSynthPlaying(false);
      flowNotifications.notifyWebImmediate(
        buildNotificationTitle(finishedHabit?.name),
        buildNotificationBody(selectedMinutes, finishedHabit?.name)
      );
      onCompleteRef.current(
        Math.max(1, Math.round(selectedMinutes)),
        finishedHabitId,
        targetTs
      );
    } else {
      setRemainingSeconds(Math.ceil(diffMs / 1000));
    }
  }, [
    buildNotificationBody,
    buildNotificationTitle,
    pairedHabitId,
    selectedMinutes,
  ]);

  useEffect(() => {
    if (endTimestamp === null) return;
    syncClock();

    const interval = window.setInterval(syncClock, 500);
    const exactTimeout = window.setTimeout(
      syncClock,
      Math.max(40, endTimestamp - Date.now() + 80)
    );
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncClock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    document.addEventListener('resume', syncClock);
    window.addEventListener('pageshow', syncClock);
    window.addEventListener('focus', syncClock);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(exactTimeout);
      document.removeEventListener('visibilitychange', handleVisibility);
      document.removeEventListener('resume', syncClock);
      window.removeEventListener('pageshow', syncClock);
      window.removeEventListener('focus', syncClock);
    };
  }, [endTimestamp, syncClock]);

  const formattedTime = useMemo(
    () => formatTimerClock(remainingSeconds),
    [remainingSeconds]
  );

  const handleToggleRun = () => {
    if (endTimestamp !== null) {
      haptics.tapLight();
      activeEndTsRef.current = null;
      void flowNotifications.cancelCompletion();
      const currentLeft = computeTimerRemainingSeconds(endTimestamp);
      setEndTimestamp(null);
      setRemainingSeconds(currentLeft > 0 ? currentLeft : totalSeconds);
      if (isSynthPlaying) {
        acousticSynth.stop();
        setIsSynthPlaying(false);
      }
    } else {
      haptics.igniteFocus();
      const baseSeconds = remainingSeconds > 0 ? remainingSeconds : totalSeconds;
      const targetEndMs = Date.now() + baseSeconds * 1000;
      activeEndTsRef.current = targetEndMs;
      savePersistedTimer({
        selectedMinutes,
        endTimestamp: targetEndMs,
        pausedRemainingSeconds: baseSeconds,
        pairedHabitId,
        lastCompletedEndTs: lastCompletedEndTsRef.current,
      });
      setIgnitionKey((k) => k + 1);
      setEndTimestamp(targetEndMs);

      // Ses/frekans otomatik başlamaz; yalnızca kullanıcı Frekans Kapsülünden açtığında çalar

      void flowNotifications.scheduleCompletion(
        targetEndMs,
        buildNotificationTitle(pairedHabit?.name),
        buildNotificationBody(selectedMinutes, pairedHabit?.name),
        t.focus.ongoingNotificationTitle,
        pairedHabit
          ? pairedHabit.name
          : t.focus.ongoingFreeSubtitle.replace(
              '{minutes}',
              String(Math.max(1, Math.round(selectedMinutes)))
            )
      );
    }
  };

  const handleSelectPreset = (mins: number) => {
    haptics.tapLight();
    activeEndTsRef.current = null;
    void flowNotifications.cancelCompletion();
    setEndTimestamp(null);
    setSelectedMinutes(mins);
    setRemainingSeconds(Math.max(5, Math.round(mins * 60)));
  };

  const handleStepMinutes = (delta: number) => {
    const baseWhole = selectedMinutes < 1 ? 1 : Math.round(selectedMinutes);
    const next = Math.max(1, Math.min(180, baseWhole + delta));
    handleSelectPreset(next);
  };

  const handleReset = () => {
    activeEndTsRef.current = null;
    void flowNotifications.cancelCompletion();
    setEndTimestamp(null);
    setRemainingSeconds(totalSeconds);
    if (isSynthPlaying) {
      acousticSynth.stop();
      setIsSynthPlaying(false);
    }
  };

  // Kapsül sol tarafına dokunma: Dahili frekansı aç/kapat veya Kişisel İstasyonu başlat
  const handleCapsulePrimaryTap = () => {
    haptics.tapLight();
    if (selection.kind === 'synth') {
      if (selection.synthId === 'silent') {
        setAcousticOpen(true);
        return;
      }
      if (isSynthPlaying) {
        acousticSynth.stop();
        setIsSynthPlaying(false);
      } else {
        acousticSynth.start(selection.synthId);
        setIsSynthPlaying(true);
      }
      return;
    }

    if (activeStation) {
      window.open(activeStation.url, '_blank', 'noopener,noreferrer');
    } else {
      setAcousticOpen(true);
    }
  };

  const handleSelectSynth = (synthId: BuiltinSynthId) => {
    setSelection({ kind: 'synth', synthId });
    if (synthId === 'silent') {
      acousticSynth.stop();
      setIsSynthPlaying(false);
    } else {
      acousticSynth.start(synthId);
      setIsSynthPlaying(true);
    }
  };

  const handleChangeVolume = (nextVol: number) => {
    setSynthVolume(nextVol);
    acousticSynth.setVolume(nextVol);
    try {
      localStorage.setItem(ACOUSTIC_VOLUME_KEY, String(nextVol));
    } catch {
      // Yoksay
    }
  };

  const handleSelectStation = (st: PersonalStation, launchNow: boolean) => {
    acousticSynth.stop();
    setIsSynthPlaying(false);
    setSelection({ kind: 'station', stationId: st.id });
    if (launchNow) {
      window.open(st.url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleAddStation = (name: string, url: string) => {
    const newStation: PersonalStation = {
      id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      url,
    };
    setStations((prev) => [newStation, ...prev]);
    acousticSynth.stop();
    setIsSynthPlaying(false);
    setSelection({ kind: 'station', stationId: newStation.id });
  };

  const handleDeleteStation = (stationId: string) => {
    setStations((prev) => {
      const next = prev.filter((s) => s.id !== stationId);
      if (selection.kind === 'station' && selection.stationId === stationId) {
        setSelection({ kind: 'synth', synthId: 'gamma-40hz' });
      }
      return next;
    });
  };

  const durationChoices = useMemo(() => {
    const base: number[] = [...FOCUS_PRESETS];
    if (!base.includes(selectedMinutes)) {
      base.push(selectedMinutes);
      base.sort((a, b) => a - b);
    }
    return base;
  }, [selectedMinutes]);

  const activeHeaderSoundLabel =
    selection.kind === 'synth'
      ? isSynthPlaying
        ? activeAcousticLabel
        : t.focus.silentFocusFallback
      : activeAcousticLabel;

  const panelTitle = isRunning
    ? `${t.focus.activeHeaderPrefix} ${activeHeaderSoundLabel}`
    : `${t.focus.idleHeaderPrefix} ${t.focus.readyFallback}`;

  const renderFrequencyCapsule = () => {
    const isSynth = selection.kind === 'synth';
    const isSilent = isSynth && selection.synthId === 'silent';
    const isLiveWave = isSynth && !isSilent && isSynthPlaying;

    return (
      <div
        className={`freq-capsule ${isLiveWave ? 'is-humming' : ''}`}
        role="group"
        aria-label={ac.sheetTitle}
      >
        <button
          type="button"
          className="freq-capsule-main"
          onClick={handleCapsulePrimaryTap}
          title={isSynth ? ac.toggleSynthTitle : ac.launchStationTitle}
        >
          {isSynth ? (
            <span
              className={`freq-capsule-dot ${isLiveWave ? 'is-live' : ''}`}
              aria-hidden="true"
            />
          ) : (
            <span className="freq-capsule-note" aria-hidden="true">
              ♫
            </span>
          )}

          <span className="freq-capsule-label">{activeAcousticLabel}</span>

          {isLiveWave && (
            <span className="acoustic-wave-mini" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          )}

          {!isSynth && (
            <span className="freq-capsule-ext" aria-hidden="true">
              ↗
            </span>
          )}
        </button>

        <button
          type="button"
          className="freq-capsule-tune"
          onClick={() => {
            haptics.tapLight();
            setAcousticOpen(true);
          }}
          title={ac.openSheetTitle}
          aria-label={ac.openSheetTitle}
        >
          ▾
        </button>
      </div>
    );
  };

  return (
    <>
      <Panel
        ariaLabel={t.focus.ariaLabel}
        className={`focus-sanctuary ${isRunning ? 'is-locked-in' : ''}`}
        title={panelTitle}
        rightSlot={
          <Button size="micro" onClick={() => setCollapsed((c) => !c)}>
            {collapsed ? t.focus.expandButton : t.focus.collapseButton}
          </Button>
        }
      >
        {/* Görev <-> Odak Eşleştirme Şeridi */}
        <div className="focus-pair-bar" ref={pairWrapRef}>
          {pairedHabit ? (
            <div className="paired-active-pill">
              <span className="paired-dot" aria-hidden="true" />
              <span className="paired-text">
                <span className="micro-label">{t.focus.pairedPrefix} </span>
                <strong>{pairedHabit.name}</strong>
                {pairedHabit.additive && (
                  <span className="paired-rep-count">
                    {getHabitTargetCount(pairedHabit) > 1
                      ? ` (${pairedTodayCount}/${getHabitTargetCount(pairedHabit)})`
                      : pairedTodayCount > 0
                      ? ` ×${pairedTodayCount}`
                      : ''}
                  </span>
                )}
              </span>
              <div style={{ display: 'flex', gap: '4px', flexShrink: 0 }}>
                <Button
                  size="micro"
                  variant="inverted"
                  onClick={() => onCompletePairedHabit(pairedHabit.id)}
                >
                  {t.focus.completePairedButton}
                </Button>
                <Button
                  size="micro"
                  onClick={() => onChangePairedHabit(null)}
                  title={t.focus.unpairTitle}
                >
                  ×
                </Button>
              </div>
            </div>
          ) : pairableHabits.length === 0 ? (
            <div className="pair-all-done-note">{t.focus.pairAllDoneNote}</div>
          ) : (
            <div className="pair-picker-wrap">
              <button
                type="button"
                className={`pair-select-minimal pair-picker-trigger ${
                  pairMenuOpen ? 'is-open' : ''
                }`}
                onClick={() => {
                  haptics.tapLight();
                  setPairMenuOpen((o) => !o);
                }}
                aria-expanded={pairMenuOpen}
              >
                <span>{t.focus.pairSelectorPlaceholder}</span>
                <span className="pair-picker-caret" aria-hidden="true">
                  {pairMenuOpen ? '▴' : '▾'}
                </span>
              </button>

              {pairMenuOpen && (
                <ul className="pair-picker-menu" role="listbox">
                  {pairableHabits.map((h) => {
                    const doneCnt = todayCountsByHabit.get(h.id) ?? 0;
                    const targetCnt = getHabitTargetCount(h);
                    const repPrefix = h.additive
                      ? targetCnt > 1
                        ? `${doneCnt}/${targetCnt}`
                        : doneCnt > 0
                        ? `×${doneCnt}`
                        : '+'
                      : '';
                    return (
                      <li key={h.id}>
                        <button
                          type="button"
                          className="pair-picker-option"
                          onClick={() => {
                            haptics.tapLight();
                            onChangePairedHabit(h.id);
                            setPairMenuOpen(false);
                          }}
                        >
                          <span className="pair-opt-name">{h.name}</span>
                          <span className="pair-opt-dur">
                            {repPrefix && h.focusMinutes
                              ? `${repPrefix} • ${h.focusMinutes}${t.focus.minuteSuffix}`
                              : h.focusMinutes
                              ? `${h.focusMinutes}${t.focus.minuteSuffix}`
                              : repPrefix}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>

        {collapsed ? (
          <div className="focus-collapsed-bar">
            <div className="collapsed-left">
              <span className="collapsed-time-digits">{formattedTime}</span>
              <span className="micro-label">
                (
                {formatDurationChip(
                  selectedMinutes,
                  t.focus.minuteSuffix,
                  t.focus.secondSuffix
                )}
                )
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                flexShrink: 0,
              }}
            >
              {renderFrequencyCapsule()}
              <Button
                size="micro"
                variant="inverted"
                active={isRunning}
                onClick={handleToggleRun}
              >
                {isRunning ? t.focus.pauseButton : t.focus.startButton}
              </Button>
            </div>
          </div>
        ) : (
          <div className="immersion-portal-stage">
            {/* Merkezde BAŞLA Entegreli Konsantrik Odak Çemberi (Asla aşağı itilmez!) */}
            <ConcentricRings
              progress={progress}
              isRunning={isRunning}
              isPausedMidSession={isPausedMidSession}
              formattedTime={formattedTime}
              ignitionKey={ignitionKey}
              onToggleRun={handleToggleRun}
            />

            {/* Çember Altı Minimal Enstrüman Kontrolleri: Süre Seçici + Tek Satır Frekans Kapsülü */}
            <div className="immersion-sub-toolbar">
              <div
                className="preset-strip"
                role="group"
                aria-label={t.focus.durationAriaLabel}
              >
                {durationChoices.map((mins) => (
                  <Button
                    key={mins}
                    size="micro"
                    active={selectedMinutes === mins}
                    onClick={() => handleSelectPreset(mins)}
                  >
                    {formatDurationChip(
                      mins,
                      t.focus.minuteSuffix,
                      t.focus.secondSuffix
                    )}
                  </Button>
                ))}
                <Button
                  size="micro"
                  active={durationTunerOpen}
                  onClick={() => {
                    haptics.tapLight();
                    setDurationTunerOpen((o) => !o);
                  }}
                  title={t.focus.customDurationLabel}
                >
                  ±
                </Button>
                {(isRunning || isPausedMidSession) && (
                  <Button size="micro" onClick={handleReset}>
                    {t.focus.resetButton}
                  </Button>
                )}
              </div>

              {renderFrequencyCapsule()}
            </div>

            {durationTunerOpen && (
              <div
                className="duration-tuner-strip"
                role="group"
                aria-label={t.focus.customDurationLabel}
              >
                <div className="tuner-quick-row">
                  {QUICK_CUSTOM_DURATIONS.map((mins) => (
                    <Button
                      key={mins}
                      size="micro"
                      active={selectedMinutes === mins}
                      onClick={() => handleSelectPreset(mins)}
                    >
                      {formatDurationChip(
                        mins,
                        t.focus.minuteSuffix,
                        t.focus.secondSuffix
                      )}
                    </Button>
                  ))}
                </div>

                <div className="tuner-stepper-row">
                  <Button size="micro" onClick={() => handleStepMinutes(-5)}>
                    −5
                  </Button>
                  <Button size="micro" onClick={() => handleStepMinutes(-1)}>
                    −1
                  </Button>
                  <span className="tuner-readout">
                    {formatDurationChip(
                      selectedMinutes,
                      t.focus.minuteSuffix,
                      t.focus.secondSuffix
                    )}
                  </span>
                  <Button size="micro" onClick={() => handleStepMinutes(1)}>
                    +1
                  </Button>
                  <Button size="micro" onClick={() => handleStepMinutes(5)}>
                    +5
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Panel>

      {acousticOpen && (
        <AcousticSheet
          selection={selection}
          isSynthPlaying={isSynthPlaying}
          volume={synthVolume}
          stations={stations}
          onSelectSynth={handleSelectSynth}
          onChangeVolume={handleChangeVolume}
          onSelectStation={handleSelectStation}
          onAddStation={handleAddStation}
          onDeleteStation={handleDeleteStation}
          onClose={() => setAcousticOpen(false)}
        />
      )}
    </>
  );
};
