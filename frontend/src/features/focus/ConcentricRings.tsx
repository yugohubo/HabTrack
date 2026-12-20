import React from 'react';
import { useI18n } from '../../i18n';
import { useTheme } from '../../ui/ThemeProvider';

interface ConcentricRingsProps {
  progress: number; // 0..1
  isRunning: boolean;
  isPausedMidSession: boolean;
  formattedTime: string;
  ignitionKey: number;
  onToggleRun: () => void;
}

export const ConcentricRings: React.FC<ConcentricRingsProps> = ({
  progress,
  isRunning,
  isPausedMidSession,
  formattedTime,
  ignitionKey,
  onToggleRun,
}) => {
  const { t } = useI18n();
  const { isLight } = useTheme();
  const outerRadius = 96;
  const circumference = 2 * Math.PI * outerRadius;
  const dashOffset = circumference * (1 - progress);

  const actionWord = isRunning
    ? t.focus.pauseButton
    : isPausedMidSession
    ? t.focus.resumeButton
    : t.focus.startButton;

  const ink = isLight ? '#0A0A0E' : '#FFFFFF';
  const crossStroke = isLight
    ? 'rgba(10, 10, 14, 0.09)'
    : 'rgba(255, 255, 255, 0.12)';
  const majorTick = isLight
    ? 'rgba(10, 10, 14, 0.52)'
    : 'rgba(255, 255, 255, 0.62)';
  const minorTick = isLight
    ? 'rgba(10, 10, 14, 0.2)'
    : 'rgba(255, 255, 255, 0.24)';

  return (
    <button
      type="button"
      className={`portal-ring-btn ${isRunning ? 'is-running' : 'is-idle'}`}
      onClick={onToggleRun}
      aria-pressed={isRunning}
      aria-label={`${actionWord} - ${formattedTime}`}
    >
      <svg viewBox="0 0 240 240" className="portal-ring-svg" aria-hidden="true">
        <defs>
          <radialGradient id="noirPortalGlow" cx="50%" cy="50%" r="50%">
            <stop
              offset="0%"
              stopColor={isLight ? '#7C3AED' : '#FFFFFF'}
              stopOpacity={
                isLight
                  ? isRunning
                    ? '0.12'
                    : '0.06'
                  : isRunning
                  ? '0.16'
                  : '0.09'
              }
            />
            <stop
              offset="58%"
              stopColor={isLight ? '#C4B5FD' : '#B892FF'}
              stopOpacity={isRunning ? '0.08' : '0.035'}
            />
            <stop
              offset="100%"
              stopColor={isLight ? '#F4F3EF' : '#050507'}
              stopOpacity="0"
            />
          </radialGradient>
        </defs>

        <circle cx="120" cy="120" r="114" fill="url(#noirPortalGlow)" />

        <line x1="4" y1="120" x2="236" y2="120" stroke={crossStroke} strokeWidth="1" />
        <line x1="120" y1="4" x2="120" y2="236" stroke={crossStroke} strokeWidth="1" />

        {Array.from({ length: 60 }, (_, i) => {
          const deg = i * 6;
          const rad = (deg * Math.PI) / 180;
          const isCardinal = i % 15 === 0;
          const isMajor = i % 5 === 0;
          const r1 = isCardinal ? 103 : isMajor ? 105 : 108;
          const r2 = 113;
          const x1 = 120 + r1 * Math.cos(rad);
          const y1 = 120 + r1 * Math.sin(rad);
          const x2 = 120 + r2 * Math.cos(rad);
          const y2 = 120 + r2 * Math.sin(rad);
          return (
            <line
              key={deg}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={isCardinal ? ink : isMajor ? majorTick : minorTick}
              strokeWidth={isCardinal ? '1.4' : '1'}
            />
          );
        })}

        <circle
          cx="120"
          cy="120"
          r="96"
          fill="none"
          stroke={isLight ? 'rgba(10, 10, 14, 0.24)' : 'rgba(255, 255, 255, 0.34)'}
          strokeWidth="1.2"
        />
        <circle
          cx="120"
          cy="120"
          r="78"
          fill="none"
          stroke={isLight ? 'rgba(10, 10, 14, 0.14)' : 'rgba(255, 255, 255, 0.18)'}
          strokeWidth="1"
        />
        <circle
          cx="120"
          cy="120"
          r="61"
          fill="none"
          stroke={isLight ? 'rgba(10, 10, 14, 0.18)' : 'rgba(255, 255, 255, 0.22)'}
          strokeWidth="1"
        />
        <circle
          cx="120"
          cy="120"
          r="45"
          fill="none"
          stroke={isLight ? 'rgba(10, 10, 14, 0.14)' : 'rgba(255, 255, 255, 0.18)'}
          strokeWidth="1"
        />

        {ignitionKey > 0 && (
          <g key={ignitionKey}>
            <circle
              cx="120"
              cy="120"
              r="42"
              fill="none"
              stroke={ink}
              strokeWidth="1.8"
              className="ignition-wave-primary"
            />
            <circle
              cx="120"
              cy="120"
              r="30"
              fill="none"
              stroke={isLight ? '#7C3AED' : '#C4B5FD'}
              strokeWidth="1.2"
              className="ignition-wave-secondary"
            />
          </g>
        )}

        <g className="orbital-track orbital-cw-slow">
          <circle
            cx="120"
            cy="120"
            r="78"
            fill="none"
            stroke={
              isRunning
                ? ink
                : isLight
                ? 'rgba(10, 10, 14, 0.68)'
                : 'rgba(255, 255, 255, 0.72)'
            }
            strokeWidth="1.5"
            strokeDasharray="118 372"
          />
          <circle cx="198" cy="120" r={isRunning ? '3' : '2.3'} fill={ink} />
        </g>

        <g className="orbital-track orbital-ccw-mid">
          <circle
            cx="120"
            cy="120"
            r="61"
            fill="none"
            stroke={
              isRunning
                ? ink
                : isLight
                ? 'rgba(10, 10, 14, 0.78)'
                : 'rgba(255, 255, 255, 0.82)'
            }
            strokeWidth="1.35"
            strokeDasharray="82 302"
          />
          <rect x="178.8" y="117.8" width="4.4" height="4.4" fill={ink} />
        </g>

        <g className="orbital-track orbital-cw-fast">
          <circle
            cx="120"
            cy="120"
            r="45"
            fill="none"
            stroke={
              isRunning
                ? isLight
                  ? 'rgba(10, 10, 14, 0.85)'
                  : 'rgba(255, 255, 255, 0.88)'
                : isLight
                ? 'rgba(10, 10, 14, 0.45)'
                : 'rgba(255, 255, 255, 0.52)'
            }
            strokeWidth="1.15"
            strokeDasharray="40 101 22 120"
          />
        </g>

        <circle
          cx="120"
          cy="120"
          r={outerRadius}
          fill="none"
          stroke={ink}
          strokeWidth="2.8"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform="rotate(-90 120 120)"
          style={{ transition: 'stroke-dashoffset 250ms linear' }}
        />
      </svg>

      <span className="portal-center-core">
        {isRunning ? (
          <>
            <span className="portal-live-digits">{formattedTime}</span>
            <span className="portal-sub-cue">{t.focus.pauseButton}</span>
          </>
        ) : (
          <>
            <span className="portal-idle-time">{formattedTime}</span>
            <span className="portal-start-word">{actionWord}</span>
            <span className="portal-sub-cue">{t.focus.ringTapHintIdle}</span>
          </>
        )}
      </span>
    </button>
  );
};
