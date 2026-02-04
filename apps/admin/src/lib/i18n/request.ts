import { getRequestConfig } from 'next-intl/server';

import { type Locale, routing } from './routing';

const localeMessages = {
  vi: () => import('@/locales/vi.json'),
  en: () => import('@/locales/en.json'),
};

export default getRequestConfig(async ({ requestLocale }) => {
  // This typically corresponds to the `[locale]` segment
  let locale = await requestLocale;

  // Ensure that a valid locale is used
  if (!locale || !routing.locales.includes(locale as Locale)) {
    locale = routing.defaultLocale;
  }

  const messages = await localeMessages[locale as Locale]();

  return {
    locale,
    messages: messages.default,
  };
});
