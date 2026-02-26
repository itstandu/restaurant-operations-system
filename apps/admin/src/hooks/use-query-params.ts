'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback, useMemo } from 'react';

import { usePathname, useRouter } from '@/lib/i18n/routing';

export type QueryParamParser<T> = {
  getDefaults: () => T;
  parse: (params: URLSearchParams) => Partial<T>;
  serialize: (vals: Partial<T>) => Record<string, string>;
};

export function useQueryParams<T extends Record<string, unknown>>(
  parser: QueryParamParser<T>,
): [T, (updates: Partial<T>) => void] {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const params = useMemo(
    () => ({ ...parser.getDefaults(), ...parser.parse(searchParams) }) as T,
    [parser, searchParams],
  );

  const setParams = useCallback(
    (updates: Partial<T>) => {
      const next = { ...params, ...updates };
      const qs = new URLSearchParams(parser.serialize(next));
      const qsStr = qs.toString();
      router.replace(qsStr ? `${pathname}?${qsStr}` : pathname, {
        scroll: false,
      });
    },
    [params, pathname, parser, router],
  );

  return [params, setParams];
}
