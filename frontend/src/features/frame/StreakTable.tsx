import React from 'react';
import { HabitStreakRow } from '../../core/calculations';
import { Category } from '../../core/types';
import { useI18n } from '../../i18n';
import { Panel } from '../../ui/Panel';

interface StreakTableProps {
  rows: HabitStreakRow[];
}

const AXIS_DOT: Record<Category, string> = {
  'DERİN ÇALIŞMA': '#A218FF',
  ÜRETİM: '#FFB410',
  YARATIM: '#10E898',
  ZİHİN: '#00D4FF',
  BEDEN: '#FF2258',
};

export const StreakTable: React.FC<StreakTableProps> = ({ rows }) => {
  const { t } = useI18n();

  return (
    <Panel
      ariaLabel={t.frame.streaks.ariaLabel}
      title={t.frame.streaks.title}
      rightSlot={<span className="micro-label">{t.frame.streaks.subtitle}</span>}
    >
      <div className="streak-table">
        {rows.map((row) => {
          const accent = AXIS_DOT[row.habit.category];
          return (
            <div key={row.habit.id} className="streak-row">
              <div className="streak-row-info">
                <span className="streak-row-name">
                  <span
                    className="axis-color-pip"
                    style={{
                      backgroundColor: accent,
                      display: 'inline-block',
                      marginRight: '8px',
                      verticalAlign: 'middle',
                    }}
                    aria-hidden="true"
                  />
                  {row.habit.name}
                </span>
                <span className="micro-label">
                  {t.categories[row.habit.category]}
                </span>
              </div>

              <div className="spark-14" aria-label={t.frame.streaks.sparkAria}>
                {row.last14Days.map((hit, i) => (
                  <span key={i} className={`spark-bit ${hit ? 'hit' : ''}`} />
                ))}
              </div>

              <div className="streak-metrics">
                <span>
                  {t.frame.streaks.currentPrefix}:{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {String(row.currentStreak).padStart(2, '0')}
                    {t.habits.dayShortSuffix}
                  </strong>
                </span>
                <span>
                  {t.frame.streaks.bestPrefix}:{' '}
                  {String(row.bestStreak).padStart(2, '0')}
                  {t.habits.dayShortSuffix}
                </span>
                <span>30G: {row.thirtyDayCount}/30</span>
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
};
