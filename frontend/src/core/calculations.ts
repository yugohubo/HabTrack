/**
 * HABTRACK — Merkezi Hesaplama ve Fizik Motoru (calculations.ts)
 *
 * Uygulamadaki TÜM matematiksel formüller, skorlar (Harmony Score, Kaos, Tutarlılık),
 * seri (streak) kuralları, sayaç zamanlaması ve kuantum ısı haritası denklemleri
 * tek bir merkezde burada toplanmıştır.
 *
 * Her bölümün başında ayarlanabilir katsayılar (PARAMS) yer alır.
 */

import { CATEGORIES, formatLocalDate } from './config';
import {
  Category,
  DailyPlanOverride,
  Habit,
  HabitCompletion,
  HabTrackSnapshot,
  WeekdayIndex,
} from './types';

/* ============================================================================
   ORTAK TARİH VE TAKVİM PLANLAMA YARDIMCILARI
   ============================================================================ */

function getDateDaysAgo(baseDate: Date, daysAgo: number): Date {
  const d = new Date(baseDate);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - daysAgo);
  return d;
}

export function parseLocalDateString(dateStr: string): Date {
  const parts = dateStr.split('-').map(Number);
  return new Date(parts[0] || 2026, (parts[1] || 1) - 1, parts[2] || 1, 12, 0, 0, 0);
}

/** Pazartesi = 0 ... Pazar = 6 */
export function getMondayWeekdayIndex(date: Date): WeekdayIndex {
  const jsDay = date.getDay();
  return (jsDay === 0 ? 6 : jsDay - 1) as WeekdayIndex;
}

/**
 * İçinde bulunulan (veya verilen referans tarihin ait olduğu) haftanın
 * Pazartesi -> Pazar 7 gününü YYYY-MM-DD olarak üretir.
 */
export function buildWeekDates(
  referenceDate = new Date(),
  weekOffset = 0
): Array<{ dateStr: string; dayNumber: string; weekdayIndex: WeekdayIndex; isToday: boolean }> {
  const norm = new Date(referenceDate);
  norm.setHours(12, 0, 0, 0);
  const todayStr = formatLocalDate(new Date());

  const monIdx = getMondayWeekdayIndex(norm);
  const monday = new Date(norm);
  monday.setDate(norm.getDate() - monIdx + weekOffset * 7);

  const days: Array<{
    dateStr: string;
    dayNumber: string;
    weekdayIndex: WeekdayIndex;
    isToday: boolean;
  }> = [];

  for (let i = 0; i < 7; i += 1) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const ds = formatLocalDate(d);
    days.push({
      dateStr: ds,
      dayNumber: String(d.getDate()).padStart(2, '0'),
      weekdayIndex: i as WeekdayIndex,
      isToday: ds === todayStr,
    });
  }
  return days;
}

/**
 * Bir görevin belirli bir takvim gününde (YYYY-MM-DD) aktif akışta yer alıp almadığını
 * haftalık şablon (scheduleDays), tek-gün kilidi (onlyDate) ve günü bükmeyen istisnalar
 * (dayOverrides) üzerinden hesaplar.
 */
export function isHabitScheduledForDate(
  habit: Habit,
  dateStr: string,
  dayOverrides?: Record<string, DailyPlanOverride>
): boolean {
  if (habit.archived) return false;
  const ov = dayOverrides?.[dateStr];
  if (ov?.skippedHabitIds?.includes(habit.id)) {
    return false;
  }
  if (habit.onlyDate) {
    return habit.onlyDate === dateStr;
  }
  if (ov?.addedHabitIds?.includes(habit.id)) {
    return true;
  }
  if (!habit.scheduleDays || habit.scheduleDays.length >= 7) {
    return true;
  }
  if (habit.scheduleDays.length === 0) {
    return false;
  }
  const dow = getMondayWeekdayIndex(parseLocalDateString(dateStr));
  return habit.scheduleDays.includes(dow);
}

/**
 * Bir görevin günlük hedef tekrar sayısını döndürür.
 * Tekil görevlerde 1'dir; birikimli görevlerde tanımlı targetCount (>=2) veya varsayılan 1'dir.
 */
export function getHabitTargetCount(habit: Habit): number {
  if (!habit.additive) return 1;
  if (
    typeof habit.targetCount === 'number' &&
    Number.isFinite(habit.targetCount) &&
    habit.targetCount >= 2
  ) {
    return Math.min(99, Math.round(habit.targetCount));
  }
  return 1;
}

