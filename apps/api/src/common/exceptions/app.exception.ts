import { HttpException, HttpStatus } from '@nestjs/common';

import { MessageKey } from '../constants/message-keys';

/**
 * Base exception with messageKey for i18n
 */
export class AppException extends HttpException {
  constructor(
    public readonly messageKey: MessageKey,
    public readonly statusCode: HttpStatus,
    public readonly metadata?: Record<string, any>,
  ) {
    super({ messageKey, statusCode, metadata }, statusCode);
  }
}

/**
 * Bad Request Exception (400)
 */
export class AppBadRequestException extends AppException {
  constructor(messageKey: MessageKey, metadata?: Record<string, any>) {
    super(messageKey, HttpStatus.BAD_REQUEST, metadata);
  }
}

/**
 * Unauthorized Exception (401)
 */
export class AppUnauthorizedException extends AppException {
  constructor(messageKey: MessageKey, metadata?: Record<string, any>) {
    super(messageKey, HttpStatus.UNAUTHORIZED, metadata);
  }
}

/**
 * Forbidden Exception (403)
 */
export class AppForbiddenException extends AppException {
  constructor(messageKey: MessageKey, metadata?: Record<string, any>) {
    super(messageKey, HttpStatus.FORBIDDEN, metadata);
  }
}

/**
 * Not Found Exception (404)
 */
export class AppNotFoundException extends AppException {
  constructor(messageKey: MessageKey, metadata?: Record<string, any>) {
    super(messageKey, HttpStatus.NOT_FOUND, metadata);
  }
}

/**
 * Conflict Exception (409)
 */
export class AppConflictException extends AppException {
  constructor(messageKey: MessageKey, metadata?: Record<string, any>) {
    super(messageKey, HttpStatus.CONFLICT, metadata);
  }
}
