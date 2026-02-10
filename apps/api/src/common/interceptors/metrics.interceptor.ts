import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { InjectMetric } from '@willsoto/nestjs-prometheus';
import dayjs from 'dayjs';
import { Counter, Gauge, Histogram } from 'prom-client';
import { Observable, tap } from 'rxjs';

@Injectable()
export class MetricsInterceptor implements NestInterceptor {
  constructor(
    @InjectMetric('http_requests_total')
    private readonly httpRequestsTotal: Counter<string>,
    @InjectMetric('http_request_duration_seconds')
    private readonly httpRequestDuration: Histogram<string>,
    @InjectMetric('http_active_requests')
    private readonly httpActiveRequests: Gauge<string>,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest();
    const method = request.method;
    const path = request.route?.path || request.url;
    const startTime = dayjs().valueOf();

    this.httpActiveRequests.inc({ method, path });

    return next.handle().pipe(
      tap({
        next: () => {
          const response = context.switchToHttp().getResponse();
          const statusCode = response.statusCode;
          const duration = (dayjs().valueOf() - startTime) / 1000;

          this.httpRequestsTotal.inc({ method, path, status: statusCode });
          this.httpRequestDuration.observe(
            { method, path, status: statusCode },
            duration,
          );
          this.httpActiveRequests.dec({ method, path });
        },
        error: (error) => {
          const statusCode = error.status || 500;
          const duration = (dayjs().valueOf() - startTime) / 1000;

          this.httpRequestsTotal.inc({ method, path, status: statusCode });
          this.httpRequestDuration.observe(
            { method, path, status: statusCode },
            duration,
          );
          this.httpActiveRequests.dec({ method, path });
        },
      }),
    );
  }
}
