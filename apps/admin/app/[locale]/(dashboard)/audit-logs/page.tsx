'use client';

import { useQuery } from '@tanstack/react-query';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Filter,
  RefreshCw,
  Search,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import * as React from 'react';

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
} from '@/components/ui';
import { useQueryParams } from '@/hooks/use-query-params';
import {
  type AuditLogEntry,
  type AuditLogQueryParams,
  auditLogsApi,
} from '@/lib/audit-logs-api';
import { auditLogsParamsParser } from '@/lib/query-params';
import { cn } from '@/lib/utils';
import dayjs from '@/utils/dayjs';

const ACTION_COLORS: Record<string, string> = {
  CREATE: 'bg-green-500 hover:bg-green-600',
  UPDATE: 'bg-blue-500 hover:bg-blue-600',
  DELETE: 'bg-red-500 hover:bg-red-600',
  LOGIN: 'bg-purple-500 hover:bg-purple-600',
  LOGOUT: 'bg-gray-500 hover:bg-gray-600',
};

function ActionBadge({ action }: { action: string }) {
  const colorClass = ACTION_COLORS[action] || 'bg-gray-500 hover:bg-gray-600';
  return (
    <Badge variant="default" className={cn(colorClass, 'text-white')}>
      {action}
    </Badge>
  );
}

function JsonViewer({ data }: { data: Record<string, unknown> | null }) {
  if (!data) return <span className="text-muted-foreground">-</span>;
  return (
    <pre className="max-h-[300px] overflow-auto rounded-md bg-muted p-3 text-xs">
      {JSON.stringify(data, null, 2)}
    </pre>
  );
}

