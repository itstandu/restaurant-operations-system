import type { QueryParamParser } from '@/hooks/use-query-params';

const PAGE_KEY = 'page';

function getPage(params: URLSearchParams, defaultPage: number): number {
  const v = params.get(PAGE_KEY);
  const n = v ? parseInt(v, 10) : defaultPage;
  return Number.isFinite(n) && n >= 1 ? n : defaultPage;
}

export function createListParamsParser<Keys extends string>(config: {
  defaults: Record<Keys, string | number>;
  keys: readonly Keys[];
  pageKey?: string;
}): QueryParamParser<Record<Keys, string | number>> {
  const pageKey = config.pageKey ?? PAGE_KEY;
  const defaults = config.defaults;
  return {
    getDefaults: () => ({ ...defaults }) as Record<Keys, string | number>,
    parse: (params) => {
      const result: Record<string, string | number> = { ...config.defaults };
      for (const k of config.keys) {
        if (k === (pageKey as Keys)) {
          result[k] = getPage(params, config.defaults[k] as number);
        } else {
          const def = config.defaults[k];
          const v = params.get(k);
          if (v !== null) {
            result[k] = typeof def === 'number' ? parseInt(v, 10) || def : v;
          }
        }
      }
      return result as Partial<Record<Keys, string | number>>;
    },
    serialize: (vals) => {
      const sp: Record<string, string> = {};
      for (const k of config.keys) {
        const v = vals[k];
        const def = config.defaults[k];
        if (v !== undefined && v !== '' && String(v) !== String(def)) {
          sp[k] = String(v);
        }
      }
      return sp;
    },
  };
}

export const ordersParamsParser = createListParamsParser({
  keys: ['page', 'q', 'status', 'tableId', 'startDate', 'endDate'],
  defaults: {
    page: 1,
    q: '',
    status: 'ALL',
    tableId: '',
    startDate: '',
    endDate: '',
  },
});

export const paymentsParamsParser = createListParamsParser({
  keys: ['page', 'q', 'method', 'startDate', 'endDate'],
  defaults: {
    page: 1,
    q: '',
    method: '',
    startDate: '',
    endDate: '',
  },
});

export const orderHistoryParamsParser = createListParamsParser({
  keys: ['page', 'q', 'status', 'startDate', 'endDate'],
  defaults: {
    page: 1,
    q: '',
    status: 'ALL',
    startDate: '',
    endDate: '',
  },
});

export const usersParamsParser = createListParamsParser({
  keys: ['page', 'q'],
  defaults: {
    page: 1,
    q: '',
  },
});

export const auditLogsParamsParser = createListParamsParser({
  keys: ['page', 'q', 'action', 'resource'],
  defaults: {
    page: 1,
    q: '',
    action: '',
    resource: '',
  },
});

export const menuItemsParamsParser = createListParamsParser({
  keys: ['page', 'q', 'categoryId', 'available'],
  defaults: {
    page: 1,
    q: '',
    categoryId: '',
    available: '', // '' | 'available' | 'unavailable'
  },
});

export const promotionsParamsParser = createListParamsParser({
  keys: ['q', 'active'],
  defaults: {
    q: '',
    active: 'all', // 'all' | 'active' | 'inactive'
  },
});
