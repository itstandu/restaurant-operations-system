import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import dayjs from 'dayjs';
import { Response } from 'express';

import { MESSAGE_KEYS } from '../constants/message-keys';
import { AppException } from '../exceptions/app.exception';
import { ApiErrorResponse } from '../types/api-response.type';

/**
 * Global exception filter that converts all exceptions to messageKey format
 */
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest();

    let errorResponse: ApiErrorResponse;

    // Handle our custom AppException
    if (exception instanceof AppException) {
      errorResponse = {
        success: false,
        messageKey: exception.messageKey,
        statusCode: exception.statusCode,
        metadata: exception.metadata,
        timestamp: dayjs().toISOString(),
        path: request.url,
      };
    }
    // Handle NestJS built-in HttpException
    else if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      // Handle validation errors from class-validator
      if (
        status === HttpStatus.BAD_REQUEST &&
        typeof exceptionResponse === 'object' &&
        'message' in exceptionResponse
      ) {
        const messages = Array.isArray(exceptionResponse.message)
          ? exceptionResponse.message
          : [exceptionResponse.message];

        errorResponse = {
          success: false,
          messageKey: MESSAGE_KEYS.VALIDATION_FAILED,
          statusCode: status,
          metadata: {
            errors: messages,
          },
          timestamp: dayjs().toISOString(),
          path: request.url,
        };
      } else {
        // Map HTTP status to generic messageKey
        const messageKeyMap: Record<number, string> = {
          [HttpStatus.BAD_REQUEST]: MESSAGE_KEYS.BAD_REQUEST,
          [HttpStatus.UNAUTHORIZED]: MESSAGE_KEYS.UNAUTHORIZED,
          [HttpStatus.FORBIDDEN]: MESSAGE_KEYS.FORBIDDEN,
          [HttpStatus.NOT_FOUND]: MESSAGE_KEYS.NOT_FOUND,
          [HttpStatus.CONFLICT]: MESSAGE_KEYS.CONFLICT,
        };

        errorResponse = {
          success: false,
          messageKey:
            messageKeyMap[status] || MESSAGE_KEYS.INTERNAL_SERVER_ERROR,
          statusCode: status,
          timestamp: dayjs().toISOString(),
          path: request.url,
        };
      }
    }
    // Handle unknown errors
    else {
      Logger.error('Unhandled exception:', exception);
      errorResponse = {
        success: false,
        messageKey: MESSAGE_KEYS.INTERNAL_SERVER_ERROR,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        timestamp: dayjs().toISOString(),
        path: request.url,
      };
    }

    response.status(errorResponse.statusCode).json(errorResponse);
  }
}
