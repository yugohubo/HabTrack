import { tr } from '../i18n/locales/tr';
import {
  Category,
  DailyImprint,
  FocusSession,
  Habit,
  HabitCompletion,
  HabTrackSnapshot,
  VioletThemeId,
} from './types';

export const CATEGORIES: readonly Category[] = [
  'DERİN ÇALIŞMA',
  'ÜRETİM',
  'YARATIM',
  'ZİHİN',
  'BEDEN',
] as const;

export const CATEGORY_CODES: Record<Category, string> = {
  'DERİN ÇALIŞMA': 'DC-01',
  ÜRETİM: 'UR-02',
  YARATIM: 'YR-03',
  ZİHİN: 'ZH-04',
  BEDEN: 'BD-05',
};

export const FOCUS_PRESETS = [25, 45, 60] as const;
export const HABIT_DURATION_OPTIONS = [15, 25, 45, 60, 90] as const;
export const ADDITIVE_TARGET_PRESETS = [2, 3, 4, 5, 8] as const;

export interface SoundChannel {
  id: string;
  label: string;
  subtitle: string;
  url: string;
}

export const CURATED_SOUND_CHANNELS: readonly SoundChannel[] = [
  {
    id: 'hypnotic-techno',
    label: tr.soundChannels['hypnotic-techno'].label,
    subtitle: tr.soundChannels['hypnotic-techno'].subtitle,
    url: 'https://www.youtube.com/results?search_query=hypnotic+deep+dark+minimal+techno+mix+focus',
  },
  {
    id: 'void-ambient',
    label: tr.soundChannels['void-ambient'].label,
    subtitle: tr.soundChannels['void-ambient'].subtitle,
    url: 'https://www.youtube.com/results?search_query=dark+space+ambient+deep+focus+no+beat',
  },
  {
    id: 'gamma-40hz',
    label: tr.soundChannels['gamma-40hz'].label,
    subtitle: tr.soundChannels['gamma-40hz'].subtitle,
    url: 'https://www.youtube.com/results?search_query=40hz+binaural+beats+pure+deep+focus',
  },
] as const;

export interface VioletThemeSpec {
  id: VioletThemeId;
  label: string;
  subtitle: string;
  legendCss: string;
  stops: Array<[number, number, number, number]>;
}

export const VIOLET_THEME_COLLECTION: readonly VioletThemeSpec[] = [
  {
    id: 'obsidian',
    label: tr.violetThemes.obsidian.label,
    subtitle: tr.violetThemes.obsidian.subtitle,
    legendCss:
      'linear-gradient(90deg, #050507 0%, #140236 24%, #5c00c4 52%, #b8067e 74%, #ec2a2e 89%, #ff8818 100%)',
    stops: [
      [0.0, 5, 5, 7],
      [0.09, 13, 2, 34],
      [0.26, 42, 0, 108],
      [0.48, 98, 0, 198],
      [0.68, 178, 6, 128],
      [0.85, 236, 40, 44],
      [1.0, 255, 138, 24],
    ],
  },
  {
    id: 'indigo',
    label: tr.violetThemes.indigo.label,
    subtitle: tr.violetThemes.indigo.subtitle,
    legendCss:
      'linear-gradient(90deg, #050508 0%, #0b0430 24%, #3c00bd 52%, #a60092 74%, #eb1842 89%, #ff6e16 100%)',
    stops: [
      [0.0, 5, 5, 8],
      [0.09, 9, 4, 40],
      [0.28, 28, 2, 122],
      [0.52, 76, 0, 212],
      [0.73, 168, 0, 146],
      [0.88, 236, 24, 66],
      [1.0, 255, 112, 22],
    ],
  },
  {
    id: 'ember',
    label: tr.violetThemes.ember.label,
    subtitle: tr.violetThemes.ember.subtitle,
    legendCss:
      'linear-gradient(90deg, #050507 0%, #1c0222 24%, #780062 52%, #cc0c44 74%, #f55016 89%, #ffa424 100%)',
    stops: [
      [0.0, 5, 5, 7],
      [0.09, 22, 2, 28],
      [0.26, 68, 0, 78],
      [0.48, 136, 0, 102],
      [0.7, 208, 12, 66],
      [0.86, 246, 80, 22],
      [1.0, 255, 166, 36],
    ],
  },
  {
    id: 'ultraviolet',
    label: tr.violetThemes.ultraviolet.label,
    subtitle: tr.violetThemes.ultraviolet.subtitle,
    legendCss:
      'linear-gradient(90deg, #050508 0%, #180042 24%, #7a00eb 52%, #d800a4 74%, #fa124e 89%, #ff5622 100%)',
    stops: [
      [0.0, 5, 5, 8],
      [0.09, 18, 0, 48],
      [0.28, 64, 0, 166],
      [0.52, 138, 0, 242],
      [0.74, 216, 0, 164],
      [0.89, 250, 18, 78],
      [1.0, 255, 86, 34],
    ],
  },
  {
    id: 'smoked',
    label: tr.violetThemes.smoked.label,
    subtitle: tr.violetThemes.smoked.subtitle,
    legendCss:
      'linear-gradient(90deg, #050507 0%, #120d22 24%, #481c74 52%, #982258 74%, #d6422a 89%, #f2862c 100%)',
    stops: [
      [0.0, 5, 5, 7],
      [0.1, 14, 10, 28],
      [0.3, 40, 20, 76],
      [0.54, 86, 28, 128],
      [0.76, 158, 34, 88],
      [0.9, 216, 66, 40],
      [1.0, 244, 136, 44],
    ],
  },
] as const;

