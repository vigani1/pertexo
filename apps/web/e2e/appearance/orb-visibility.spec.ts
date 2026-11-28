import { expect, test } from '../support/fixtures';
import { mockIdentity } from '../workspace/auth/fixture';

test('the sign-in Core holds its frame off screen and moves on return', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await mockIdentity(page, { authenticated: false });
  await page.goto('/login');
  await expect(page.getByLabel('Email', { exact: true })).toBeVisible();
  const orb = page.locator('canvas[data-slot=core-orb]');
  const image = () =>
    orb.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  const first = await image();
  await expect.poll(image).not.toBe(first);

  const [before, after] = await orb.evaluate(
    async (canvas: HTMLCanvasElement) => {
      canvas.style.translate = '0 -200vh';
      await new Promise<void>((resolve) => {
        const observer = new IntersectionObserver(([entry]) => {
          if (entry?.isIntersecting !== false) return;
          observer.disconnect();
          resolve();
        });
        observer.observe(canvas);
      });

      const still = canvas.toDataURL();
      await new Promise<void>((resolve) => {
        // A 30 fps renderer would repaint within these six browser frames.
        let frames = 6;
        const next = () => {
          frames--;
          if (frames === 0) resolve();
          else requestAnimationFrame(next);
        };
        requestAnimationFrame(next);
      });
      return [still, canvas.toDataURL()];
    },
  );
  expect(after).toBe(before);

  await orb.evaluate((canvas: HTMLCanvasElement) =>
    canvas.style.removeProperty('translate'),
  );
  await expect.poll(image).not.toBe(after);
});
