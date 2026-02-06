import { WinstonModuleOptions } from 'nest-winston';
import * as winston from 'winston';

const SERVICE_NAME = 'restaurant-api';

export function createWinstonConfig(): WinstonModuleOptions {
  const env = process.env.NODE_ENV || 'development';
  const logLevel = process.env.LOG_LEVEL || 'info';
  const isProduction = env === 'production';

  const defaultMeta = {
    service: SERVICE_NAME,
    environment: env,
    pid: process.pid,
  };

  if (isProduction) {
    return {
      level: logLevel,
      defaultMeta,
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json(),
      ),
      transports: [new winston.transports.Console()],
    };
  }

  return {
    level: logLevel,
    defaultMeta,
    format: winston.format.combine(
      winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      winston.format.colorize({ all: true }),
      winston.format.simple(),
    ),
    transports: [new winston.transports.Console()],
  };
}