export function createStarterHabits(nowIso = new Date().toISOString()): Habit[] {
  const specs: Array<{
    id: string;
    name: string;
    category: Category;
    focusMinutes?: number;
    additive?: boolean;
    targetCount?: number;
  }> = [
    {
      id: 'hab-dc-1',
      name: tr.starterHabits.dc1,
      category: 'DERİN ÇALIŞMA',
      focusMinutes: 60,
      additive: true,
      targetCount: 2,
    },
    {
      id: 'hab-dc-2',
      name: tr.starterHabits.dc2,
      category: 'DERİN ÇALIŞMA',
      focusMinutes: 45,
    },
    {
      id: 'hab-ur-1',
      name: tr.starterHabits.ur1,
      category: 'ÜRETİM',
      focusMinutes: 45,
    },
    {
      id: 'hab-ur-2',
      name: tr.starterHabits.ur2,
      category: 'ÜRETİM',
      focusMinutes: 15,
    },
    {
      id: 'hab-yr-1',
      name: tr.starterHabits.yr1,
      category: 'YARATIM',
      focusMinutes: 45,
    },
    {
      id: 'hab-zh-1',
      name: tr.starterHabits.zh1,
      category: 'ZİHİN',
    },
    {
      id: 'hab-zh-2',
      name: tr.starterHabits.zh2,
      category: 'ZİHİN',
      focusMinutes: 25,
    },
    {
      id: 'hab-bd-1',
      name: tr.starterHabits.bd1,
      category: 'BEDEN',
    },
    {
      id: 'hab-bd-2',
      name: tr.starterHabits.bd2,
      category: 'BEDEN',
    },
  ];

  return specs.map((item, index) => ({
    id: item.id,
    name: item.name,
    category: item.category,
    focusMinutes: item.focusMinutes,
    additive: item.additive,
    targetCount: item.targetCount,
    createdAt: nowIso,
    order: index,
  }));
}

export function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const SAMPLE_IMPRINTS = [
  'Gece odağı çok berraktı; zaman algısı tamamen eridi.',
  'Sabah ilk saatte en zor problemi çözdüm, günün geri kalanı hafif aktı.',
  'Yorgun başladım ama odak seansı sonrası ritim yerine oturdu.',
  'Beden ve zihin dengesi yerindeydi; yürüyüş sonrası fikir açıldı.',
  'Az ama öz üretim. Gürültüyü kapattığım bir gündü.',
  'Derin okuma seansı yeni bir perspektif açtı.',
  'Kesintisiz akış — hiç ekran bölünmesi yaşamadım.',
];

export function buildSimulationSnapshot(baseHabits: Habit[]): HabTrackSnapshot {
  const starter = createStarterHabits();
  const habits: Habit[] =
    baseHabits.length > 0
      ? baseHabits.some((h) => !h.archived && h.category === 'YARATIM')
        ? baseHabits
        : [
            ...baseHabits,
            starter.find((h) => h.category === 'YARATIM')!,
          ]
      : starter;
  const completions: HabitCompletion[] = [];
  const focusSessions: FocusSession[] = [];
  const imprints: DailyImprint[] = [];
  const today = new Date();
  today.setHours(12, 0, 0, 0);

  for (let offset = 90; offset >= 0; offset--) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    const dateStr = formatLocalDate(d);
    const dayOfWeek = d.getDay();

    const progressFactor = (90 - offset) / 90;
    const weekendDip = dayOfWeek === 0 ? -0.12 : dayOfWeek === 6 ? -0.05 : 0.06;

    let dailyCompleted = 0;
    habits.forEach((habit, idx) => {
      const seed = Math.sin((offset + 1) * 12.9898 + (idx + 1) * 78.233) * 43758.5453;
      const pseudoRandom = seed - Math.floor(seed);
      const threshold = 0.42 + progressFactor * 0.36 + weekendDip - (idx % 2) * 0.06;

      if (pseudoRandom < threshold) {
        dailyCompleted++;
        const reps =
          habit.additive && habit.targetCount && habit.targetCount > 1
            ? Math.max(
                1,
                Math.min(
                  habit.targetCount + 1,
                  Math.round(pseudoRandom * (habit.targetCount + 1))
                )
              )
            : 1;
        for (let r = 0; r < reps; r++) {
          const hour = 8 + ((idx * 2 + r * 2 + (offset % 5)) % 13);
          const minute = (offset * 7 + idx * 13 + r * 19) % 60;
          const stamp = new Date(d);
          stamp.setHours(hour, minute, 0, 0);
          completions.push({
            habitId: habit.id,
            date: dateStr,
            completedAt: stamp.toISOString(),
          });
        }
      }
    });

    if (dailyCompleted >= Math.ceil(habits.length * 0.5) && offset % 2 === 0) {
      imprints.push({
        date: dateStr,
        note: SAMPLE_IMPRINTS[offset % SAMPLE_IMPRINTS.length],
        updatedAt: d.toISOString(),
      });
    }

    const focusSeed = Math.sin((offset + 3) * 45.164) * 19283.12;
    const focusRand = focusSeed - Math.floor(focusSeed);
    if (focusRand < 0.58 + progressFactor * 0.25) {
      const sessionsCount = focusRand < 0.28 ? 2 : 1;
      for (let s = 0; s < sessionsCount; s++) {
        focusSessions.push({
          id: `sim-focus-${dateStr}-${s}`,
          date: dateStr,
          durationMinutes: s === 0 ? 60 : 45,
          completedAt: d.toISOString(),
        });
      }
    }
  }

  return {
    schemaVersion: 2,
    habits,
    completions,
    focusSessions,
    imprints,
  };
}
