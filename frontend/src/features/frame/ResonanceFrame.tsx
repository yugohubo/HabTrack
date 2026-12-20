import React, { useEffect, useMemo, useRef } from 'react';
import {
  CategoryStat,
  computeResonanceMetrics,
} from '../../core/calculations';
import { useI18n } from '../../i18n';
import { Panel } from '../../ui/Panel';
import { useTheme } from '../../ui/ThemeProvider';

interface ResonanceFrameProps {
  stats: CategoryStat[];
}

interface AxisPole {
  key: 'zihin' | 'derin' | 'yaratim' | 'beden' | 'uretim';
  category: 'ZİHİN' | 'DERİN ÇALIŞMA' | 'YARATIM' | 'BEDEN' | 'ÜRETİM';
  labelKey: 'mind' | 'deepWork' | 'creative' | 'body' | 'creation';
  angle: number;
  dx: number;
  dy: number;
  darkRgb: [number, number, number];
  lightRgb: [number, number, number];
  darkHex: string;
  lightHex: string;
}

function makePentagonPole(
  index: number,
  spec: Omit<AxisPole, 'angle' | 'dx' | 'dy'>
): AxisPole {
  const angle = -Math.PI / 2 + (index * Math.PI * 2) / 5;
  return {
    ...spec,
    angle,
    dx: Math.cos(angle),
    dy: Math.sin(angle),
  };
}

const POLES: readonly AxisPole[] = [
  makePentagonPole(0, {
    key: 'zihin',
    category: 'ZİHİN',
    labelKey: 'mind',
    darkRgb: [0, 212, 255],
    lightRgb: [3, 105, 161],
    darkHex: '#00D4FF',
    lightHex: '#0369A1',
  }),
  makePentagonPole(1, {
    key: 'derin',
    category: 'DERİN ÇALIŞMA',
    labelKey: 'deepWork',
    darkRgb: [162, 24, 255],
    lightRgb: [91, 33, 182],
    darkHex: '#A218FF',
    lightHex: '#5B21B6',
  }),
  makePentagonPole(2, {
    key: 'yaratim',
    category: 'YARATIM',
    labelKey: 'creative',
    darkRgb: [16, 232, 152],
    lightRgb: [4, 120, 87],
    darkHex: '#10E898',
    lightHex: '#047857',
  }),
  makePentagonPole(3, {
    key: 'beden',
    category: 'BEDEN',
    labelKey: 'body',
    darkRgb: [255, 34, 88],
    lightRgb: [190, 18, 60],
    darkHex: '#FF2258',
    lightHex: '#BE123C',
  }),
  makePentagonPole(4, {
    key: 'uretim',
    category: 'ÜRETİM',
    labelKey: 'creation',
    darkRgb: [255, 180, 16],
    lightRgb: [180, 83, 9],
    darkHex: '#FFB410',
    lightHex: '#B45309',
  }),
];

