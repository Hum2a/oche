import { expect, test, type Page } from '@playwright/test';

async function waitForLiveBoard(page: Page) {
  await expect(page.locator('[aria-live="polite"]')).toBeVisible({ timeout: 20_000 });
}

test('@visual overview live board', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('OCHE')).toBeVisible();
  await waitForLiveBoard(page);
  await expect(page).toHaveScreenshot('overview-live.png', {
    fullPage: true,
    maxDiffPixelRatio: 0.02,
  });
});

test('@visual match history list', async ({ page }) => {
  await page.goto('/history');
  await expect(page.getByLabel('Match history')).toBeVisible({ timeout: 20_000 });
  await expect(page).toHaveScreenshot('history-list.png', {
    fullPage: true,
    maxDiffPixelRatio: 0.02,
  });
});
