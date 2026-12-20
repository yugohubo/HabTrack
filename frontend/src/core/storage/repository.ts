import { createStarterHabits, formatLocalDate } from '../config';
import { HabTrackSnapshot } from '../types';

const STORAGE_KEY = 'habtrack_noir_snapshot_v1';
const IDB_NAME = 'HabTrackExperienciaDB';
const IDB_VERSION = 1;
const STORE_PRIMARY = 'snapshots';
const STORE_BACKUPS = 'daily_backups';
const PRIMARY_KEY = 'active_snapshot';

export interface HabitRepository {
  load(): HabTrackSnapshot;
  hydrateDurable(): Promise<HabTrackSnapshot | null>;
  reconcile(
    localSnap: HabTrackSnapshot,
    durableSnap: HabTrackSnapshot
  ): HabTrackSnapshot;
  requestDurableStorage(): Promise<boolean>;
  save(snapshot: HabTrackSnapshot): void;
  resetToStarter(): HabTrackSnapshot;
  exportJson(snapshot: HabTrackSnapshot): string;
  parseImportJson(rawJson: string): HabTrackSnapshot | null;
}

function createInitialSnapshot(): HabTrackSnapshot {
  return {
    schemaVersion: 3,
    updatedAt: new Date(0).toISOString(),
    habits: createStarterHabits(),
    completions: [],
    removedCompletionKeys: [],
    focusSessions: [],
    imprints: [],
    dayOverrides: {},
  };
}

