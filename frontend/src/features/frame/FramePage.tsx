import React, { useMemo, useRef, useState } from 'react';
import {
  buildCategoryStats,
  // Gelecek gözlem modülleri için hazır hesaplayıcılar:
  // buildFrequencySeries,
  // buildHabitStreakRows,
  // computeOverallDailyStreak,
  // computeThirtyDayConsistency,
  // computeTotalFocusMinutes,
  buildHeatmapCells,
  formatHeatmapPeriodLabel,
  HeatmapCell,
} from '../../core/calculations';
import {
  buildSimulationSnapshot,
  CATEGORIES,
  VIOLET_THEME_COLLECTION,
} from '../../core/config';
import { haptics } from '../../core/platform/haptics';
import {
  Category,
  HabTrackSnapshot,
  VioletThemeId,
  WeekdayIndex,
} from '../../core/types';
import { useI18n } from '../../i18n';
import { Button } from '../../ui/Button';
import { Panel } from '../../ui/Panel';
// Gelecek gözlem iterasyonları için korunan bileşenler:
// import { FrequencyChart } from './FrequencyChart';
// import { KpiGrid } from './KpiGrid';
// import { StreakTable } from './StreakTable';
import { QuantumHeatmap } from './QuantumHeatmap';
import { ResonanceFrame } from './ResonanceFrame';
import { WeeklyFlowPlanner } from './WeeklyFlowPlanner';
import { AddHabitForm, NewHabitPayload } from '../habits/AddHabitForm';
import {
  HabitSettingsModal,
  HabitUpdatePatch,
} from '../habits/HabitSettingsModal';

interface FramePageProps {
  snapshot: HabTrackSnapshot;
  isStorageDurable?: boolean;
  onToggleHabitWeekday: (habitId: string, weekday: WeekdayIndex) => void;
  onAddHabit: (payload: NewHabitPayload) => void;
  onUpdateHabit: (habitId: string, patch: HabitUpdatePatch) => void;
  onMoveHabit: (habitId: string, direction: 'up' | 'down') => void;
  onDeleteHabit: (habitId: string) => void;
  onExportJson: () => void;
  onImportJsonFile: (file: File) => Promise<boolean>;
  onResetStarter: () => void;
}

const VIOLET_STORAGE_KEY = 'habtrack_violet_theme';

