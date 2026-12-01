import { expect, test } from '@playwright/test';

test('welcome screen loads and its primary action responds', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/ParabóLá/);
  await expect(page.getByRole('heading', { name: 'ParabóLá' })).toBeVisible();
  await page.getByRole('button', { name: /começar a jogar/i }).click();
  await expect(page.getByRole('status')).toContainText(/configuração da partida/i);
});
