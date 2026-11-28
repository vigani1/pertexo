import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { CDPSession, Locator, Page } from '@playwright/test';
import { expect, test } from '../support/fixtures';
import { mockIdentity } from '../workspace/auth/fixture';
import { installWorkspaceRoutes } from '../workspace/weft/fixture';
import { workspaceId } from '../workflow-editor/support';

const output = process.env.PERTEXO_ORB_MEASURE;
const sampleMillis = 10_000;
const viewports = [
  { width: 1440, height: 900, cpu: 1, dpr: 1 },
  { width: 390, height: 844, cpu: 4, dpr: 2 },
] as const;
const screens = ['home', 'sign-in', 'sign-in-300'] as const;

test.use({
  channel: 'chromium',
  launchOptions: {
    args:
      process.platform === 'darwin'
        ? ['--enable-gpu', '--use-angle=metal']
        : [],
  },
});

test.describe('Core production benchmark', () => {
  test.skip(!output, 'Set PERTEXO_ORB_MEASURE to collect benchmark results.');
  test.skip(
    ({ browserName }) => browserName !== 'chromium',
    'Uses CDP tracing.',
  );

  for (const { width, height, cpu, dpr } of viewports) {
    test.describe(`${String(width)} px`, () => {
      test.use({
        viewport: { width, height },
        deviceScaleFactor: dpr,
        hasTouch: width < 900,
        reducedMotion: 'no-preference',
        colorScheme: 'dark',
      });

      for (const screen of screens) {
        test(`measures ${screen}`, async ({ page }) => {
          if (!output) return;
          await installDrawTiming(page);
          await mockIdentity(page, { authenticated: false });
          if (screen === 'home') await installWorkspaceRoutes(page);
          await page.goto(screen === 'home' ? `/w/${workspaceId}` : '/login');
          const homeLoom = screen === 'home' && width >= 900;
          const homeCore = homeLoom
            ? page.locator('[data-slot=run-loom] ~ div [data-slot=core-orb]')
            : page
                .getByRole('link', { name: 'Home', exact: true })
                .locator('[data-slot=core-orb]');
          const orb =
            screen === 'home' ? homeCore : page.locator('[data-slot=core-orb]');
          await expect(orb).toBeVisible();
          await expect(orb).toHaveAttribute(
            'data-state',
            homeLoom ? 'live' : 'idle',
          );
          await orb.scrollIntoViewIfNeeded();
          if (screen === 'sign-in-300') {
            // Keep a fixed workload as well as measuring the responsive layout.
            await orb.evaluate((canvas) => {
              const stage = canvas.closest<HTMLDivElement>(
                'div[aria-hidden=true]',
              );
              stage?.style.setProperty('width', '300px');
              stage?.style.setProperty('height', '300px');
            });
            await orb.scrollIntoViewIfNeeded();
          }
          await page.evaluate(() => document.fonts.ready);

          const browserClient = await page
            .context()
            .browser()
            ?.newBrowserCDPSession();
          const system = await browserClient?.send('SystemInfo.getInfo');
          await browserClient?.detach();
          const gpu = system?.gpu.auxAttributes?.glRenderer ?? 'unknown';
          const client = await page.context().newCDPSession(page);
          await client.send('Emulation.setCPUThrottlingRate', { rate: cpu });
          const trace = new Promise<string | undefined>((resolve) => {
            client.once('Tracing.tracingComplete', ({ stream }) => {
              resolve(stream);
            });
          });
          await client.send('Tracing.start', {
            categories: 'devtools.timeline,blink.user_timing',
            transferMode: 'ReturnAsStream',
          });
          const measured = await sampleOrb(orb);
          await client.send('Tracing.end');
          const stream = await trace;
          if (!stream) throw new Error('Chromium did not return a trace.');
          const scripting = await readScripting(client, stream);
          await client.detach();

          expect(measured.frameCount).toBeGreaterThan(0);
          const result = {
            screen,
            width,
            height,
            cpu,
            dpr,
            gpu,
            ...measured,
            ...scripting,
          };
          await mkdir(output, { recursive: true });
          await writeFile(
            join(output, `${screen}-${String(width)}.json`),
            JSON.stringify(result, null, 2),
          );
        });
      }
    });
  }
});

declare global {
  interface Window {
    orbTiming: {
      canvas?: Element;
      frames: number[];
      renderer?: 'Canvas 2D' | 'WebGL2';
    };
  }
}