/**
 * Bir görevin belirli bir gündeki tekrar adedine (count) karşılık gelen
 * taban ilerleme oranını (0..1), hedef üstü ekstra tekrar sayısını ve tam kilit durumunu hesaplar.
 */
export function computeHabitDayProgress(
  habit: Habit,
  count: number
): {
  target: number;
  baseProgress: number;
  extraReps: number;
  isSatisfied: boolean;
} {
  const target = getHabitTargetCount(habit);
  if (count <= 0) {
    return { target, baseProgress: 0, extraReps: 0, isSatisfied: false };
  }
  if (!habit.additive) {
    return { target: 1, baseProgress: 1, extraReps: 0, isSatisfied: true };
  }
  const baseProgress = Math.min(1, count / target);
  const extraReps = Math.max(0, count - target);
  const isSatisfied = count >= target;
  return { target, baseProgress, extraReps, isSatisfied };
}

export function getScheduledHabitsForDate(
  habits: Habit[],
  dateStr: string,
  dayOverrides?: Record<string, DailyPlanOverride>
): Habit[] {
  return habits
    .filter((h) => isHabitScheduledForDate(h, dateStr, dayOverrides))
    .sort((a, b) => a.order - b.order);
}

/* ============================================================================
   BÖLÜM 1 — GÜNLÜK İLERLEME HESAPLAMALARI (Flow Üst Çubuk)
   ============================================================================ */

export interface DailyProgressMetrics {
  activeCount: number;
  completedCount: number;
  percentage: number; // 0..100
}

export function computeDailyProgress(
  activeHabits: Habit[],
  completions: HabitCompletion[],
  todayStr: string
): DailyProgressMetrics {
  const activeCount = activeHabits.length;
  if (activeCount === 0) {
    return { activeCount: 0, completedCount: 0, percentage: 0 };
  }

  const activeIds = new Set(activeHabits.map((h) => h.id));
  const countsById = new Map<string, number>();
  for (const c of completions) {
    if (c.date === todayStr && activeIds.has(c.habitId)) {
      countsById.set(c.habitId, (countsById.get(c.habitId) ?? 0) + 1);
    }
  }

  let completedCount = 0;
  let progressSum = 0;
  for (const h of activeHabits) {
    const cnt = countsById.get(h.id) ?? 0;
    const { baseProgress, isSatisfied } = computeHabitDayProgress(h, cnt);
    progressSum += baseProgress;
    if (isSatisfied) {
      completedCount += 1;
    }
  }

  const percentage = Math.round((progressSum / activeCount) * 100);
  return { activeCount, completedCount, percentage };
}

/* ============================================================================
   BÖLÜM 2 — ODAK SAYACI ZAMAN VE İLERLEME HESAPLAMALARI
   ============================================================================ */

export function computeTimerRemainingSeconds(
  endTimestamp: number,
  nowMs = Date.now()
): number {
  return Math.max(0, Math.ceil((endTimestamp - nowMs) / 1000));
}

export function computeTimerProgress(
  selectedMinutes: number,
  remainingSeconds: number
): number {
  const totalSeconds = selectedMinutes * 60;
  if (totalSeconds <= 0) return 0;
  return Math.max(0, Math.min(1, (totalSeconds - remainingSeconds) / totalSeconds));
}

