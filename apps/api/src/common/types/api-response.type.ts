/**
 * Standard API response format with messageKey for i18n
 */
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  messageKey?: string;
  metadata?: Record<string, any>;
}

/**
 * Error response format with messageKey for i18n
 */
export interface ApiErrorResponse {
  success: false;
  messageKey: string;
  statusCode: number;
  metadata?: Record<string, any>;
  timestamp?: string;
  path?: string;
}
