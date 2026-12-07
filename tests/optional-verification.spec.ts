import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';

test('cadastro entra sem e-mail e não pode forjar verificação', async ({ page }) => {
  test.skip(process.env.TEST_OPTIONAL_SIGNUP !== '1', 'Exige cadastro sem confirmação habilitado; cria uma conta descartável.');
  const email = `onboarding-${randomUUID()}@example.com`;
  const password = randomBytes(24).toString('base64url');
  await mkdir('output', { recursive: true });
  await writeFile('output/optional-account.json', JSON.stringify({ email, password }));
  await page.goto('/criar-conta');
  await page.getByLabel('Nome de aventureiro').fill('Teste de cadastro opcional');
  await page.getByLabel('E-mail', { exact: true }).fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByLabel('Confirme a senha').fill(password);
  await page.getByRole('button', { name: 'Criar minha conta' }).click();
  await expect(page).toHaveURL(/\/perfil$/, { timeout: 30000 });
  await expect(page.getByText('Verificação pendente', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Enviar link de verificação' })).toBeVisible();
  await page.reload();
  await expect(page.getByText('Verificação pendente', { exact: true })).toBeVisible();

  const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
  const signedIn = await client.auth.signInWithPassword({ email, password });
  expect(signedIn.error).toBeNull();
  const userId = signedIn.data.user!.id;
  const forged = await client.from('email_verifications').insert({ user_id: userId, email });
  expect(forged.error?.code).toBe('42501');
  const otherRows = await client.from('email_verifications').select('user_id').neq('user_id', userId);
  expect(otherRows.error).toBeNull();
  expect(otherRows.data).toEqual([]);
  expect((await client.auth.updateUser({ data: { email_verified: true, verified_at: new Date().toISOString() } })).error).toBeNull();
  await page.reload();
  await expect(page.getByText('Verificação pendente', { exact: true })).toBeVisible();
  await client.auth.signOut({ scope: 'local' });

  await page.getByRole('button', { name: 'Sair de todas as sessões' }).click();
  await expect(page).toHaveURL(new URL('/', test.info().project.use.baseURL as string).href);
  await page.getByLabel('E-mail', { exact: true }).fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar no reino' }).click();
  await expect(page).toHaveURL(/\/perfil$/, { timeout: 30000 });
  await expect(page.getByText('Verificação pendente', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Sair de todas as sessões' }).click();
  await expect(page).toHaveURL(new URL('/', test.info().project.use.baseURL as string).href);
});
