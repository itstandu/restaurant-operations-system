'use client';

import { useLocale as useNextIntlLocale } from 'next-intl';
import { useCallback } from 'react';

import type { Locale } from '@/lib/i18n';
import { usePathname, useRouter } from '@/lib/i18n/routing';

export function useLocale() {
  const locale = useNextIntlLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();

  const changeLocale = useCallback(
    (newLocale: Locale) => {
      // URL is the single source of truth for locale
      router.replace(pathname, { locale: newLocale });
    },
    [pathname, router],
  );

  return { locale, changeLocale };
}
