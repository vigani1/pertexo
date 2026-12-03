import {
  CanvasScene,
  readTokenColors,
  rgba,
  type Rgb,
} from '@/lib/canvas-scene';
import {
  loomLaneY,
  loomLayout,
  loomRunSpan,
  loomX,
  type LoomLayout,
  type LoomModel,
  type LoomRun,
} from './model';
import { bezierPoint, drawCoreThread } from './core-thread';
import { FORMAT_LOCALE } from '@/lib/format/locale';
import { TOKENS } from './palette';
import type { Palette } from './palette';
import { toneColor } from './palette';

const MONO_FONT = '500 10px "JetBrains Mono Variable", ui-monospace, monospace';

const LABEL_FONT = '600 14px "Inter Variable", system-ui, sans-serif';

export class LoomRenderer extends CanvasScene {
  readonly #palette: Palette;
  readonly #inkOpacity: Readonly<{
    thread: number;
    label: number;
  }>;
  #model: LoomModel;
  #nowMs: number;

  public constructor(
    canvas: HTMLCanvasElement,
    model: LoomModel,
    nowMs: number,
  ) {
    super(canvas);
    this.#palette = readTokenColors(TOKENS);
    const styles = getComputedStyle(document.documentElement);
    this.#inkOpacity = {
      thread:
        Number.parseFloat(styles.getPropertyValue('--loom-thread-opacity')) ||
        0.85,
      label:
        Number.parseFloat(styles.getPropertyValue('--loom-label-opacity')) ||
        0.85,
    };
    this.#model = model;
    this.#nowMs = nowMs;
  }

  /** Shares the same instant as the interactive run targets. */
  public setModel(model: LoomModel, nowMs: number): void {
    this.#model = model;
    this.#nowMs = nowMs;
  }

  public render(timeSeconds: number): void {
    const context = this.beginFrame();
    const { width, height } = this;
    if (width === 0 || height === 0) return;
    const nowMs = this.#nowMs;
    const layout = loomLayout(this.#model, width, height);
    this.#drawGrid(layout, nowMs);
    const tips: (readonly [number, number])[] = [];
    context.lineCap = 'round';
    this.#model.lanes.forEach((lane, index) => {
      const y = loomLaneY(layout, index);
      for (const run of lane.runs) {
        const span = loomRunSpan(layout, this.#model, nowMs, run);
        if (span.x1 < layout.left) continue;
        if (run.tone === 'live') {
          this.#drawLive(span.x0, span.x1, y);
          tips.push([span.x1, y]);
        } else {
          if (run.tone === 'waiting' && run.endMs === null) {
            drawCoreThread(
              context,
              layout,
              { x: span.x1 + 4, y },
              { color: this.#palette.waiting, alpha: 0.42, dash: [2, 4] },
            );
          }
          this.#drawRun({ run, x0: span.x0, x1: span.x1, y });
        }
      }
    });
    this.#drawTips(layout, tips, timeSeconds);
  }

  #drawGrid(layout: LoomLayout, nowMs: number): void {
    const context = this.context;
    const palette = this.#palette;
    context.font = MONO_FONT;
    context.textAlign = 'center';
    const { ticks, windowMs } = this.#model;
    const stepMs = (ticks[1]?.offsetMs ?? windowMs) - (ticks[0]?.offsetMs ?? 0);
    const spacing = ((layout.right - layout.left) * stepMs) / windowMs;
    // Label only as many ticks as fit; narrow looms keep every gridline.
    const labelEvery = Math.max(1, Math.ceil(76 / Math.max(spacing, 1)));
    for (const [index, tick] of ticks.entries()) {
      const x = loomX(
        layout,
        this.#model.windowMs,
        nowMs,
        nowMs - tick.offsetMs,
      );
      context.strokeStyle = rgba(palette.ink, 0.045);
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(x, layout.top - 6);
      context.lineTo(x, layout.bottom);
      context.stroke();
      if (index % labelEvery !== 0) continue;
      context.fillStyle = rgba(palette.muted, this.#inkOpacity.label);
      const half = context.measureText(tick.label).width / 2;
      context.fillText(
        tick.label,
        Math.min(Math.max(x, half + 2), layout.width - half - 2),
        layout.bottom + 18,
      );
    }
    this.#model.lanes.forEach((lane, index) => {
      const y = loomLaneY(layout, index);
      // The lane's exact window total sits at the end of its label column.
      const total =
        lane.total === undefined
          ? ''
          : lane.total.toLocaleString(FORMAT_LOCALE);
      context.font = MONO_FONT;
      const totalWidth =
        total === '' ? 0 : context.measureText(total).width + 8;
      context.textAlign = 'left';
      context.font = LABEL_FONT;
      context.fillStyle = rgba(palette.label, 0.9);
      // Narrow canvases have no label column: names sit above their lane.
      if (layout.labelRight > 0) {
        context.fillText(
          this.#fit(lane.label, layout.labelRight - 16 - totalWidth),
          16,
          y + 4,
        );
        this.#drawTotal(total, layout.labelRight - 4, y + 4);
      } else
        context.fillText(
          this.#fit(
            total === '' ? lane.label : `${lane.label} · ${total}`,
            layout.right - layout.left,
          ),
          layout.left,
          y - 7,
        );
      context.strokeStyle = rgba(palette.ink, 0.04);
      context.beginPath();
      context.moveTo(layout.left, y);
      context.lineTo(layout.right, y);
      context.stroke();
    });
    const now = context.createLinearGradient(0, layout.top, 0, layout.bottom);
    now.addColorStop(0, rgba(palette.live, 0));
    now.addColorStop(0.5, rgba(palette.live, 0.5));
    now.addColorStop(1, rgba(palette.live, 0));
    context.strokeStyle = now;
    context.beginPath();
    context.moveTo(layout.right, layout.top - 10);
    context.lineTo(layout.right, layout.bottom + 4);
    context.stroke();
  }

  #drawTotal(total: string, right: number, y: number): void {
    if (total === '') return;
    const context = this.context;
    context.font = MONO_FONT;
    context.textAlign = 'right';
    context.fillStyle = rgba(this.#palette.muted, this.#inkOpacity.label);
    context.fillText(total, right, y);
    context.textAlign = 'left';
    context.font = LABEL_FONT;
  }

  #fit(label: string, maxWidth: number): string {
    if (this.context.measureText(label).width <= maxWidth) return label;
    let fitted = label;
    while (
      fitted.length > 1 &&
      this.context.measureText(`${fitted}…`).width > maxWidth
    )
      fitted = fitted.slice(0, -1);
    return `${fitted}…`;
  }

  #drawLive(x0: number, x1: number, y: number): void {
    const context = this.context;
    const gradient = context.createLinearGradient(x0, 0, x1, 0);
    gradient.addColorStop(0, rgba(this.#palette.live, 0.18));
    gradient.addColorStop(1, rgba(this.#palette.tip, 1));
    context.strokeStyle = gradient;
    context.lineWidth = 2.4;
    context.shadowColor = rgba(this.#palette.live, 0.8);
    context.shadowBlur = 10;
    context.beginPath();
    context.moveTo(x0, y);
    context.lineTo(x1, y);
    context.stroke();
    context.shadowBlur = 0;
  }

  #drawRun({
    run,
    x0,
    x1,
    y,
  }: Readonly<{
    run: LoomRun;
    x0: number;
    x1: number;
    y: number;
  }>): void {
    const context = this.context;
    const color = toneColor(this.#palette, run.tone);
    context.strokeStyle = rgba(
      color,
      run.endMs === null ? this.#inkOpacity.thread : 1,
    );
    const lineEnd = x1 - 6;
    if (run.tone === 'waiting' && lineEnd - x0 > 4) {
      context.lineWidth = 2;
      context.setLineDash([2, 5]);
      context.beginPath();
      context.moveTo(x0, y);
      context.lineTo(lineEnd, y);
      context.stroke();
      context.setLineDash([]);
    }
    this.#drawEnd({ run, color, x: x1, y });
  }

  #drawEnd({
    run,
    color,
    x,
    y,
  }: Readonly<{
    run: LoomRun;
    color: Rgb;
    x: number;
    y: number;
  }>): void {
    const context = this.context;
    switch (run.tone) {
      case 'success':
        context.fillStyle = rgba(color, 1);
        context.beginPath();
        context.arc(x, y, 3.3, 0, Math.PI * 2);
        context.fill();
        return;
      case 'failure':
        context.strokeStyle = rgba(color, 1);
        context.lineWidth = 1.6;
        context.beginPath();
        context.moveTo(x - 3.5, y - 3.5);
        context.lineTo(x + 3.5, y + 3.5);
        context.moveTo(x + 3.5, y - 3.5);
        context.lineTo(x - 3.5, y + 3.5);
        context.stroke();
        return;
      case 'timeout':
        context.lineWidth = 1.8;
        context.beginPath();
        context.moveTo(x, y - 5);
        context.lineTo(x, y + 5);
        context.stroke();
        return;
      case 'waiting':
        context.lineWidth = 1.5;
        context.beginPath();
        context.arc(x, y, 4, 0, Math.PI * 2);
        context.stroke();
        return;
      case 'queued':
        context.fillStyle = rgba(color, 1);
        for (const offset of [-6, -3, 0]) {
          context.beginPath();
          context.arc(x + offset, y, 1, 0, Math.PI * 2);
          context.fill();
        }
        return;
      case 'off':
      case 'canceled':
        context.lineWidth = 1.5;
        context.beginPath();
        context.moveTo(x - 4, y);
        context.lineTo(x + 4, y);
        context.stroke();
        return;
      case 'attention':
        context.lineWidth = 1.5;
        context.beginPath();
        context.moveTo(x, y - 4);
        context.lineTo(x + 4, y);
        context.lineTo(x, y + 4);
        context.lineTo(x - 4, y);
        context.closePath();
        context.stroke();
        return;
      case 'live':
      case 'neutral':
      case 'skipped':
      default:
        return;
    }
  }

  #drawTips(
    layout: LoomLayout,
    tips: readonly (readonly [number, number])[],
    timeSeconds: number,
  ): void {
    const context = this.context;
    const palette = this.#palette;
    tips.forEach(([x, y], index) => {
      const curve = drawCoreThread(
        context,
        layout,
        { x, y },
        { color: palette.live, alpha: 0.75 },
      );
      const progress = (timeSeconds * 0.5 + index * 0.37) % 1;
      const [px, py] = bezierPoint(curve, progress);
      context.fillStyle = rgba(palette.tip, Math.sin(Math.PI * progress) * 0.9);
      context.beginPath();
      context.arc(px, py, 2, 0, Math.PI * 2);
      context.fill();
      const pulse = 1 + 0.25 * Math.sin(timeSeconds * 5 + index);
      const glow = context.createRadialGradient(x, y, 0, x, y, 11 * pulse);
      glow.addColorStop(0, rgba(palette.ink, 0.95));
      glow.addColorStop(0.25, rgba(palette.tip, 0.8));
      glow.addColorStop(0.6, rgba(palette.live, 0.25));
      glow.addColorStop(1, rgba(palette.live, 0));
      context.fillStyle = glow;
      context.beginPath();
      context.arc(x, y, 11 * pulse, 0, Math.PI * 2);
      context.fill();
    });
  }
}
