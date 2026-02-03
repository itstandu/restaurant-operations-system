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

    // Try to get translation with metadata
    try {
      return t(messageKey as any, metadata);
    } catch {
      // Fallback to key without metadata
      try {
        return t(messageKey as any);
      } catch {
        // Final fallback to generic error
        return t('COMMON.ERROR');
      }
    }
  };

  return { translateError };
}
