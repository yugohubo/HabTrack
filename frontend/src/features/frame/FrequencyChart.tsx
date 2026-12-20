import React from 'react';
import { FrequencyBarPoint } from '../../core/calculations';
import { useI18n } from '../../i18n';
import { Panel } from '../../ui/Panel';
import { useTheme } from '../../ui/ThemeProvider';

interface FrequencyChartProps {
  series: FrequencyBarPoint[];
}

export const FrequencyChart: React.FC<FrequencyChartProps> = ({ series }) => {
  const { t } = useI18n();
  const { isLight } = useTheme();

  const gridMajor = isLight ? '#DCD9D0' : '#16161B';
  const gridMinor = isLight ? '#E6E3DB' : '#131318';
  const axisLine = isLight ? '#9E9A8F' : '#34343E';

  return (
    <Panel
      ariaLabel={t.frame.frequency.ariaLabel}
      title={t.frame.frequency.title}
      rightSlot={<span className="micro-label">{t.frame.frequency.subtitle}</span>}
    >
      <div className="freq-chart-wrap">
        <svg viewBox="0 0 360 116" className="freq-svg" preserveAspectRatio="none">
          <line x1="0" y1="12" x2="360" y2="12" stroke={gridMajor} strokeWidth="1" />
          <line x1="0" y1="39" x2="360" y2="39" stroke={gridMinor} strokeWidth="1" />
          <line x1="0" y1="66" x2="360" y2="66" stroke={gridMajor} strokeWidth="1" />
          <line x1="0" y1="93" x2="360" y2="93" stroke={gridMinor} strokeWidth="1" />
          <line x1="0" y1="108" x2="360" y2="108" stroke={axisLine} strokeWidth="1" />

          {series.map((pt, idx) => {
            const step = 360 / series.length;
            const x = idx * step + step / 2;
            const maxBarH = 92;
            const barH = Math.max(2, Math.round(pt.ratio * maxBarH));
            const yTop = 108 - barH;
            const isHigh = pt.ratio >= 0.8;
            const strokeColor =
              pt.ratio === 0
                ? isLight
                  ? '#D8D5CB'
                  : '#1C1C22'
                : isHigh
                ? isLight
                  ? '#0A0A0E'
                  : '#FFFFFF'
                : isLight
                ? '#726F67'
                : '#7E7E8A';

            const capColor = isHigh
              ? isLight
                ? '#0A0A0E'
                : '#FFFFFF'
              : isLight
              ? '#4A4842'
              : '#A8A8B3';

            return (
              <g key={pt.date}>
                <line
                  x1={x}
                  y1={108}
                  x2={x}
                  y2={yTop}
                  stroke={strokeColor}
                  strokeWidth={isHigh ? '2.5' : '1.75'}
                />
                {pt.ratio > 0 && (
                  <rect
                    x={x - 1.75}
                    y={yTop - 1.75}
                    width="3.5"
                    height="3.5"
                    fill={capColor}
                  />
                )}
              </g>
            );
          })}
        </svg>

        <div className="freq-axis-labels">
          <span>{series[0]?.shortLabel}</span>
          <span>{series[Math.floor(series.length / 2)]?.shortLabel}</span>
          <span>
            {t.frame.frequency.todayAxisPrefix} (
            {series[series.length - 1]?.shortLabel})
          </span>
        </div>
      </div>
    </Panel>
  );
};