export const FramePage: React.FC<FramePageProps> = ({
  snapshot,
  isStorageDurable = false,
  onToggleHabitWeekday,
  onAddHabit,
  onUpdateHabit,
  onMoveHabit,
  onDeleteHabit,
  onExportJson,
  onImportJsonFile,
  onResetStarter,
}) => {
  const { t } = useI18n();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importFeedback, setImportFeedback] = useState<'ok' | 'err' | null>(
    null
  );
  const [simulationMode, setSimulationMode] = useState<boolean>(false);
  const [showThemePicker, setShowThemePicker] = useState<boolean>(false);
  const [showAddComposer, setShowAddComposer] = useState<boolean>(false);
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [heatmapCategory, setHeatmapCategory] = useState<Category | 'ALL'>('ALL');
  const [violetTheme, setVioletTheme] = useState<VioletThemeId>(() => {
    try {
      const saved = localStorage.getItem(VIOLET_STORAGE_KEY) as VioletThemeId | null;
      if (saved && VIOLET_THEME_COLLECTION.some((th) => th.id === saved)) {
        return saved;
      }
    } catch {
      // Yoksay
    }
    return 'obsidian';
  });
  const [selectedCell, setSelectedCell] = useState<HeatmapCell | null>(null);
  const [confirmReset, setConfirmReset] = useState<boolean>(false);

  const activeData = useMemo(() => {
    if (!simulationMode) return snapshot;
    return buildSimulationSnapshot(snapshot.habits);
  }, [simulationMode, snapshot]);

  const heatmapCells = useMemo(
    () => buildHeatmapCells(activeData, heatmapCategory, 28),
    [activeData, heatmapCategory]
  );

  const activeThemeSpec = useMemo(
    () =>
      VIOLET_THEME_COLLECTION.find((th) => th.id === violetTheme) ??
      VIOLET_THEME_COLLECTION[0],
    [violetTheme]
  );

  const handleSelectTheme = (id: VioletThemeId) => {
    haptics.tapLight();
    setVioletTheme(id);
    setShowThemePicker(false);
    try {
      localStorage.setItem(VIOLET_STORAGE_KEY, id);
    } catch {
      // Yoksay
    }
  };

  const categoryStats = useMemo(() => buildCategoryStats(activeData), [activeData]);

  const inspectedCell = useMemo(() => {
    if (selectedCell) return selectedCell;
    return (
      heatmapCells.find((c) => c.isToday) ??
      heatmapCells[heatmapCells.length - 1] ??
      null
    );
  }, [selectedCell, heatmapCells]);

  const periodLabel = useMemo(
    () => formatHeatmapPeriodLabel(heatmapCells, t.calendar.monthsLong),
    [heatmapCells, t.calendar.monthsLong]
  );

  const imprintMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const imp of activeData.imprints ?? []) {
      if (imp.note.trim()) {
        map.set(imp.date, imp.note.trim());
      }
    }
    return map;
  }, [activeData.imprints]);

  const inspectedImprint = inspectedCell
    ? imprintMap.get(inspectedCell.date) ?? ''
    : '';

  const unarchivedHabits = useMemo(
    () =>
      snapshot.habits
        .filter((h) => !h.archived)
        .sort((a, b) => a.order - b.order),
    [snapshot.habits]
  );

  const editingHabit = useMemo(
    () => unarchivedHabits.find((h) => h.id === editingHabitId) ?? null,
    [editingHabitId, unarchivedHabits]
  );

  const editingIndex = editingHabit
    ? unarchivedHabits.findIndex((h) => h.id === editingHabit.id)
    : -1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Veri Kaynağı Mod Çubuğu */}
      <Panel
        borderlessHeader
        title={`${t.frame.sourceBarPrefix} ${
          simulationMode ? t.frame.sourceSimulation : t.frame.sourceLive
        }`}
        rightSlot={
          <Button
            size="micro"
            active={simulationMode}
            onClick={() => {
              setSimulationMode((s) => !s);
              setSelectedCell(null);
            }}
          >
            {simulationMode
              ? t.frame.toggleToRealButton
              : t.frame.toggleToSimulationButton}
          </Button>
        }
      />

      {/*
        [PARK EDİLDİ — Gelecek kişisel gözlem metrikleri için korundu]
        <KpiGrid
          overallStreak={overallStreak}
          thirtyDayConsistency={thirtyDayConsistency}
          totalCompletions={activeData.completions.length}
          totalFocusMinutes={totalFocusMinutes}
          focusSessionCount={activeData.focusSessions.length}
        />
      */}

      {/* 1. EN ÜSTTE: 4-Eksen Enerji & Rezonans Kadrajı */}
      <ResonanceFrame stats={categoryStats} />

      {/* 2. SIRA: 7x4 Kuantum Isı Haritası (Açılabilir Tema Seçkisiyle) */}
      <Panel
        ariaLabel={t.frame.heatmap.ariaLabel}
        title={`${t.frame.heatmap.titlePrefix} ${periodLabel}`}
        rightSlot={
          <Button
            size="micro"
            active={showThemePicker}
            onClick={() => {
              haptics.tapLight();
              setShowThemePicker((o) => !o);
            }}
            aria-expanded={showThemePicker}
          >
            {t.frame.heatmap.themeTogglePrefix} {activeThemeSpec.label}{' '}
            {showThemePicker ? '▴' : '▾'}
          </Button>
        }
      >
        {showThemePicker && (
          <div
            className="category-strip"
            role="group"
            aria-label={t.frame.heatmap.themeGroupAria}
          >
            {VIOLET_THEME_COLLECTION.map((theme) => (
              <Button
                key={theme.id}
                size="micro"
                className="cat-chip"
                active={violetTheme === theme.id}
                onClick={() => handleSelectTheme(theme.id)}
                title={theme.subtitle}
              >
                {theme.label}
              </Button>
            ))}
          </div>
        )}

        <div
          className="category-strip"
          role="tablist"
          aria-label={t.habits.filterAriaLabel}
        >
          <Button
            size="micro"
            className="cat-chip"
            active={heatmapCategory === 'ALL'}
            onClick={() => {
              setHeatmapCategory('ALL');
              setSelectedCell(null);
            }}
          >
            {t.habits.filterAll}
          </Button>
          {CATEGORIES.map((cat) => (
            <Button
              key={cat}
              size="micro"
              className="cat-chip"
              active={heatmapCategory === cat}
              onClick={() => {
                setHeatmapCategory(cat);
                setSelectedCell(null);
              }}
            >
              {t.categories[cat]}
            </Button>
          ))}
        </div>

        <div className="heatmap-body">
          <QuantumHeatmap
            cells={heatmapCells}
            themeId={violetTheme}
            selectedDate={inspectedCell?.date ?? null}
            onSelectCell={setSelectedCell}
          />

          <div className="heatmap-footer" style={{ justifyContent: 'flex-end' }}>
            {/* <span>{activeThemeSpec.subtitle.toUpperCase()}</span> */}
            <div className="heat-legend" aria-hidden="true">
              <span>{t.frame.heatmap.legendCold}</span>
              <span
                className="plasma-spectrum-bar"
                style={{ background: activeThemeSpec.legendCss }}
              />
              <span>{t.frame.heatmap.legendHot}</span>
            </div>
          </div>

          {inspectedCell && (
            <div className="cell-inspector">
              {/*
                [PARK EDİLDİ — Tarih ve kilitlenen görev dökümü sadeleştirme amacıyla kapatıldı]
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span>
                    {t.frame.heatmap.datePrefix} {inspectedCell.date}{' '}
                    {inspectedCell.isToday ? t.frame.heatmap.todayTag : ''}
                    {inspectedCell.isFuture ? ` ${t.frame.heatmap.futureTag}` : ''}
                  </span>
                  <span>
                    {inspectedCell.isFuture
                      ? '—'
                      : `${inspectedCell.completedCount} / ${inspectedCell.totalHabits} (%${Math.round(
                          inspectedCell.ratio * 100
                        )})`}
                  </span>
                </div>

                <div style={{ color: 'var(--text-muted)' }}>
                  {inspectedCell.isFuture
                    ? t.frame.heatmap.futureDescription
                    : inspectedCell.completedHabitNames.length > 0
                    ? `${t.frame.heatmap.lockedListPrefix} ${inspectedCell.completedHabitNames.join(' • ')}`
                    : t.frame.heatmap.emptyDateDescription}
                </div>
              */}

              <div className="imprint-signal-readout">
                {inspectedImprint || t.frame.heatmap.emptyImprintFallback}
              </div>
            </div>
          )}
        </div>
      </Panel>

      {/* 3. SIRA: Haftalık Akış Planlayıcı (Tarihsiz, Sadece Haftanın Günleri) */}
      <WeeklyFlowPlanner
        habits={activeData.habits}
        disabled={simulationMode}
        onToggleHabitWeekday={onToggleHabitWeekday}
        onEditHabit={(id) => setEditingHabitId(id)}
        onDeleteHabit={onDeleteHabit}
      />

      {/* Planlayıcının Hemen Altında: Kendi Satırının Ortasında Geniş Yeni Görev Ekle Butonu */}
      {!simulationMode && (
        <div className="frame-add-task-row">
          <Button
            variant="inverted"
            className="frame-wide-add-btn"
            active={showAddComposer}
            onClick={() => {
              haptics.tapLight();
              setShowAddComposer((s) => !s);
            }}
          >
            {showAddComposer
              ? t.habits.closeAddButton
              : t.habits.bottomAddTrigger}
          </Button>
        </div>
      )}

      {!simulationMode && showAddComposer && (
        <Panel title={t.habits.composerTitle}>
          <AddHabitForm
            initialCategory={
              heatmapCategory === 'ALL' ? 'DERİN ÇALIŞMA' : heatmapCategory
            }
            onAdd={(payload) => {
              onAddHabit(payload);
              setShowAddComposer(false);
            }}
            onCancel={() => setShowAddComposer(false)}
          />
        </Panel>
      )}

      {/*
        [PARK EDİLDİ — Bu forkta kapalı tutulan seri ve 30G frekans tabloları]
        <FrequencyChart series={frequencySeries} />
        <StreakTable rows={streakRows} />
      */}

      {/* Veri Depolama & Yedekleme */}
      <Panel
        ariaLabel={t.frame.dataManagement.ariaLabel}
        title={t.frame.dataManagement.title}
        rightSlot={
          isStorageDurable ? (
            <span className="micro-label" style={{ color: 'var(--text-primary)' }}>
              {t.frame.dataManagement.storageDurableBadge}
            </span>
          ) : undefined
        }
      >
        <div
          style={{
            padding: '12px 14px',
            display: 'flex',
            gap: '8px',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <Button variant="inverted" onClick={onExportJson}>
              {t.frame.dataManagement.exportJsonButton}
            </Button>

            <Button onClick={() => fileInputRef.current?.click()}>
              {t.frame.dataManagement.importJsonButton}
            </Button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                const ok = await onImportJsonFile(file);
                setImportFeedback(ok ? 'ok' : 'err');
                window.setTimeout(() => setImportFeedback(null), 2600);
              }}
            />

            {importFeedback && (
              <span className="micro-label" style={{ color: 'var(--text-primary)' }}>
                {importFeedback === 'ok'
                  ? t.frame.dataManagement.importSuccessMsg
                  : t.frame.dataManagement.importErrorMsg}
              </span>
            )}
          </div>

          {!confirmReset ? (
            <Button onClick={() => setConfirmReset(true)}>
              {t.frame.dataManagement.resetStarterButton}
            </Button>
          ) : (
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              <span className="micro-label" style={{ color: 'var(--text-primary)' }}>
                {t.frame.dataManagement.confirmPrompt}
              </span>
              <Button
                size="micro"
                variant="inverted"
                onClick={() => {
                  onResetStarter();
                  setConfirmReset(false);
                }}
              >
                {t.frame.dataManagement.confirmYesButton}
              </Button>
              <Button size="micro" onClick={() => setConfirmReset(false)}>
                {t.frame.dataManagement.confirmCancelButton}
              </Button>
            </div>
          )}
        </div>
      </Panel>

      {editingHabit && (
        <HabitSettingsModal
          habit={editingHabit}
          canMoveUp={editingIndex > 0}
          canMoveDown={
            editingIndex !== -1 && editingIndex < unarchivedHabits.length - 1
          }
          onSave={onUpdateHabit}
          onMove={onMoveHabit}
          onDelete={onDeleteHabit}
          onClose={() => setEditingHabitId(null)}
        />
      )}
    </div>
  );
};
