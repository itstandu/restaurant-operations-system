'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { getErrorMessageKey } from '@/lib/api-client';

/** Hook to translate API error messages using messageKey and next-intl. */
export function useErrorTranslation() {
  const t = useTranslations();

  const translateError = useCallback(
    (error: unknown): string => {
      const { messageKey, metadata } = getErrorMessageKey(error);
      try {
        if (metadata != null) {
          const out = t(
            messageKey,
            metadata as Record<string, string | number>,
          );
          return out || t('COMMON.ERROR');
        }
        const out = t(messageKey);
        return out || t('COMMON.ERROR');
      } catch {
        return t('COMMON.ERROR');
      }
    },
    [t],
  );

  return { translateError };
}