export function formatTimerClock(remainingSeconds: number): string {
  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/* ============================================================================
   BÖLÜM 3 — SERİ (STREAK) VE GENEL PERFORMANS (KPI) HESAPLAMALARI
   ============================================================================ */

export type HabitTrajectoryTag = 'anchor' | 'rising' | 'fragile' | 'steady';

export interface HabitStreakRow {
  habit: Habit;
  currentStreak: number;
  bestStreak: number;
  fourteenDayCount: number;
  fourteenDayPct: number;
  momentumDelta: number; // Son 7 gün - önceki 7 gün farkı
  trajectory: HabitTrajectoryTag;
  thirtyDayCount: number;
  last14Days: boolean[];
}

export function buildCompletionLookup(completions: HabitCompletion[]): Set<string> {
  const set = new Set<string>();
  for (const c of completions) {
    set.add(`${c.habitId}::${c.date}`);
  }
  return set;
}

export function computeHabitStreaks(
  habitOrId: Habit | string,
  completionSet: Set<string>,
  today = new Date(),
  dayOverrides?: Record<string, DailyPlanOverride>
): { current: number; best: number } {
  const habitObj = typeof habitOrId === 'string' ? null : habitOrId;
  const habitId = typeof habitOrId === 'string' ? habitOrId : habitOrId.id;

  let current = 0;
  let missedTodayAllowed = true;

  for (let i = 0; i < 365; i++) {
    const ds = formatLocalDate(getDateDaysAgo(today, i));
    const done = completionSet.has(`${habitId}::${ds}`);
    if (done) {
      current++;
      missedTodayAllowed = false;
      continue;
    }

    const scheduled = habitObj
      ? isHabitScheduledForDate(habitObj, ds, dayOverrides)
      : true;

    if (!scheduled) {
      // Planlı olmayan dinlenme/boş günler aktif seriyi kırmaz
      continue;
    }

    if (i === 0 && missedTodayAllowed) {
      // Bugün henüz bitmediği için dünün serisini koru
      missedTodayAllowed = false;
      continue;
    }

    break;
  }

  let best = 0;
  let running = 0;
  for (let i = 180; i >= 0; i--) {
    const ds = formatLocalDate(getDateDaysAgo(today, i));
    const done = completionSet.has(`${habitId}::${ds}`);
    if (done) {
      running++;
      if (running > best) best = running;
      continue;
    }
    const scheduled = habitObj
      ? isHabitScheduledForDate(habitObj, ds, dayOverrides)
      : true;
    if (scheduled) {
      running = 0;
    }
  }

  return { current, best: Math.max(best, current) };
}

export function computeOverallDailyStreak(
  snapshot: HabTrackSnapshot,
  today = new Date()
): number {
  const activeIds = new Set(
    snapshot.habits.filter((h) => !h.archived).map((h) => h.id)
  );
  if (activeIds.size === 0) return 0;

  const datesWithActivity = new Set<string>();
  for (const c of snapshot.completions) {
    if (activeIds.has(c.habitId)) {
      datesWithActivity.add(c.date);
    }
  }

  const todayStr = formatLocalDate(today);
  const yesterdayStr = formatLocalDate(getDateDaysAgo(today, 1));

  let startOffset = -1;
  if (datesWithActivity.has(todayStr)) startOffset = 0;
  else if (datesWithActivity.has(yesterdayStr)) startOffset = 1;
  if (startOffset === -1) return 0;

  let streak = 0;
  for (let i = startOffset; i < 365; i++) {
    const ds = formatLocalDate(getDateDaysAgo(today, i));
    if (datesWithActivity.has(ds)) streak++;
    else break;
  }
  return streak;
}

export function buildHabitStreakRows(
  snapshot: HabTrackSnapshot,
  today = new Date()
): HabitStreakRow[] {
  const lookup = buildCompletionLookup(snapshot.completions);
  const activeHabits = snapshot.habits
    .filter((h) => !h.archived && !h.onlyDate)
    .sort((a, b) => a.order - b.order);

  return activeHabits.map((habit) => {
    const { current, best } = computeHabitStreaks(
      habit,
      lookup,
      today,
      snapshot.dayOverrides
    );
    let thirtyDayCount = 0;
    for (let i = 0; i < 30; i++) {
      const ds = formatLocalDate(getDateDaysAgo(today, i));
      if (lookup.has(`${habit.id}::${ds}`)) thirtyDayCount++;
    }

    const last14Days: boolean[] = [];
    for (let i = 13; i >= 0; i--) {
      const ds = formatLocalDate(getDateDaysAgo(today, i));
      last14Days.push(lookup.has(`${habit.id}::${ds}`));
    }

    const prev7Count = last14Days.slice(0, 7).filter(Boolean).length;
    const recent7Count = last14Days.slice(7, 14).filter(Boolean).length;
    const fourteenDayCount = prev7Count + recent7Count;
    const fourteenDayPct = Math.round((fourteenDayCount / 14) * 100);
    const momentumDelta = recent7Count - prev7Count;

    let trajectory: HabitTrajectoryTag = 'steady';
    if (fourteenDayPct >= 75 || current >= 5) {
      trajectory = 'anchor';
    } else if (momentumDelta >= 2) {
      trajectory = 'rising';
    } else if (
      (fourteenDayCount > 0 && fourteenDayPct <= 35) ||
      momentumDelta <= -2
    ) {
      trajectory = 'fragile';
    }

    return {
      habit,
      currentStreak: current,
      bestStreak: best,
      fourteenDayCount,
      fourteenDayPct,
      momentumDelta,
      trajectory,
      thirtyDayCount,
      last14Days,
    };
  });
}

export function computeThirtyDayConsistency(
  frequencySeries: FrequencyBarPoint[]
): number {
  if (frequencySeries.length === 0) return 0;
  const sum = frequencySeries.reduce((acc, p) => acc + p.ratio, 0);
  return Math.round((sum / frequencySeries.length) * 100);
}

export function computeTotalFocusMinutes(snapshot: HabTrackSnapshot): number {
  return snapshot.focusSessions.reduce((acc, s) => acc + s.durationMinutes, 0);
}

/* ============================================================================
   BÖLÜM 4 — 4-EKSEN REZONANS, DENGE (HARMONY SCORE) VE KAOS HESAPLAMALARI
   ============================================================================ */

export const RESONANCE_PARAMS = {
  /** Bugün tamamlanan görevlerin eksen enerjisine anlık katkı katsayısı */
  todayLiveBoostWeight: 0.45,
  /** Eksenler arası dengesizliğin (standart sapma) denge skorunu kırma çarpanı */
  symmetryPenaltyFactor: 1.45,
  /** Standart sapmadan görsel kaos/türbülans üretme çarpanı */
  chaosAmplifier: 2.4,
  /** Ortalama enerji bu değerin altındaysa durum 'dormant' (durgun) sayılır */
  dormantMeanThreshold: 0.04,
  /** Kaos bu değerin üzerindeyse durum 'chaotic' (kaotik akım) sayılır */
  chaoticThreshold: 0.42,
  /** Denge skoru bu yüzdeden büyük veya eşitse durum 'harmonic' (saf rezonans) olur */
  harmonicScoreThreshold: 52,
  /** Görsel çizimde kutupların merkezde kaybolmaması için minimum taban ağırlık */
  minVisualPoleWeight: 0.12,
} as const;

export interface CategoryStat {
  category: Category;
  habitCount: number;
  todayCompleted: number;
  todayRatio: number; // 0..1 (birikimli kısmi ilerleme dahil)
  thirtyDayRatio: number; // 0..1
}

export type ResonanceStateKind =
  | 'dormant'
  | 'chaotic'
  | 'awakening'
  | 'harmonic';

export interface ResonanceMetrics {
  zihin: number;
  derin: number;
  yaratim: number;
  beden: number;
  uretim: number;
  poleWeights: {
    zihin: number;
    derin: number;
    yaratim: number;
    beden: number;
    uretim: number;
  };
  mean: number;
  stdDev: number;
  symmetry: number;
  chaos: number; // 0..1
  harmonyScore: number; // 0..100 (DENGE skoru)
  state: ResonanceStateKind;
}

export function buildCategoryStats(
  snapshot: HabTrackSnapshot,
  today = new Date()
): CategoryStat[] {
  const countMap = new Map<string, number>();
  for (const c of snapshot.completions) {
    const key = `${c.habitId}::${c.date}`;
    countMap.set(key, (countMap.get(key) ?? 0) + 1);
  }
  const todayStr = formatLocalDate(today);

  return CATEGORIES.map((category) => {
    const catHabits = snapshot.habits.filter(
      (h) => !h.archived && h.category === category
    );
    const todayActiveHabits = catHabits.filter(
      (h) =>
        isHabitScheduledForDate(h, todayStr, snapshot.dayOverrides) ||
        (countMap.get(`${h.id}::${todayStr}`) ?? 0) > 0
    );
    const habitCount = todayActiveHabits.length;

    let todayCompleted = 0;
    let todayProgressSum = 0;
    for (const h of todayActiveHabits) {
      const cnt = countMap.get(`${h.id}::${todayStr}`) ?? 0;
      const { baseProgress, extraReps, isSatisfied } = computeHabitDayProgress(
        h,
        cnt
      );
      todayProgressSum += baseProgress + extraReps * 0.25;
      if (isSatisfied) {
        todayCompleted += 1;
      }
    }

    const todayRatio =
      habitCount === 0 ? 0 : Math.min(1, todayProgressSum / habitCount);

    let hits = 0;
    let possible = 0;
    for (let i = 0; i < 30; i++) {
      const ds = formatLocalDate(getDateDaysAgo(today, i));
      for (const h of catHabits) {
        const cnt = countMap.get(`${h.id}::${ds}`) ?? 0;
        const scheduled = isHabitScheduledForDate(
          h,
          ds,
          snapshot.dayOverrides
        );
        if (!scheduled && cnt === 0) continue;
        possible += 1;
        if (cnt > 0) {
          const { baseProgress, extraReps } = computeHabitDayProgress(h, cnt);
          hits += baseProgress + extraReps * 0.25;
        }
      }
    }

    return {
      category,
      habitCount,
      todayCompleted,
      todayRatio,
      thirtyDayRatio: possible === 0 ? 0 : Math.min(1, hits / possible),
    };
  });
}

/**
 * 5 yaşam ekseninin (Zihin, Derin Çalışma, Yaratım, Beden, Üretim) enerjisini,
 * aralarındaki simetri/kaos oranını ve DENGE (harmonyScore) yüzdesini hesaplar.
 */
export function computeResonanceMetrics(stats: CategoryStat[]): ResonanceMetrics {
  const map = new Map<string, number>();
  for (const s of stats) {
    const todayBoost = s.todayRatio * RESONANCE_PARAMS.todayLiveBoostWeight;
    map.set(s.category, Math.max(s.thirtyDayRatio, todayBoost));
  }

  const zihin = map.get('ZİHİN') ?? 0;
  const derin = map.get('DERİN ÇALIŞMA') ?? 0;
  const yaratim = map.get('YARATIM') ?? 0;
  const beden = map.get('BEDEN') ?? 0;
  const uretim = map.get('ÜRETİM') ?? 0;

  const vals = [zihin, derin, yaratim, beden, uretim];
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
  const variance =
    vals.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / vals.length;
  const stdDev = Math.sqrt(variance);

  const symmetry = Math.max(
    0,
    1 - stdDev * RESONANCE_PARAMS.symmetryPenaltyFactor
  );
  const chaos =
    mean === 0 ? 0.15 : Math.min(1, stdDev * RESONANCE_PARAMS.chaosAmplifier);
  const harmonyScore = mean === 0 ? 0 : Math.round(mean * symmetry * 100);

  let state: ResonanceStateKind = 'awakening';
  if (mean < RESONANCE_PARAMS.dormantMeanThreshold) {
    state = 'dormant';
  } else if (chaos > RESONANCE_PARAMS.chaoticThreshold) {
    state = 'chaotic';
  } else if (harmonyScore >= RESONANCE_PARAMS.harmonicScoreThreshold) {
    state = 'harmonic';
  }

  const minW = RESONANCE_PARAMS.minVisualPoleWeight;
  return {
    zihin,
    derin,
    yaratim,
    beden,
    uretim,
    poleWeights: {
      zihin: Math.max(minW, zihin),
      derin: Math.max(minW, derin),
      yaratim: Math.max(minW, yaratim),
      beden: Math.max(minW, beden),
      uretim: Math.max(minW, uretim),
    },
    mean,
    stdDev,
    symmetry,
    chaos,
    harmonyScore,
    state,
  };
}

/* ============================================================================
   BÖLÜM 5 — KUANTUM ISI HARİTASI TAKVİM VE ORBİTAL ENERJİ HESAPLAMALARI
   ============================================================================ */

export const QUANTUM_ORBITAL_PARAMS = {
  /** Düşük tamamlama günlerindeki başlangıç orbital yarıçapı */
  baseOuterRadius: 0.58,
  /** %100 tamamlamaya doğru eklenen yarıçap kazancı (0.58 + 0.36 = 0.94) */
  radiusGain: 0.36,
  /** Squircle / dairesel üs (2.0 = tam daire, >2 = yumuşatılmış kare) */
  shapeExponent: 2.15,
  /** Kenarlara giderken uzay karanlığına sönümlenme dikliği */
  falloffExponent: 2.2,
  /** Düşük oranlı günlerin de görünür kalması için algısal taban parlaklık */
  minPerceivedIntensity: 0.28,
  /** Merkezdeki kor/ateş çekirdeğinin yanmaya başladığı minimum tamamlama oranı */
  coreIgnitionThreshold: 0.55,
  /** Birikimli (additive) görevlerde ilk tekrardan sonraki her ek tekrarın ısı bonusu */
  additiveBonusPerExtraSession: 0.12,
} as const;

export interface HeatmapCell {
  date: string;
  dayNumber: string;
  monthIndex: number;
  year: number;
  dayOfWeek: number; // 0 = Pzt ... 6 = Paz
  completedCount: number;
  totalHabits: number;
  ratio: number; // 0..1
  level: 0 | 1 | 2 | 3 | 4;
  completedHabitNames: string[];
  isToday: boolean;
  isFuture: boolean;
}

export function ratioToLevel(ratio: number): 0 | 1 | 2 | 3 | 4 {
  if (ratio <= 0) return 0;
  if (ratio <= 0.28) return 1;
  if (ratio <= 0.55) return 2;
  if (ratio <= 0.85) return 3;
  return 4;
}

/**
 * Tek bir takvim hücresinin içindeki (localX, localY) noktasının
 * kuantum olasılık/ışık enerjisini (0..1) hesaplar.
 */
export function computeQuantumOrbitalEnergy(
  localX: number,
  localY: number,
  selfRatio: number,
  silkWave: number
): number {
  if (selfRatio <= 0) return 0;

  const dx = (localX - 0.5) * 2;
  const dy = (localY - 0.5) * 2;
  const p = QUANTUM_ORBITAL_PARAMS.shapeExponent;
  const dist = Math.pow(
    Math.pow(Math.abs(dx), p) + Math.pow(Math.abs(dy), p),
    1 / p
  );

  const outerRadius =
    QUANTUM_ORBITAL_PARAMS.baseOuterRadius +
    selfRatio * QUANTUM_ORBITAL_PARAMS.radiusGain;

  if (dist >= outerRadius) return 0;

  const normD = dist / outerRadius;
  const falloff = Math.pow(
    1 - normD * normD,
    QUANTUM_ORBITAL_PARAMS.falloffExponent
  );

  const minI = QUANTUM_ORBITAL_PARAMS.minPerceivedIntensity;
  const perceivedIntensity = minI + (1 - minI) * Math.pow(selfRatio, 0.85);
  const silkFactor = 0.95 + silkWave * 0.1;

  let energy = perceivedIntensity * falloff * silkFactor;

  if (
    selfRatio >= QUANTUM_ORBITAL_PARAMS.coreIgnitionThreshold &&
    normD < 0.62
  ) {
    const coreCurve = Math.pow(1 - (normD / 0.62) ** 2, 2.0);
    energy += coreCurve * 0.2 * selfRatio;
  }

  return energy;
}

export function buildHeatmapCells(
  snapshot: HabTrackSnapshot,
  categoryFilter: Category | 'ALL',
  totalDays = 28,
  today = new Date()
): HeatmapCell[] {
  const activeHabits = snapshot.habits.filter(
    (h) => !h.archived && (categoryFilter === 'ALL' || h.category === categoryFilter)
  );
  const activeIds = new Set(activeHabits.map((h) => h.id));

  const countsByDate = new Map<string, Map<string, number>>();
  for (const c of snapshot.completions) {
    if (!activeIds.has(c.habitId)) continue;
    let dateMap = countsByDate.get(c.date);
    if (!dateMap) {
      dateMap = new Map<string, number>();
      countsByDate.set(c.date, dateMap);
    }
    dateMap.set(c.habitId, (dateMap.get(c.habitId) ?? 0) + 1);
  }

  const normalizedToday = new Date(today);
  normalizedToday.setHours(12, 0, 0, 0);
  const todayStr = formatLocalDate(normalizedToday);

  const jsDay = normalizedToday.getDay();
  const mondayBasedToday = jsDay === 0 ? 6 : jsDay - 1;
  const daysUntilSunday = 6 - mondayBasedToday;

  const endSunday = new Date(normalizedToday);
  endSunday.setDate(normalizedToday.getDate() + daysUntilSunday);

  const cells: HeatmapCell[] = [];
  for (let i = totalDays - 1; i >= 0; i--) {
    const cellDate = getDateDaysAgo(endSunday, i);
    const dateStr = formatLocalDate(cellDate);
    const isFuture = dateStr > todayStr;
    const dateMap = isFuture ? undefined : countsByDate.get(dateStr);

    const scheduledForDay = activeHabits.filter((h) =>
      isHabitScheduledForDate(h, dateStr, snapshot.dayOverrides)
    );
    const dayTotalHabits = scheduledForDay.length;

    const completedNames: string[] = [];
    let scheduledProgressSum = 0;
    let scheduledSatisfiedCount = 0;
    let extraAdditiveReps = 0;
    if (dateMap) {
      for (const h of activeHabits) {
        const cnt = dateMap.get(h.id) ?? 0;
        if (cnt > 0) {
          const { target, baseProgress, extraReps, isSatisfied } =
            computeHabitDayProgress(h, cnt);
          const countLabel =
            h.additive && target > 1
              ? ` (${cnt}/${target})`
              : cnt > 1
              ? ` (×${cnt})`
              : '';
          completedNames.push(`${h.name}${countLabel}`);

          const wasScheduled = scheduledForDay.some((sh) => sh.id === h.id);
          if (wasScheduled) {
            scheduledProgressSum += baseProgress;
            if (isSatisfied) {
              scheduledSatisfiedCount += 1;
            }
            extraAdditiveReps += extraReps;
          } else {
            extraAdditiveReps += baseProgress + extraReps;
          }
        }
      }
    }

    const completedCount = scheduledSatisfiedCount || completedNames.length;
    const denom = dayTotalHabits > 0 ? dayTotalHabits : completedNames.length;
    const baseRatio =
      isFuture || denom === 0 ? 0 : scheduledProgressSum / denom;
    const bonusRatio =
      extraAdditiveReps * QUANTUM_ORBITAL_PARAMS.additiveBonusPerExtraSession;
    const ratio =
      isFuture || denom === 0 ? 0 : Math.min(1, baseRatio + bonusRatio);

    const cellJsDay = cellDate.getDay();
    const mondayIdx = cellJsDay === 0 ? 6 : cellJsDay - 1;

    cells.push({
      date: dateStr,
      dayNumber: String(cellDate.getDate()).padStart(2, '0'),
      monthIndex: cellDate.getMonth(),
      year: cellDate.getFullYear(),
      dayOfWeek: mondayIdx,
      completedCount,
      totalHabits: dayTotalHabits,
      ratio,
      level: isFuture ? 0 : ratioToLevel(ratio),
      completedHabitNames: completedNames,
      isToday: dateStr === todayStr,
      isFuture,
    });
  }

  return cells;
}

export function formatHeatmapPeriodLabel(
  cells: HeatmapCell[],
  monthsLong: readonly string[]
): string {
  if (cells.length === 0) return '';
  const first = cells[0];
  const lastActive =
    [...cells].reverse().find((c) => !c.isFuture) ?? cells[cells.length - 1];

  const firstMonth = monthsLong[first.monthIndex];
  const lastMonth = monthsLong[lastActive.monthIndex];

  if (first.year === lastActive.year) {
    if (first.monthIndex === lastActive.monthIndex) {
      return `${lastMonth} ${lastActive.year}`;
    }
    return `${firstMonth} – ${lastMonth} ${lastActive.year}`;
  }
  return `${firstMonth} ${first.year} – ${lastMonth} ${lastActive.year}`;
}

/* ============================================================================
   BÖLÜM 6 — 30 GÜNLÜK DİKEY FREKANS SPEKTRUMU HESAPLAMASI
   ============================================================================ */

export interface FrequencyBarPoint {
  date: string;
  shortLabel: string;
  completedCount: number;
  totalHabits: number;
  ratio: number;
}

export function buildFrequencySeries(
  snapshot: HabTrackSnapshot,
  days = 30,
  today = new Date()
): FrequencyBarPoint[] {
  const activeHabits = snapshot.habits.filter((h) => !h.archived);
  const activeIds = new Set(activeHabits.map((h) => h.id));

  const countsByDate = new Map<string, Set<string>>();
  for (const c of snapshot.completions) {
    if (!activeIds.has(c.habitId)) continue;
    const set = countsByDate.get(c.date) ?? new Set<string>();
    set.add(c.habitId);
    countsByDate.set(c.date, set);
  }

  const points: FrequencyBarPoint[] = [];
  for (let offset = days - 1; offset >= 0; offset--) {
    const d = getDateDaysAgo(today, offset);
    const dateStr = formatLocalDate(d);
    const dayScheduled = getScheduledHabitsForDate(
      activeHabits,
      dateStr,
      snapshot.dayOverrides
    );
    const dayTotal = dayScheduled.length;
    const completedCount = countsByDate.get(dateStr)?.size ?? 0;
    const ratio =
      dayTotal === 0
        ? completedCount > 0
          ? 1
          : 0
        : Math.min(1, completedCount / dayTotal);
    const dayNum = String(d.getDate()).padStart(2, '0');
    const monthNum = String(d.getMonth() + 1).padStart(2, '0');

    points.push({
      date: dateStr,
      shortLabel: `${dayNum}.${monthNum}`,
      completedCount,
      totalHabits: dayTotal,
      ratio,
    });
  }

  return points;
}

/* ============================================================================
   BÖLÜM 7 — 14 GÜNLÜK SERT VERİ (HARD FACTS) & KİŞİSEL ANLATI METRİKLERİ
   ============================================================================ */

export type TimeWindowKey = 'morning' | 'midday' | 'evening' | 'night' | 'none';

export interface HardFactDigest {
  hasActivity: boolean;
  fourteenDayTotalLocks: number;
  fourteenDayPossibleLocks: number;
  fourteenDayRatePct: number;
  sevenDayMomentumPct: number; // Örn: +18 veya -12 puan
  peakWindow: TimeWindowKey;
  peakWindowSharePct: number;
  anchorHabit: {
    name: string;
    category: Category;
    fourteenDayPct: number;
    currentStreak: number;
  } | null;
  frictionHabit: {
    name: string;
    category: Category;
    fourteenDayPct: number;
  } | null;
}

export function computeHardFactDigest(
  snapshot: HabTrackSnapshot,
  rows: HabitStreakRow[],
  today = new Date()
): HardFactDigest {
  const habitCount = rows.length;
  const fourteenDayPossibleLocks = habitCount * 14;

  if (habitCount === 0) {
    return {
      hasActivity: false,
      fourteenDayTotalLocks: 0,
      fourteenDayPossibleLocks: 0,
      fourteenDayRatePct: 0,
      sevenDayMomentumPct: 0,
      peakWindow: 'none',
      peakWindowSharePct: 0,
      anchorHabit: null,
      frictionHabit: null,
    };
  }

  let prev7Total = 0;
  let recent7Total = 0;
  for (const r of rows) {
    prev7Total += r.last14Days.slice(0, 7).filter(Boolean).length;
    recent7Total += r.last14Days.slice(7, 14).filter(Boolean).length;
  }

  const fourteenDayTotalLocks = prev7Total + recent7Total;
  const fourteenDayRatePct =
    fourteenDayPossibleLocks > 0
      ? Math.round((fourteenDayTotalLocks / fourteenDayPossibleLocks) * 100)
      : 0;

  const prev7Pct = (prev7Total / (habitCount * 7)) * 100;
  const recent7Pct = (recent7Total / (habitCount * 7)) * 100;
  const sevenDayMomentumPct = Math.round(recent7Pct - prev7Pct);

  // Son 14 gündeki tamamlanma saatlerinden biyolojik pik penceresini bul
  const cutoffDateStr = formatLocalDate(getDateDaysAgo(today, 13));
  const activeIds = new Set(rows.map((r) => r.habit.id));
  const buckets: Record<Exclude<TimeWindowKey, 'none'>, number> = {
    morning: 0, // 06:00 - 11:59
    midday: 0, // 12:00 - 16:59
    evening: 0, // 17:00 - 21:59
    night: 0, // 22:00 - 05:59
  };
  let validTimestampCount = 0;

  for (const c of snapshot.completions) {
    if (!activeIds.has(c.habitId) || c.date < cutoffDateStr) continue;
    const dt = new Date(c.completedAt);
    if (Number.isNaN(dt.getTime())) continue;
    validTimestampCount++;
    const h = dt.getHours();
    if (h >= 6 && h < 12) buckets.morning++;
    else if (h >= 12 && h < 17) buckets.midday++;
    else if (h >= 17 && h < 22) buckets.evening++;
    else buckets.night++;
  }

  let peakWindow: TimeWindowKey = 'none';
  let peakWindowSharePct = 0;
  if (validTimestampCount > 0) {
    const sortedBuckets = (
      Object.entries(buckets) as Array<[Exclude<TimeWindowKey, 'none'>, number]>
    ).sort((a, b) => b[1] - a[1]);
    peakWindow = sortedBuckets[0][0];
    peakWindowSharePct = Math.round(
      (sortedBuckets[0][1] / validTimestampCount) * 100
    );
  }

  const sortedByStrength = [...rows].sort((a, b) => {
    if (b.fourteenDayCount !== a.fourteenDayCount) {
      return b.fourteenDayCount - a.fourteenDayCount;
    }
    return b.currentStreak - a.currentStreak;
  });

  const best = sortedByStrength[0];
  const worst =
    sortedByStrength.length > 1
      ? sortedByStrength[sortedByStrength.length - 1]
      : null;

  const hasActivity = fourteenDayTotalLocks > 0;

  return {
    hasActivity,
    fourteenDayTotalLocks,
    fourteenDayPossibleLocks,
    fourteenDayRatePct,
    sevenDayMomentumPct,
    peakWindow,
    peakWindowSharePct,
    anchorHabit:
      hasActivity && best
        ? {
            name: best.habit.name,
            category: best.habit.category,
            fourteenDayPct: best.fourteenDayPct,
            currentStreak: best.currentStreak,
          }
        : null,
    frictionHabit:
      hasActivity && worst && worst.habit.id !== best?.habit.id
        ? {
            name: worst.habit.name,
            category: worst.habit.category,
            fourteenDayPct: worst.fourteenDayPct,
          }
        : null,
  };
}
