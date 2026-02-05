'use client';

import { useTranslations } from 'next-intl';

import { getErrorMessageKey } from '@/lib/api-client';

/**
 * Hook to translate API error messages using messageKey
 */
export function useErrorTranslation() {
  const t = useTranslations();

  const translateError = (error: unknown): string => {
    const { messageKey, metadata } = getErrorMessageKey(error);
    return t(messageKey as any, metadata) || t('COMMON.ERROR');
  };

  return { translateError };
}
