import { test, expect } from '@playwright/test';
import { safeNext, passwordError, authError } from '../lib/auth-validation';

test('destinos externos e caminhos inesperados nunca recebem tokens', () => {
  for (const path of ['https://example.org', '//example.org', '/\\example.org', '/perfil?next=https://example.org', null]) expect(safeNext(path)).toBe('/perfil');
  expect(safeNext('/redefinir-senha')).toBe('/redefinir-senha');
});
test('senha e mensagens de limite são validadas', () => {
  expect(passwordError('curta', 'curta')).toBeTruthy();
  expect(passwordError('uma frase longa 123', 'diferente')).toBe('As senhas não coincidem.');
  expect(passwordError('uma frase longa 123', 'uma frase longa 123')).toBeNull();
  expect(authError({ status: 429 })).toContain('Muitas tentativas');
});
test('rotas privadas rejeitam visitantes e cookies forjados', async ({ page, context }) => {
  await context.addCookies([{ name: 'sb-idkxzoesbotydfftvwuc-auth-token', value: 'base64-invalid', url: test.info().project.use.baseURL as string }]);
  await page.goto('/perfil');
  await expect(page).toHaveURL(/\/?sessao=expirada/);
  await expect(page.getByRole('heading', { name: 'Seu aventureiro' })).toHaveCount(0);
  await page.goto('/redefinir-senha');
  await expect(page).toHaveURL(/\/recuperar-senha$/);
});
test('links ausentes ou falsos exibem recuperação segura', async ({ page }) => {
  await page.goto('/auth/callback?next=https://example.org');
  await expect(page).toHaveURL(/\/auth\/erro$/);
  await expect(page.getByRole('heading', { name: 'Este portal se fechou' })).toBeVisible();
  await page.goto('/auth/confirm?token_hash=invalid&type=recovery');
  await expect(page).toHaveURL(/\/auth\/erro$/);
});
test('login inválido consulta o Supabase real e mostra erro PT-BR', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('E-mail', { exact: true }).fill('auth-invalid-test@example.com');
  await page.getByLabel('Senha', { exact: true }).fill('invalid-test-password-123');
  await page.getByRole('button', { name: 'Entrar no reino' }).click();
  await expect(page.locator('form').getByRole('alert')).toHaveText('E-mail ou senha incorretos.', { timeout: 30000 });
});
test('cadastro impede senhas diferentes antes de criar conta', async ({ page }) => {
  await page.goto('/criar-conta');
  await page.getByLabel('Nome de aventureiro').fill('Aventureiro de teste');
  await page.getByLabel('E-mail', { exact: true }).fill('auth-invalid-test@example.com');
  await page.getByLabel('Senha', { exact: true }).fill('test-password-123456');
  await page.getByLabel('Confirme a senha').fill('test-password-654321');
  await page.getByRole('button', { name: 'Criar minha conta' }).click();
  await expect(page.locator('form').getByRole('alert')).toHaveText('As senhas não coincidem.');
});
test('celular e desktop sem rolagem horizontal, fundo sem UI', async ({ page }) => {
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Entrar no reino' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  }
  const background = await page.request.get('/images/realm.webp');
  expect(background.status()).toBe(200);
  expect(background.headers()['content-type']).toContain('image/webp');
});