function sanitizeSnapshot(candidate: unknown): HabTrackSnapshot | null {
  if (!candidate || typeof candidate !== 'object') return null;
  const parsed = candidate as Partial<HabTrackSnapshot>;
  if (!Array.isArray(parsed.habits)) return null;

  const rawOverrides =
    parsed.dayOverrides && typeof parsed.dayOverrides === 'object'
      ? parsed.dayOverrides
      : {};

  return {
    schemaVersion: 3,
    updatedAt:
      typeof parsed.updatedAt === 'string' ? parsed.updatedAt : undefined,
    habits: parsed.habits.filter(
      (h) => h && typeof h.id === 'string' && typeof h.name === 'string'
    ),
    completions: Array.isArray(parsed.completions)
      ? parsed.completions.filter(
          (c) => c && typeof c.habitId === 'string' && typeof c.date === 'string'
        )
      : [],
    removedCompletionKeys: Array.isArray(parsed.removedCompletionKeys)
      ? parsed.removedCompletionKeys.filter((k) => typeof k === 'string')
      : [],
    focusSessions: Array.isArray(parsed.focusSessions)
      ? parsed.focusSessions.filter(
          (f) =>
            f &&
            typeof f.id === 'string' &&
            typeof f.durationMinutes === 'number'
        )
      : [],
    imprints: Array.isArray(parsed.imprints)
      ? parsed.imprints.filter(
          (i) => i && typeof i.date === 'string' && typeof i.note === 'string'
        )
      : [],
    dayOverrides: rawOverrides,
  };
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_PRIMARY)) {
          db.createObjectStore(STORE_PRIMARY);
        }
        if (!db.objectStoreNames.contains(STORE_BACKUPS)) {
          db.createObjectStore(STORE_BACKUPS);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeToIndexedDB(snapshot: HabTrackSnapshot): Promise<void> {
  const db = await openDatabase();
  if (!db) return;
  try {
    const tx = db.transaction([STORE_PRIMARY, STORE_BACKUPS], 'readwrite');
    tx.objectStore(STORE_PRIMARY).put(snapshot, PRIMARY_KEY);
    // Her gün için otomatik yerel yedek noktası tut
    const todayKey = `backup_${formatLocalDate(new Date())}`;
    tx.objectStore(STORE_BACKUPS).put(snapshot, todayKey);
  } catch {
    // IndexedDB yazım hatasını sessizce geç
  }
}

async function readFromIndexedDB(): Promise<HabTrackSnapshot | null> {
  const db = await openDatabase();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_PRIMARY, 'readonly');
      const req = tx.objectStore(STORE_PRIMARY).get(PRIMARY_KEY);
      req.onsuccess = () => resolve(sanitizeSnapshot(req.result));
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

/**
 * LocalStorage (A) ve IndexedDB (B) kopyaları kısmi olarak ayrıştığında
 * (A \ B != bos ve B \ A != bos) veri kaybını önleyen tekrarsız küme birleşimi (Set-Union + LWW).
 */
function reconcileSnapshots(
  localSnap: HabTrackSnapshot,
  durableSnap: HabTrackSnapshot
): HabTrackSnapshot {
  const localTs = localSnap.updatedAt ?? '';
  const durableTs = durableSnap.updatedAt ?? '';
  const localIsNewer = localTs >= durableTs;
  const authoritative = localIsNewer ? localSnap : durableSnap;
  const secondary = localIsNewer ? durableSnap : localSnap;

  // Görev listesinde en güncel yazım (authoritative) kazanır; böylece bilinçli silinen görev hortlamaz.
  // Ancak LocalStorage sıfırlanıp başlangıç setine düşmüşse (updatedAt === epoch(0)) IndexedDB görevleri korunur.
  const habits = authoritative.habits;
  const validHabitIds = new Set(habits.map((h) => h.id));

  // Tombstone (Mezar Taşı) Kümesi: R = R_A U R_B (en son 500 silinme iziyle sınırlı)
  const tombstoneSet = new Set<string>([
    ...(secondary.removedCompletionKeys ?? []),
    ...(authoritative.removedCompletionKeys ?? []),
  ]);

  // 1. Tamamlamalar: (A U B) \ (R_A U R_B) — silinme izi olan hiçbir kayıt geri hortlayamaz
  const completionMap = new Map<string, HabTrackSnapshot['completions'][number]>();
  for (const c of [...secondary.completions, ...authoritative.completions]) {
    if (!validHabitIds.has(c.habitId)) continue;
    const key = `${c.habitId}::${c.date}::${c.completedAt}`;
    if (tombstoneSet.has(key)) continue;
    completionMap.set(key, c);
  }

  const boundedTombstones = Array.from(tombstoneSet).slice(-500);

  // 2. Odak Oturumları: deterministik session.id anahtarıyla tekrarsız birleşim (A U B)
  const focusMap = new Map<string, HabTrackSnapshot['focusSessions'][number]>();
  for (const s of [...secondary.focusSessions, ...authoritative.focusSessions]) {
    focusMap.set(s.id, s);
  }

  // 3. Günün İzleri: date anahtarıyla Son-Yazım-Kazanır (Last-Write-Wins / updatedAt)
  const imprintMap = new Map<string, HabTrackSnapshot['imprints'][number]>();
  for (const imp of [...secondary.imprints, ...authoritative.imprints]) {
    const existing = imprintMap.get(imp.date);
    if (!existing || imp.updatedAt >= existing.updatedAt) {
      imprintMap.set(imp.date, imp);
    }
  }

  // 4. Günlük Esnetme Maskeleri: tarih bazında birleşim, en güncel kopya öncelikli
  const mergedOverrides = {
    ...(secondary.dayOverrides ?? {}),
    ...(authoritative.dayOverrides ?? {}),
  };

  return {
    schemaVersion: 3,
    updatedAt: authoritative.updatedAt ?? new Date().toISOString(),
    habits,
    completions: Array.from(completionMap.values()),
    removedCompletionKeys: boundedTombstones,
    focusSessions: Array.from(focusMap.values()),
    imprints: Array.from(imprintMap.values()),
    dayOverrides: mergedOverrides,
  };
}

export const localHabitRepository: HabitRepository = {
  load(): HabTrackSnapshot {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const initial = createInitialSnapshot();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
        return initial;
      }
      const clean = sanitizeSnapshot(JSON.parse(raw));
      return clean ?? createInitialSnapshot();
    } catch {
      return createInitialSnapshot();
    }
  },

  async hydrateDurable(): Promise<HabTrackSnapshot | null> {
    const idbSnap = await readFromIndexedDB();
    if (!idbSnap) return null;
    return idbSnap;
  },

  reconcile(
    localSnap: HabTrackSnapshot,
    durableSnap: HabTrackSnapshot
  ): HabTrackSnapshot {
    return reconcileSnapshots(localSnap, durableSnap);
  },

  async requestDurableStorage(): Promise<boolean> {
    try {
      if (navigator.storage && typeof navigator.storage.persist === 'function') {
        const already = await navigator.storage.persisted();
        if (already) return true;
        return await navigator.storage.persist();
      }
    } catch {
      // Yoksay
    }
    return false;
  },

  save(snapshot: HabTrackSnapshot): void {
    const stamped: HabTrackSnapshot = {
      ...snapshot,
      updatedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stamped));
    } catch {
      // LocalStorage kotasını sessizce geç
    }
    void writeToIndexedDB(stamped);
  },

  resetToStarter(): HabTrackSnapshot {
    const fresh = createInitialSnapshot();
    this.save(fresh);
    return fresh;
  },

  exportJson(snapshot: HabTrackSnapshot): string {
    return JSON.stringify(snapshot, null, 2);
  },

  parseImportJson(rawJson: string): HabTrackSnapshot | null {
    try {
      const parsed = JSON.parse(rawJson) as unknown;
      return sanitizeSnapshot(parsed);
    } catch {
      return null;
    }
  },
};
