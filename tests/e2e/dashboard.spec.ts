import { expect, test } from '@playwright/test';

test('dashboard loads the live session', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('OCHE')).toBeVisible();
});

test('@a11y overview has no obvious violations', async ({ page }) => {
  await page.goto('/');
  // axe wiring added in Phase 9; placeholder asserts the live region exists.
  await expect(page.locator('[aria-live="polite"]')).toBeVisible();
});

test('match history navigates to a session and shows the video region', async ({ page }) => {
  await page.goto('/history');
  await page.getByRole('link').first().click();
  await expect(page.getByRole('heading')).toBeVisible();
});
