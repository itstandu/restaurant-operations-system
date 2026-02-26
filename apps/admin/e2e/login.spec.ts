import { expect, test } from '@playwright/test';

const LOCALES = ['vi', 'en'] as const;

const LOCALE_TEXT = {
  vi: {
    title: /đăng nhập/i,
    emailLabel: /email/i,
    passwordLabel: /mật khẩu/i,
    submitButton: /đăng nhập/i,
    errorInvalid: /không đúng|hoặc mật khẩu|đã xảy ra lỗi/i,
  },
  en: {
    title: /login/i,
    emailLabel: /email|e-mail/i,
    passwordLabel: /password/i,
    submitButton: /login/i,
    errorInvalid: /invalid email or password|error occurred/i,
  },
} as const;

for (const locale of LOCALES) {
  test.describe(`Login [${locale}]`, () => {
    const t = LOCALE_TEXT[locale];

    test('shows login form with locale-specific labels', async ({ page }) => {
      await page.goto(`/${locale}/login`);
      await expect(page.getByText(t.title).first()).toBeVisible();
      await expect(page.getByLabel(t.emailLabel)).toBeVisible();
      await expect(page.getByLabel(t.passwordLabel)).toBeVisible();
      await expect(
        page.getByRole('button', { name: t.submitButton }),
      ).toBeVisible();
    });

    test('submits valid credentials - redirects to dashboard', async ({
      page,
    }) => {
      test.skip(!process.env.E2E_API_READY, 'Requires API + DB');
      await page.goto(`/${locale}/login`);
      await page.locator('input[name="email"]').fill('admin@demo.com');
      await page.locator('input[name="password"]').fill('admin123');
      await page.getByRole('button', { name: t.submitButton }).click();
      await expect(page).toHaveURL(new RegExp(`/${locale}/?$`), {
        timeout: 15000,
      });
    });

    test('shows error for invalid credentials', async ({ page }) => {
      test.skip(!process.env.E2E_API_READY, 'Requires API + DB');
      await page.goto(`/${locale}/login`);
      await page.locator('input[name="email"]').fill('admin@demo.com');
      await page.locator('input[name="password"]').fill('wrongpassword');
      await page.getByRole('button', { name: t.submitButton }).click();
      await expect(page.getByText(t.errorInvalid)).toBeVisible({
        timeout: 10000,
      });
    });
  });
}
