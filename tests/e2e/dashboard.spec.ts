import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const API = 'http://localhost:8787';

async function waitForLiveBoard(page: Page) {
  await expect(page.locator('[aria-live="polite"]')).toBeVisible({ timeout: 20_000 });
}

test.beforeAll(async ({ request }) => {
  await expect.poll(async () => (await request.get(`${API}/health`)).ok(), { timeout: 30_000 }).toBeTruthy();
  const res = await request.get(`${API}/sessions`, { headers: { 'x-oche-owner': 'demo-key-a' } });
  expect(res.ok()).toBeTruthy();
});

test('dashboard loads the live session', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('OCHE')).toBeVisible();
  await waitForLiveBoard(page);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('@a11y overview has no serious axe violations', async ({ page }) => {
  await page.goto('/');
  await waitForLiveBoard(page);

  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).exclude('video').analyze();

  expect(results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([]);
});

test('score edit persists after reload', async ({ page }) => {
  await page.goto('/');
  await waitForLiveBoard(page);

  const score = page.locator('[aria-label$=" score"]').first();
  const before = Number((await score.textContent())?.trim() ?? '0');

  const patchDone = page.waitForResponse(
    (r) => r.url().includes('/sessions/') && r.request().method() === 'PATCH' && r.ok(),
  );
  await page
    .getByRole('button', { name: /Increase/i })
    .first()
    .click();
  await patchDone;
  await expect(score).toHaveText(String(before + 1));

  await page.reload();
  await waitForLiveBoard(page);
  await expect(page.locator('[aria-label$=" score"]').first()).toHaveText(String(before + 1));
});

test('match history navigates to a session and shows the video region', async ({ page }) => {
  await page.goto('/history');
  await expect(page.getByLabel('Match history')).toBeVisible({ timeout: 20_000 });
  await page.locator('main ul a').first().click();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('video, p').filter({ hasText: /video/i })).toBeVisible();
});

test('two tabs receive live score updates', async ({ browser }) => {
  const ctxA = await browser.newContext();
  const ctxB = await browser.newContext();
  const pageA = await ctxA.newPage();
  const pageB = await ctxB.newPage();

  await pageA.goto('/');
  await pageB.goto('/');
  await waitForLiveBoard(pageA);
  await waitForLiveBoard(pageB);

  const scoreA = pageA.locator('[aria-label$=" score"]').first();
  const scoreB = pageB.locator('[aria-label$=" score"]').first();
  const before = Number((await scoreA.textContent())?.trim() ?? '0');

  const patchDone = pageA.waitForResponse(
    (r) => r.url().includes('/sessions/') && r.request().method() === 'PATCH' && r.ok(),
  );
  await pageA
    .getByRole('button', { name: /Increase/i })
    .first()
    .click();
  await patchDone;
  await expect(scoreA).toHaveText(String(before + 1));
  await expect(scoreB).toHaveText(String(before + 1), { timeout: 10_000 });

  await ctxA.close();
  await ctxB.close();
});
