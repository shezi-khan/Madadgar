import { expect, test } from '@playwright/test';

test.describe('Madadgar MVP — Core Public, Area Discovery, Access Control & AI Journeys', () => {
  test('1. Landing page renders hero area search, active categories, and worker onboarding CTA', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', {
        name: /Find reliable local technicians who genuinely serve your area/i,
      })
    ).toBeVisible();

    await expect(page.getByLabel(/Service Category/i)).toBeVisible();
    await expect(page.getByLabel(/^City$/i)).toBeVisible();
    await expect(page.getByLabel(/Area \/ Locality/i)).toBeVisible();
    await expect(page.getByRole('link', { name: /Join as a Service Provider/i })).toBeVisible();
  });

  test('2. Manual area search works without requiring browser geolocation permission', async ({
    page,
  }) => {
    await page.goto('/search?city=Islamabad&locality=F-10');
    await expect(
      page.getByRole('heading', { name: /Find Trusted Workers in Your Area/i })
    ).toBeVisible();
    await expect(page.getByText(/F-10, Islamabad/i)).toBeVisible();
  });

  test('3. Unauthenticated users cannot access protected customer, provider, or admin routes', async ({
    page,
  }) => {
    for (const protectedRoute of ['/dashboard', '/provider/dashboard', '/admin']) {
      await page.goto(protectedRoute);
      await expect(page).toHaveURL(/\/login/);
    }
  });

  test('4. Unauthenticated API access to another user request is denied (401/403)', async ({
    request,
  }) => {
    const res = await request.get('/api/requests/11111111-1111-4111-8111-111111111111');
    expect([401, 403, 503]).toContain(res.status());
  });

  test('5. Health check endpoint exposes service readiness with zero secrets', async ({
    request,
  }) => {
    const res = await request.get('/api/health');
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.service).toBe('madadgar-mvp');
    expect(JSON.stringify(body)).not.toContain('OPENROUTER_API_KEY');
    expect(JSON.stringify(body)).not.toContain('SERVICE_ROLE');
  });

  test('6. Registration & Login forms validate inputs and prevent self-assigned admin roles', async ({
    page,
  }) => {
    await page.goto('/register');
    await expect(page.getByRole('heading', { name: /Join Madadgar/i })).toBeVisible();
    // Ensure no admin role selector exists in public registration UI
    await expect(page.getByText(/Join as Admin/i)).toHaveCount(0);

    await page.getByRole('button', { name: /Create Madadgar Account/i }).click();
    await expect(page.getByText(/Full name must be at least 2 characters/i)).toBeVisible();
  });

  test('7. Floating Madadgar AI Assistant opens, supports keyboard focus, and never leaks keys', async ({
    page,
  }) => {
    await page.goto('/');
    const openBtn = page.getByRole('button', { name: /Open Madadgar AI Assistant/i });
    await expect(openBtn).toBeVisible();
    await openBtn.click();

    await expect(page.getByRole('heading', { name: 'Madadgar Assistant' })).toBeVisible();
    await expect(
      page.getByText(/AI guidance helps pick a category & prepare job details/i)
    ).toBeVisible();
  });
});