export default function AuditLogsPage() {
  const t = useTranslations('UI.auditLogs');
  const tCommon = useTranslations('UI.common');

  const [params, setParams] = useQueryParams(auditLogsParamsParser);

  const [searchInput, setSearchInput] = React.useState(params.q);
  React.useEffect(() => setSearchInput(params.q), [params.q]);

  const [selectedLog, setSelectedLog] = React.useState<AuditLogEntry | null>(
    null,
  );
  const [advancedFilterOpen, setAdvancedFilterOpen] = React.useState(false);

  const apiParams: AuditLogQueryParams = {
    page: Number(params.page) || 1,
    limit: 20,
    search: String(params.q || '') || undefined,
    action: String(params.action || '') || undefined,
    resource: String(params.resource || '') || undefined,
  };

  const { data, isLoading, refetch } = useQuery({
    queryKey: [
      'audit-logs',
      params.page,
      params.q,
      params.action,
      params.resource,
    ],
    queryFn: () => auditLogsApi.getAll(apiParams),
  });

  const { data: actions } = useQuery({
    queryKey: ['audit-logs', 'actions'],
    queryFn: () => auditLogsApi.getActions(),
  });

  const { data: resources } = useQuery({
    queryKey: ['audit-logs', 'resources'],
    queryFn: () => auditLogsApi.getResources(),
  });

  const handleSearch = () => {
    setParams({ q: searchInput || '', page: 1 });
  };

  const handleFilterAction = (value: string) => {
    setParams({ action: value === '_all' ? '' : value, page: 1 });
  };

  const handleFilterResource = (value: string) => {
    setParams({ resource: value === '_all' ? '' : value, page: 1 });
  };

  const handlePageChange = (newPage: number) => {
    setParams({ page: newPage });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <p className="text-muted-foreground">{t('subtitle')}</p>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('searchPlaceholder')}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            className="pl-9"
          />
        </div>
        <Button variant="outline" onClick={() => refetch()}>
          <RefreshCw className="mr-2 h-4 w-4" />
          {tCommon('refresh')}
        </Button>
      </div>

      <div className="flex flex-col gap-4 border-b pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={String(params.action || '') || '_all'}
            onValueChange={handleFilterAction}
          >
            <SelectTrigger className="w-[160px]">
              <Filter className="mr-2 h-4 w-4" />
              <SelectValue placeholder={t('allActions')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="_all">{t('allActions')}</SelectItem>
              {actions?.map((action) => (
                <SelectItem key={action} value={action}>
                  {action}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={String(params.resource || '') || '_all'}
            onValueChange={handleFilterResource}
          >
            <SelectTrigger className="w-[160px]">
              <FileText className="mr-2 h-4 w-4" />
              <SelectValue placeholder={t('allResources')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="_all">{t('allResources')}</SelectItem>
              {resources?.map((resource) => (
                <SelectItem key={resource} value={resource}>
                  {resource}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button variant="outline" onClick={handleSearch}>
            <Search className="mr-2 h-4 w-4" />
            {t('search')}
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setAdvancedFilterOpen(true)}>
            <Filter className="mr-2 h-4 w-4" />
            {tCommon('advancedSearch')}
          </Button>
        </div>
      </div>

      {/* Audit Log Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>{t('logs')}</span>
            {data && (
              <span className="text-sm font-normal text-muted-foreground">
                {t('totalEntries', { count: data.meta.total })}
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="h-6 w-16" />
                  <Skeleton className="h-6 w-24" />
                  <Skeleton className="h-6 flex-1" />
                  <Skeleton className="h-6 w-32" />
                </div>
              ))}
            </div>
          ) : data && data.data.length > 0 ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b text-left text-sm text-muted-foreground">
                      <th className="pb-3 pr-4 font-medium">{t('time')}</th>
                      <th className="pb-3 pr-4 font-medium">{t('action')}</th>
                      <th className="pb-3 pr-4 font-medium">{t('resource')}</th>
                      <th className="pb-3 pr-4 font-medium">
                        {t('resourceId')}
                      </th>
                      <th className="pb-3 pr-4 font-medium">
                        {t('ipAddress')}
                      </th>
                      <th className="pb-3 font-medium">{t('details')}</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm">
                    {data.data.map((log) => (
                      <tr
                        key={log.id}
                        className="border-b last:border-0 hover:bg-muted/50"
                      >
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-1 whitespace-nowrap text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            {dayjs(log.createdAt).format('DD/MM HH:mm:ss')}
                          </div>
                        </td>
                        <td className="py-3 pr-4">
                          <ActionBadge action={log.action} />
                        </td>
                        <td className="py-3 pr-4 font-medium">
                          {log.resource}
                        </td>
                        <td className="py-3 pr-4">
                          <span className="max-w-[120px] truncate text-xs text-muted-foreground">
                            {log.resourceId
                              ? `${log.resourceId.slice(0, 8)}...`
                              : '-'}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-xs text-muted-foreground">
                          {log.ipAddress || '-'}
                        </td>
                        <td className="py-3">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedLog(log)}
                          >
                            {t('viewDetails')}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {data.meta.totalPages > 1 && (
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    {t('page', {
                      current: data.meta.page,
                      total: data.meta.totalPages,
                    })}
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      disabled={data.meta.page <= 1}
                      onClick={() => handlePageChange(data.meta.page - 1)}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      disabled={data.meta.page >= data.meta.totalPages}
                      onClick={() => handlePageChange(data.meta.page + 1)}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="flex h-[200px] flex-col items-center justify-center text-muted-foreground">
              <FileText className="mb-2 h-10 w-10" />
              <p>{t('noLogs')}</p>
              <p className="text-sm">{t('noLogsDesc')}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Detail Dialog */}
      <Dialog
        open={!!selectedLog}
        onOpenChange={(open) => !open && setSelectedLog(null)}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t('logDetail')}</DialogTitle>
          </DialogHeader>
          {selectedLog && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium text-muted-foreground">
                    {t('time')}
                  </span>
                  <p>
                    {dayjs(selectedLog.createdAt).format('DD/MM/YYYY HH:mm:ss')}
                  </p>
                </div>
                <div>
                  <span className="font-medium text-muted-foreground">
                    {t('action')}
                  </span>
                  <div className="mt-1">
                    <ActionBadge action={selectedLog.action} />
                  </div>
                </div>
                <div>
                  <span className="font-medium text-muted-foreground">
                    {t('resource')}
                  </span>
                  <p>{selectedLog.resource}</p>
                </div>
                <div>
                  <span className="font-medium text-muted-foreground">
                    {t('resourceId')}
                  </span>
                  <p className="break-all text-xs">
                    {selectedLog.resourceId || '-'}
                  </p>
                </div>
                <div>
                  <span className="font-medium text-muted-foreground">
                    {t('ipAddress')}
                  </span>
                  <p>{selectedLog.ipAddress || '-'}</p>
                </div>
                <div>
                  <span className="font-medium text-muted-foreground">
                    {t('userId')}
                  </span>
                  <p className="break-all text-xs">
                    {selectedLog.userId || '-'}
                  </p>
                </div>
              </div>

              {selectedLog.oldData && (
                <div>
                  <span className="text-sm font-medium text-muted-foreground">
                    {t('oldData')}
                  </span>
                  <JsonViewer data={selectedLog.oldData} />
                </div>
              )}

              {selectedLog.newData && (
                <div>
                  <span className="text-sm font-medium text-muted-foreground">
                    {t('newData')}
                  </span>
                  <JsonViewer data={selectedLog.newData} />
                </div>
              )}

              {selectedLog.userAgent && (
                <div>
                  <span className="text-sm font-medium text-muted-foreground">
                    {t('userAgent')}
                  </span>
                  <p className="break-all text-xs text-muted-foreground">
                    {selectedLog.userAgent}
                  </p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={advancedFilterOpen} onOpenChange={setAdvancedFilterOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{tCommon('advancedSearch')}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {t('advancedFilterComingSoon')}
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