async function installDrawTiming(page: Page) {
  await page.addInitScript(() => {
    const timing: Window['orbTiming'] = { frames: [] };
    window.orbTiming = timing;
    let drawn = false;
    const reset = () => {
      drawn = false;
    };
    const clear2D = Object.getOwnPropertyDescriptor(
      CanvasRenderingContext2D.prototype,
      'clearRect',
    )?.value as typeof CanvasRenderingContext2D.prototype.clearRect;
    CanvasRenderingContext2D.prototype.clearRect = function (x, y, w, h) {
      if (this.canvas === timing.canvas) {
        drawn = true;
        timing.renderer = 'Canvas 2D';
      }
      clear2D.call(this, x, y, w, h);
    };
    const clearGL = Object.getOwnPropertyDescriptor(
      WebGL2RenderingContext.prototype,
      'clear',
    )?.value as typeof WebGL2RenderingContext.prototype.clear;
    WebGL2RenderingContext.prototype.clear = function (mask) {
      if (this.canvas === timing.canvas) {
        drawn = true;
        timing.renderer = 'WebGL2';
      }
      clearGL.call(this, mask);
    };
    const request = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) =>
      request((now) => {
        reset();
        const start = performance.now();
        callback(now);
        if (drawn) timing.frames.push(performance.now() - start);
      });
  });
}

async function sampleOrb(orb: Locator) {
  return orb.evaluate(async (canvas, duration) => {
    const longTasks: number[] = [];
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) longTasks.push(entry.duration);
    });
    observer.observe({ type: 'longtask' });
    window.orbTiming.canvas = canvas;
    const start = performance.mark('orb-sample-start').startTime;
    let displayFrames = 0;
    const elapsed = await new Promise<number>((resolve) => {
      const tick = () => {
        displayFrames++;
        const elapsed = performance.now() - start;
        if (elapsed >= duration) resolve(elapsed);
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    performance.mark('orb-sample-end');
    observer.disconnect();
    const { frames, renderer } = window.orbTiming;
    const frameCount = frames.length;
    const sorted = [...frames].sort((a, b) => a - b);
    return {
      renderer,
      orbSize: canvas.getBoundingClientRect().width,
      elapsedMillis: elapsed,
      frameCount,
      orbFps: (frameCount * 1000) / elapsed,
      displayFps: (displayFrames * 1000) / elapsed,
      orbMainThreadMsPerFrame: frames.reduce((a, b) => a + b, 0) / frameCount,
      orbP95Ms: sorted[Math.floor(sorted.length * 0.95)],
      longTasks: longTasks.length,
      longTaskMillis: longTasks.reduce((a, b) => a + b, 0),
    };
  }, sampleMillis);
}

interface TraceEvent {
  name: string;
  tid: number;
  pid: number;
  ts: number;
  dur?: number;
}

async function readScripting(client: CDPSession, handle: string) {
  let json = '';
  for (;;) {
    const { data, eof } = await client.send('IO.read', { handle });
    json += data;
    if (eof) break;
  }
  await client.send('IO.close', { handle });

  const { traceEvents } = JSON.parse(json) as { traceEvents: TraceEvent[] };
  const start = traceEvents.find(({ name }) => name === 'orb-sample-start');
  const end = traceEvents.find(({ name }) => name === 'orb-sample-end');
  if (!start || !end) throw new Error('Missing benchmark trace marks.');
  const scriptEvents = new Set([
    'FunctionCall',
    'EvaluateScript',
    'RunMicrotasks',
  ]);
  const intervals = traceEvents
    .filter(
      ({ pid, tid, name, dur }) =>
        pid === start.pid &&
        tid === start.tid &&
        scriptEvents.has(name) &&
        dur !== undefined,
    )
    .map(
      ({ ts, dur }) =>
        [Math.max(ts, start.ts), Math.min(ts + (dur ?? 0), end.ts)] as const,
    )
    .filter(([from, to]) => to > from)
    .sort(([a], [b]) => a - b);
  // Trace events can nest. Count overlapping scripting only once.
  let covered = start.ts;
  let scripting = 0;
  for (const [from, to] of intervals) {
    scripting += Math.max(0, to - Math.max(covered, from));
    covered = Math.max(covered, to);
  }
  return { pageScriptingMillis: scripting / 1000 };
}
