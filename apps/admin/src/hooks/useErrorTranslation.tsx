'use client';

import { useTranslations } from 'next-intl';

import { getErrorMessageKey } from '@/lib/api-client';

export function useErrorTranslation() {
  const t = useTranslations();

  const translateError = (error: unknown): string => {
    const { messageKey, metadata } = getErrorMessageKey(error);
    const out =
      metadata != null
        ? (t as (k: string, v: Record<string, string | number>) => string)(
            messageKey,
            metadata as Record<string, string | number>,
          )
        : t(messageKey as never);
    return out || t('COMMON.ERROR');
  };

  return { translateError };
}
