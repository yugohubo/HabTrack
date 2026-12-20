export type Category =
  | 'DERİN ÇALIŞMA'
  | 'ÜRETİM'
  | 'YARATIM'
  | 'ZİHİN'
  | 'BEDEN';

export type UILayer = 'flow' | 'frame';

/** Pazartesi = 0 ... Pazar = 6 */
export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type VioletThemeId =
  | 'obsidian'
  | 'indigo'
  | 'ember'
  | 'ultraviolet'
  | 'smoked';

export interface Habit {
  id: string;
  name: string;
  category: Category;
  createdAt: string; // ISO-8601
  focusMinutes?: number; // Bu göreve özel varsayılan odak süresi (örn. 25, 45, 60)
  additive?: boolean; // Gün içinde birden fazla kez tamamlanabilen (1/3, 2/3, 3/3...) birikimli görev
  /**
   * Birikimli (additive) görevlerde günlük hedef tekrar adedi (örn. 3 -> 1/3, 2/3, 3/3).
   */
  targetCount?: number;
  /**
   * Haftalık aktif günler (0=Pzt .. 6=Paz).
   * Tanımsız (undefined) veya 7 elemanlıysa haftanın her günü aktiftir.
   * Boş dizi ([]) ise hiçbir günde aktif değildir (tüm günlerden çıkarılmış / pasif).
   */
  scheduleDays?: WeekdayIndex[];
  /**
   * Yalnızca tek bir takvim gününe (YYYY-MM-DD) özel oluşturulan görev.
   * Haftanın kalan günlerini hiç bükmez.
   */
  onlyDate?: string;
  archived?: boolean;
  order: number;
}

/**
 * Haftalık genel şablonu bozmadan yalnızca belirli bir tarihin (YYYY-MM-DD)
 * akışını bükebilmeyi sağlayan günlük istisna kaydı.
 */
export interface DailyPlanOverride {
  addedHabitIds?: string[];
  skippedHabitIds?: string[];
}

export interface HabitCompletion {
  habitId: string;
  date: string; // YYYY-MM-DD
  completedAt: string; // ISO-8601
}

export interface FocusSession {
  id: string;
  date: string; // YYYY-MM-DD
  durationMinutes: number;
  habitId?: string; // Odak oturumunun eşleştiği görev (varsa)
  completedAt: string; // ISO-8601
}

export interface DailyImprint {
  date: string; // YYYY-MM-DD
  note: string;
  updatedAt: string; // ISO-8601
}

export interface HabTrackSnapshot {
  schemaVersion: number;
  updatedAt?: string; // Son yazım zaman damgası (ISO-8601, LWW uzlaştırma için)
  habits: Habit[];
  completions: HabitCompletion[];
  /**
   * Bilinçli geri alınan (tik kaldırma / -1) tamamlama kayıtlarının mezar taşı (Tombstone) anahtarları:
   * format: "${habitId}::${date}::${completedAt}". (A U B) \ (R_A U R_B) uzlaştırmasında hortlamayı önler.
   */
  removedCompletionKeys?: string[];
  focusSessions: FocusSession[];
  imprints: DailyImprint[];
  dayOverrides?: Record<string, DailyPlanOverride>;
}
