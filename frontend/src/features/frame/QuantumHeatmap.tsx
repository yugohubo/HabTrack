import React, { useEffect, useMemo, useRef } from 'react';
import {
  computeQuantumOrbitalEnergy,
  HeatmapCell,
} from '../../core/calculations';
import { VIOLET_THEME_COLLECTION } from '../../core/config';
import { VioletThemeId } from '../../core/types';
import { useI18n } from '../../i18n';
import { useTheme } from '../../ui/ThemeProvider';

interface QuantumHeatmapProps {
  cells: HeatmapCell[]; // 28 hücre (7 sütun x 4 satır)
  themeId: VioletThemeId;
  selectedDate: string | null;
  onSelectCell: (cell: HeatmapCell) => void;
}

const COLS = 7;
const ROWS = 4;
const LUT_SIZE = 1024;

/**
 * Açık Tema (Swiss Paper): Sıcak pamuklu kağıt zemininden (#F6F5F0)
 * doygun mor mürekkep halkasına ve kor çekirdeğe yoğunlaşan pigment durakları.
 */
const LIGHT_PAPER_STOPS: Record<
  VioletThemeId,
  Array<[number, number, number, number]>
> = {
  obsidian: [
    [0.0, 246, 245, 240],
    [0.14, 228, 220, 246],
    [0.36, 166, 128, 242],
    [0.62, 108, 34, 214],
    [0.84, 214, 32, 92],
    [1.0, 246, 108, 24],
  ],
  indigo: [
    [0.0, 246, 245, 240],
    [0.14, 222, 226, 248],
    [0.36, 138, 142, 246],
    [0.62, 72, 46, 222],
    [0.84, 196, 28, 106],
    [1.0, 244, 96, 28],
  ],
  ember: [
    [0.0, 246, 245, 240],
    [0.14, 238, 218, 232],
    [0.36, 198, 118, 174],
    [0.62, 158, 24, 108],
    [0.84, 224, 48, 56],
    [1.0, 248, 138, 24],
  ],
  ultraviolet: [
    [0.0, 246, 245, 240],
    [0.14, 232, 216, 252],
    [0.36, 178, 104, 252],
    [0.62, 132, 12, 238],
    [0.84, 228, 18, 124],
    [1.0, 252, 84, 38],
  ],
  smoked: [
    [0.0, 246, 245, 240],
    [0.14, 228, 225, 236],
    [0.36, 176, 166, 204],
    [0.62, 108, 88, 158],
    [0.84, 178, 66, 98],
    [1.0, 228, 118, 52],
  ],
};

function buildColorLUT(stops: Array<[number, number, number, number]>): Uint8Array {
  const lut = new Uint8Array(LUT_SIZE * 3);
  for (let i = 0; i < LUT_SIZE; i++) {
    const t = i / (LUT_SIZE - 1);
    let sIdx = 0;
    while (sIdx < stops.length - 2 && t > stops[sIdx + 1][0]) {
      sIdx++;
    }
    const [t0, r0, g0, b0] = stops[sIdx];
    const [t1, r1, g1, b1] = stops[sIdx + 1];
    const localT = t1 > t0 ? Math.max(0, Math.min(1, (t - t0) / (t1 - t0))) : 0;
    const smooth = localT * localT * (3 - 2 * localT);
    lut[i * 3] = Math.round(r0 + (r1 - r0) * smooth);
    lut[i * 3 + 1] = Math.round(g0 + (g1 - g0) * smooth);
    lut[i * 3 + 2] = Math.round(b0 + (b1 - b0) * smooth);
  }
  return lut;
}

