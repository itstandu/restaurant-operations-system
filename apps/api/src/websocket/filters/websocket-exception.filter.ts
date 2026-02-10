import { ArgumentsHost, Catch, Logger } from '@nestjs/common';
import { BaseWsExceptionFilter, WsException } from '@nestjs/websockets';
import dayjs from 'dayjs';
import { Socket } from 'socket.io';

@Catch()
export class WebSocketExceptionFilter extends BaseWsExceptionFilter {
  private readonly logger = new Logger(WebSocketExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const client = host.switchToWs().getClient<Socket>();

    let errorMessage = 'An unexpected error occurred';
    let errorCode = 'INTERNAL_ERROR';

    if (exception instanceof WsException) {
      const error = exception.getError();
      if (typeof error === 'string') {
        errorMessage = error;
      } else if (typeof error === 'object' && error !== null) {
        const errorObj = error as Record<string, unknown>;
        errorMessage = (errorObj['message'] as string) || errorMessage;
        errorCode = (errorObj['code'] as string) || errorCode;
      }
    } else if (exception instanceof Error) {
      errorMessage = exception.message;
    }

    this.logger.error(
      `WebSocket error for client ${client.id}: ${errorMessage}`,
      exception instanceof Error ? exception.stack : undefined,
    );

    client.emit('error', {
      message: errorMessage,
      code: errorCode,
      timestamp: dayjs().toISOString(),
    });
  }
}