export const ResonanceFrame: React.FC<ResonanceFrameProps> = ({ stats }) => {
  const { t } = useI18n();
  const { isLight } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const metrics = useMemo(() => computeResonanceMetrics(stats), [stats]);

  const stateLabel = useMemo(() => {
    switch (metrics.state) {
      case 'dormant':
        return t.frame.resonance.stateDormant;
      case 'chaotic':
        return t.frame.resonance.stateChaotic;
      case 'harmonic':
        return t.frame.resonance.stateHarmonic;
      default:
        return t.frame.resonance.stateAwakening;
    }
  }, [metrics.state, t.frame.resonance]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const size = 240;
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = size / 2;
    const cy = size / 2;
    const maxR = 84;
    const weights = metrics.poleWeights;

    const particles = Array.from({ length: 60 }, (_, idx) => {
      const pole = POLES[idx % POLES.length];
      return {
        pole,
        radialT: (idx * 0.19) % 1,
        speed: 0.008 + (idx % 7) * 0.0022,
        jitterSeed: idx * 13.7,
      };
    });

    let rafId = 0;
    let time = 0;

    const renderFrame = () => {
      time += 0.018;

      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = isLight
        ? 'rgba(239, 236, 228, 0.34)'
        : 'rgba(6, 6, 10, 0.24)';
      ctx.fillRect(0, 0, size, size);

      ctx.lineWidth = isLight ? 1.15 : 1;
      [0.35, 0.7, 1.0].forEach((s) => {
        const r = maxR * s;
        ctx.strokeStyle = isLight
          ? s === 1
            ? 'rgba(10, 10, 14, 0.38)'
            : 'rgba(10, 10, 14, 0.2)'
          : s === 1
          ? 'rgba(255, 255, 255, 0.11)'
          : 'rgba(255, 255, 255, 0.045)';
        ctx.beginPath();
        POLES.forEach((pole, idx) => {
          const px = cx + pole.dx * r;
          const py = cy + pole.dy * r;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.stroke();
      });

      ctx.strokeStyle = isLight
        ? 'rgba(10, 10, 14, 0.24)'
        : 'rgba(255, 255, 255, 0.07)';
      ctx.beginPath();
      for (const pole of POLES) {
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + pole.dx * (maxR + 10), cy + pole.dy * (maxR + 10));
      }
      ctx.stroke();

      ctx.globalCompositeOperation = isLight ? 'multiply' : 'lighter';

      const vertices: Array<{ x: number; y: number; pole: AxisPole; w: number }> = [];
      for (const pole of POLES) {
        const w = weights[pole.key];
        const chaosWobble =
          Math.sin(time * (2.4 + metrics.chaos * 4.5) + pole.angle * 3) *
          metrics.chaos *
          9;
        const r = w * maxR + chaosWobble;
        const vx = cx + pole.dx * r;
        const vy = cy + pole.dy * r;
        vertices.push({ x: vx, y: vy, pole, w });

        const glowR = 20 + w * 42;
        const grad = ctx.createRadialGradient(vx, vy, 1, vx, vy, glowR);
        const [cr, cg, cb] = isLight ? pole.lightRgb : pole.darkRgb;
        const alpha = isLight ? 0.24 + w * 0.44 : 0.12 + w * 0.42;
        grad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${alpha})`);
        grad.addColorStop(
          0.5,
          `rgba(${cr}, ${cg}, ${cb}, ${alpha * (isLight ? 0.48 : 0.35)})`
        );
        grad.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(vx, vy, glowR, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const p of particles) {
        const poleW = weights[p.pole.key];
        p.radialT = (p.radialT + p.speed * (0.6 + poleW * 1.4)) % 1;
        const tCurve = p.radialT;

        const nextPole = POLES[(POLES.indexOf(p.pole) + 1) % POLES.length];
        const nextW = weights[nextPole.key];

        const targetX =
          cx +
          p.pole.dx * (poleW * maxR * Math.sin(tCurve * Math.PI)) +
          nextPole.dx * (nextW * maxR * tCurve * (1 - metrics.chaos * 0.45));
        const targetY =
          cy +
          p.pole.dy * (poleW * maxR * Math.sin(tCurve * Math.PI)) +
          nextPole.dy * (nextW * maxR * tCurve * (1 - metrics.chaos * 0.45));

        const turbulenceAmp = 4 + metrics.chaos * 22;
        const turbX =
          Math.sin(time * 3.8 + p.jitterSeed + tCurve * 8) * turbulenceAmp;
        const turbY =
          Math.cos(time * 4.3 + p.jitterSeed * 1.3 + tCurve * 8) * turbulenceAmp;

        const px = targetX + turbX * Math.sin(tCurve * Math.PI);
        const py = targetY + turbY * Math.sin(tCurve * Math.PI);

        const [r, g, b] = isLight ? p.pole.lightRgb : p.pole.darkRgb;
        const pAlpha = isLight
          ? Math.sin(tCurve * Math.PI) * (0.56 + poleW * 0.44)
          : Math.sin(tCurve * Math.PI) * (0.28 + poleW * 0.65);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${pAlpha})`;
        ctx.beginPath();
        ctx.arc(
          px,
          py,
          (isLight ? 1.65 : 1.3) + poleW * 1.65,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      ctx.globalCompositeOperation = 'source-over';

      ctx.beginPath();
      vertices.forEach((v, i) => {
        if (i === 0) ctx.moveTo(v.x, v.y);
        else ctx.lineTo(v.x, v.y);
      });
      ctx.closePath();
      if (isLight) {
        ctx.fillStyle =
          metrics.state === 'harmonic'
            ? 'rgba(10, 10, 14, 0.08)'
            : 'rgba(91, 33, 182, 0.11)';
        ctx.fill();
      }
      ctx.strokeStyle = isLight
        ? metrics.state === 'harmonic'
          ? 'rgba(5, 5, 7, 0.92)'
          : 'rgba(59, 7, 100, 0.86)'
        : metrics.state === 'harmonic'
        ? 'rgba(255, 255, 255, 0.85)'
        : 'rgba(210, 190, 255, 0.55)';
      ctx.lineWidth = isLight ? 1.75 : 1.35;
      ctx.stroke();

      const coreGlowR = 12 + (metrics.harmonyScore / 100) * 24;
      const coreGrad = ctx.createRadialGradient(cx, cy, 0.5, cx, cy, coreGlowR);
      if (isLight) {
        coreGrad.addColorStop(
          0,
          `rgba(5, 5, 7, ${0.42 + (metrics.harmonyScore / 100) * 0.45})`
        );
        coreGrad.addColorStop(0.5, 'rgba(91, 33, 182, 0.26)');
        coreGrad.addColorStop(1, 'rgba(91, 33, 182, 0)');
      } else {
        coreGrad.addColorStop(
          0,
          `rgba(255, 255, 255, ${0.35 + (metrics.harmonyScore / 100) * 0.6})`
        );
        coreGrad.addColorStop(0.5, 'rgba(162, 24, 255, 0.22)');
        coreGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      }
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, coreGlowR, 0, Math.PI * 2);
      ctx.fill();

      for (const v of vertices) {
        ctx.fillStyle = isLight ? '#050507' : '#FFFFFF';
        const box = isLight ? 5 : 4;
        ctx.fillRect(v.x - box / 2, v.y - box / 2, box, box);
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    ctx.fillStyle = isLight ? '#EFECE4' : '#06060A';
    ctx.fillRect(0, 0, size, size);
    rafId = window.requestAnimationFrame(renderFrame);

    return () => window.cancelAnimationFrame(rafId);
  }, [metrics, isLight]);

  const poleColorByCategory: Record<string, string> = isLight
    ? {
        ZİHİN: '#0369A1',
        'DERİN ÇALIŞMA': '#5B21B6',
        YARATIM: '#047857',
        BEDEN: '#BE123C',
        ÜRETİM: '#B45309',
      }
    : {
        ZİHİN: '#00D4FF',
        'DERİN ÇALIŞMA': '#A218FF',
        YARATIM: '#10E898',
        BEDEN: '#FF2258',
        ÜRETİM: '#FFB410',
      };

  return (
    <Panel
      ariaLabel={t.frame.resonance.ariaLabel}
      title={t.frame.resonance.title}
      rightSlot={
        <span className="micro-label">
          {stateLabel} // {t.frame.resonance.harmonyPrefix} %{metrics.harmonyScore}
        </span>
      }
    >
      <div className="resonance-layout">
        <div className="resonance-canvas-stage" aria-hidden="true">
          <canvas ref={canvasRef} className="resonance-canvas" />
          {POLES.map((pole) => (
            <span
              key={pole.key}
              className="res-pole-label"
              style={{
                color: poleColorByCategory[pole.category],
                left: `${50 + pole.dx * 42}%`,
                top: `${50 + pole.dy * 45}%`,
                transform: 'translate(-50%, -50%)',
              }}
            >
              {t.frame.resonance.axisShortLabels[pole.labelKey]}
            </span>
          ))}
        </div>

        <div className="cat-matrix-list" style={{ flex: 1 }}>
          {stats.map((stat) => {
            const pct = Math.round(stat.thirtyDayRatio * 100);
            const accent = poleColorByCategory[stat.category];
            return (
              <div key={stat.category} className="cat-matrix-row">
                <div className="cat-row-top">
                  <span
                    style={{
                      color: 'var(--text-primary)',
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '7px',
                    }}
                  >
                    <span
                      style={{
                        width: '6px',
                        height: '6px',
                        background: accent,
                        display: 'inline-block',
                      }}
                    />
                    {t.categories[stat.category]}
                  </span>
                  <span style={{ color: 'var(--text-muted)' }}>
                    {t.frame.resonance.todayPrefix} {stat.todayCompleted}/
                    {stat.habitCount} • {t.frame.resonance.thirtyDayPrefix} %{pct}
                  </span>
                </div>
                <div className="rail-track">
                  <div
                    className="rail-fill"
                    style={{ width: `${pct}%`, background: accent }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Panel>
  );
};