function hash2D(ix: number, iy: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smoothSilkWave(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  const uy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);

  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export const QuantumHeatmap: React.FC<QuantumHeatmapProps> = ({
  cells,
  themeId,
  selectedDate,
  onSelectCell,
}) => {
  const { t } = useI18n();
  const { isLight } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeTheme = useMemo(
    () =>
      VIOLET_THEME_COLLECTION.find((theme) => theme.id === themeId) ??
      VIOLET_THEME_COLLECTION[0],
    [themeId]
  );

  const colorLut = useMemo(() => {
    const stops = isLight ? LIGHT_PAPER_STOPS[activeTheme.id] : activeTheme.stops;
    return buildColorLUT(stops);
  }, [activeTheme, isLight]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || cells.length === 0) return;

    const width = 700;
    const height = 400;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const imgData = ctx.createImageData(width, height);
    const data = imgData.data;

    const ratios = new Float32Array(COLS * ROWS);
    for (let i = 0; i < Math.min(cells.length, COLS * ROWS); i++) {
      ratios[i] = cells[i].ratio;
    }

    for (let py = 0; py < height; py++) {
      const gy = (py / height) * ROWS;
      const row = Math.min(ROWS - 1, Math.floor(gy));
      const localY = gy - row;

      for (let px = 0; px < width; px++) {
        const gx = (px / width) * COLS;
        const col = Math.min(COLS - 1, Math.floor(gx));
        const localX = gx - col;

        const selfRatio = ratios[row * COLS + col];
        const silk =
          selfRatio > 0 ? smoothSilkWave(gx * 1.35 + 3.1, gy * 1.35 + 5.7) : 0;
        const energy = computeQuantumOrbitalEnergy(
          localX,
          localY,
          selfRatio,
          silk
        );

        const dither = energy > 0.002 ? (hash2D(px, py) - 0.5) * 0.009 : 0;
        const clamped = Math.max(0, Math.min(1, energy + dither));
        const lutIdx = Math.min(LUT_SIZE - 1, Math.floor(clamped * (LUT_SIZE - 1))) * 3;

        const outIdx = (py * width + px) * 4;
        data[outIdx] = colorLut[lutIdx];
        data[outIdx + 1] = colorLut[lutIdx + 1];
        data[outIdx + 2] = colorLut[lutIdx + 2];
        data[outIdx + 3] = 255;
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }, [cells, colorLut]);

  const todayWeekdayIndex = useMemo(() => {
    const todayCell = cells.find((c) => c.isToday);
    return todayCell ? todayCell.dayOfWeek : -1;
  }, [cells]);

  return (
    <div className="quantum-calendar-wrap">
      <div className="quantum-weekday-row" aria-hidden="true">
        {t.calendar.weekdaysMonFirst.map((dayName, idx) => (
          <span
            key={dayName}
            className={`quantum-weekday-label ${
              idx === todayWeekdayIndex ? 'is-today-col' : ''
            }`}
          >
            {dayName}
          </span>
        ))}
      </div>

      <div className="plasma-stage">
        <canvas ref={canvasRef} className="plasma-canvas" aria-hidden="true" />

        <div
          className="plasma-grid-overlay"
          role="grid"
          aria-label={t.frame.heatmap.ariaLabel}
        >
          {cells.map((cell, idx) => {
            const isSelected = selectedDate === cell.date;
            const showMonthTag = idx === 0 || cell.dayNumber === '01';
            const monthShort = t.calendar.monthsShort[cell.monthIndex];

            return (
              <button
                key={cell.date}
                type="button"
                className={`plasma-cell-btn ${cell.isToday ? 'is-today' : ''} ${
                  isSelected ? 'is-selected' : ''
                } ${cell.isFuture ? 'is-future' : ''}`}
                onClick={() => onSelectCell(cell)}
                title={`${cell.date}: ${cell.completedCount}/${cell.totalHabits}`}
                aria-label={`${cell.date}: ${cell.completedCount}/${cell.totalHabits}`}
              >
                <span className={`plasma-cell-day ${cell.ratio > 0.2 ? 'lit' : ''}`}>
                  {showMonthTag ? `${cell.dayNumber} ${monthShort}` : cell.dayNumber}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
