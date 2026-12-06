import { expect, test } from '@playwright/test';

test('welcome screen opens the lobby and prevents an incomplete setup', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/ParabóLá/);
  await expect(page.getByRole('heading', { name: 'ParabóLá' })).toBeVisible();
  await page.getByRole('button', { name: /começar a jogar/i }).click();
  await expect(page.getByRole('heading', { name: /configurar partida/i })).toBeVisible();
  const startButton = page.getByRole('button', { name: /iniciar partida/i });
  await expect(startButton).toBeDisabled();
  await page.getByRole('checkbox', { name: /manguebeat & recife/i }).check();
  await page.getByRole('textbox', { name: /nome da equipe 1/i }).fill('');
  await expect(startButton).toBeDisabled();
});

test('a valid lobby setup starts a ready game', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await page.getByRole('button', { name: /começar a jogar/i }).click();
  await page.getByRole('checkbox', { name: /manguebeat & recife/i }).check();
  await page.getByRole('textbox', { name: /nome da equipe 1/i }).fill('Caranguejos');
  await page.getByRole('textbox', { name: /jogador 1 da equipe 1/i }).fill('Ana');
  await page.getByRole('textbox', { name: /nome da equipe 2/i }).fill('Siri');
  await page.getByRole('textbox', { name: /jogador 1 da equipe 2/i }).fill('Bia');
  await page.getByRole('spinbutton', { name: /duração/i }).fill('15');
  await page.getByRole('spinbutton', { name: /pontos para vencer/i }).fill('1');
  await page.getByRole('button', { name: /iniciar partida/i }).click();

  await expect(page.getByRole('heading', { name: /passe o celular para ana/i })).toBeVisible();
  await expect(page.getByText(/atenção, equipe caranguejos/i)).toBeVisible();
  await page.getByRole('button', { name: /começar rodada/i }).click();
  await expect(page.getByRole('region', { name: /música atual/i })).toBeVisible();
  await expect(page.getByRole('timer')).toContainText(/\d{2}:\d{2}/);
  await expect(page.getByRole('button', { name: /acertou/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /pular/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /não conheço/i })).toBeVisible();
  await page.getByRole('button', { name: /acertou/i }).click();
  await page.getByRole('button', { name: /não conheço/i }).click();
  await page.clock.runFor(15_000);
  await expect(page.getByRole('heading', { name: /resumo da rodada/i })).toBeVisible();
  await expect(page.getByText('1 acerto')).toBeVisible();
  await expect(page.getByText('1 não conhecida')).toBeVisible();
  await page.getByRole('button', { name: /confirmar pontos/i }).click();
  await expect(page.getByRole('heading', { name: /passe o celular para bia/i })).toBeVisible();

  await page.getByRole('button', { name: /começar rodada/i }).click();
  await page.clock.runFor(15_000);
  await expect(page.getByRole('heading', { name: /resumo da rodada/i })).toBeVisible();
  await page.getByRole('button', { name: /confirmar pontos/i }).click();
  await expect(page.getByRole('heading', { name: /partida encerrada/i })).toBeVisible();
  await expect(page.getByText(/campeões: caranguejos/i)).toBeVisible();
  await page.getByRole('button', { name: /jogar outra partida/i }).click();
  await expect(page.getByRole('heading', { name: /configurar partida/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /iniciar partida/i })).toBeDisabled();
});

test('the lobby remains usable at a narrow mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page.getByRole('button', { name: /começar a jogar/i }).click();

  await expect(page.getByRole('heading', { name: /configurar partida/i })).toBeVisible();
  await page.getByRole('checkbox', { name: /manguebeat & recife/i }).check();
  await page.getByRole('button', { name: /iniciar partida/i }).click();
  await page.getByRole('button', { name: /começar rodada/i }).click();

  await expect(page.getByRole('button', { name: /acertou/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /pular/i })).toBeVisible();
  await expect(page.getByText('Compositor')).toBeVisible();
  await expect(page.getByRole('link')).toHaveCount(0);
  await expect(page.locator('audio, video')).toHaveCount(0);
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    .toBe(true);
});

test('the app shell and bundled music packs load again without a network connection', async ({
  page,
  context,
}) => {
  await page.goto('/');
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
    'href',
    /manifest\.webmanifest/,
  );
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'ParabóLá' })).toBeVisible();

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'ParabóLá' })).toBeVisible();
  await page.getByRole('button', { name: /começar a jogar/i }).click();
  await expect(page.getByRole('checkbox', { name: /manguebeat & recife/i })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: /clássicos em domínio público/i })).toBeVisible();
});
