import React from 'react';
import { useI18n } from '../../i18n';

interface KpiGridProps {
  overallStreak: number;
  thirtyDayConsistency: number;
  totalCompletions: number;
  totalFocusMinutes: number;
  focusSessionCount: number;
}

export const KpiGrid: React.FC<KpiGridProps> = ({
  overallStreak,
  thirtyDayConsistency,
  totalCompletions,
  totalFocusMinutes,
  focusSessionCount,
}) => {
  const { t } = useI18n();

  return (
    <section className="kpi-matrix" aria-label={t.frame.kpi.ariaLabel}>
      <div className="kpi-cell">
        <span className="micro-label">{t.frame.kpi.activeStreakTitle}</span>
        <span className="kpi-value">
          {String(overallStreak).padStart(2, '0')}
          {t.habits.dayShortSuffix}
        </span>
        <span className="kpi-sub">{t.frame.kpi.activeStreakSub}</span>
      </div>

      <div className="kpi-cell">
        <span className="micro-label">{t.frame.kpi.consistencyTitle}</span>
        <span className="kpi-value">%{thirtyDayConsistency}</span>
        <span className="kpi-sub">{t.frame.kpi.consistencySub}</span>
      </div>

      <div className="kpi-cell">
        <span className="micro-label">{t.frame.kpi.totalLocksTitle}</span>
        <span className="kpi-value">{totalCompletions}</span>
        <span className="kpi-sub">{t.frame.kpi.totalLocksSub}</span>
      </div>

      <div className="kpi-cell">
        <span className="micro-label">{t.frame.kpi.deepFocusTitle}</span>
        <span className="kpi-value">
          {totalFocusMinutes}
          {t.focus.minuteSuffix}
        </span>
        <span className="kpi-sub">
          {focusSessionCount} {t.frame.kpi.deepFocusSubSuffix}
        </span>
      </div>
    </section>
  );
};
