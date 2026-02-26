import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis, { type RedisOptions } from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private readonly client: Redis;
  private readonly enabled: boolean;

  constructor(private readonly configService: ConfigService) {
    const isDev = this.configService.get<string>('NODE_ENV') === 'development';
    const host =
      this.configService.get<string>('REDIS_HOST') ??
      (isDev ? 'localhost' : 'redis');
    const port = Number(this.configService.get<string>('REDIS_PORT') ?? '6379');
    const password = this.configService.get<string>('REDIS_PASSWORD');

    const options: RedisOptions = {
      host,
      port,
      lazyConnect: true,
    };

    if (password) {
      options.password = password;
    }

    this.client = new Redis(options);
    this.enabled = !!host;

    this.client.on('error', (error) => {
      this.logger.error(`Redis error: ${error.message}`, error.stack);
    });
  }

  async onModuleDestroy() {
    if (this.client.status === 'end') {
      return;
    }

    try {
      await this.client.quit();
    } catch (error) {
      this.logger.warn('Error while closing Redis connection', error as Error);
    }
  }

  async ping(): Promise<boolean> {
    if (!this.enabled) {
      return false;
    }

    try {
      const result = await this.client.ping();
      return result === 'PONG';
    } catch (error) {
      this.logger.warn('Redis ping failed', error as Error);
      return false;
    }
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.enabled) {
      return null;
    }

    try {
      const value = await this.client.get(key);
      if (!value) {
        return null;
      }
      return JSON.parse(value) as T;
    } catch (error) {
      this.logger.warn(`Failed to get cache key "${key}"`, error as Error);
      return null;
    }
  }

  async set<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
    if (!this.enabled) {
      return;
    }

    try {
      const payload = JSON.stringify(value);
      if (ttlSeconds && ttlSeconds > 0) {
        await this.client.set(key, payload, 'EX', ttlSeconds);
      } else {
        await this.client.set(key, payload);
      }
    } catch (error) {
      this.logger.warn(`Failed to set cache key "${key}"`, error as Error);
    }
  }

  async del(key: string | string[]): Promise<void> {
    if (!this.enabled) {
      return;
    }

    try {
      if (Array.isArray(key)) {
        if (key.length === 0) return;
        await this.client.del(...key);
      } else {
        await this.client.del(key);
      }
    } catch (error) {
      this.logger.warn(`Failed to delete cache key "${key}"`, error as Error);
    }
  }
}
