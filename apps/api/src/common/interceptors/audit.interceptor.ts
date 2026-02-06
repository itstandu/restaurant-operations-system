import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';

import { AuditLogService } from '../../audit-log/audit-log.service';

const METHOD_ACTION_MAP: Record<string, string> = {
  POST: 'CREATE',
  PUT: 'UPDATE',
  PATCH: 'UPDATE',
  DELETE: 'DELETE',
};

// Routes to skip auditing
const SKIP_ROUTES = ['/health', '/metrics', '/monitoring', '/audit-logs'];

function extractResource(path: string): string {
  // Remove /api prefix if present, then take first segment
  const cleaned = path.replace(/^\/api\//, '/');
  const segments = cleaned.split('/').filter(Boolean);
  return segments[0] || 'unknown';
}

function extractResourceId(path: string): string | undefined {
  const segments = path.split('/').filter(Boolean);
  // UUID pattern
  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  for (const segment of segments) {
    if (uuidPattern.test(segment)) {
      return segment;
    }
  }
  return undefined;
}

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private readonly auditLogService: AuditLogService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest();
    const method: string = request.method;
    const path: string = request.url?.split('?')[0] || '';

    // Only audit write operations
    const action = METHOD_ACTION_MAP[method];
    if (!action) {
      return next.handle();
    }

    // Skip certain routes
    if (SKIP_ROUTES.some((route) => path.startsWith(route))) {
      return next.handle();
    }

    const tenantId: string | undefined = request.tenantId;
    const userId: string | undefined = request.user?.id;

    if (!tenantId) {
      return next.handle();
    }

    const resource = extractResource(path);
    const resourceId = extractResourceId(path);
    const ipAddress =
      request.headers['x-forwarded-for'] ||
      request.connection?.remoteAddress ||
      request.ip;
    const userAgent = request.headers['user-agent'];

    return next.handle().pipe(
      tap({
        next: (responseData) => {
          // Fire and forget - don't block response
          const newData =
            responseData && typeof responseData === 'object'
              ? (responseData as Record<string, unknown>)
              : undefined;

          this.auditLogService
            .create({
              tenantId,
              userId,
              action,
              resource,
              resourceId:
                resourceId ||
                (newData?.['id'] as string | undefined) ||
                undefined,
              newData: action === 'DELETE' ? undefined : newData,
              oldData: undefined, // Would need pre-fetch for old data
              ipAddress:
                typeof ipAddress === 'string' ? ipAddress : ipAddress?.[0],
              userAgent,
            })
            .catch(() => {
              // Silently ignore audit log errors to avoid breaking main flow
            });
        },
      }),
    );
  }
}
