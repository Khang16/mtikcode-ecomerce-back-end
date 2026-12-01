import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions, TypeOrmOptionsFactory } from '@nestjs/typeorm';
import { DATABASE_CONFIG } from './database.config';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';
import { Injectable } from '@nestjs/common';

@Injectable()
export class TypeOrmConfigService implements TypeOrmOptionsFactory {
  constructor(private readonly config: ConfigService) {}
  createTypeOrmOptions(): TypeOrmModuleOptions {
    const dbConfig =
      this.config.getOrThrow<TypeOrmConfigService>(DATABASE_CONFIG);
    const isDev = this.config.get('NODE_ENV') === 'development';
    return {
      ...dbConfig,
      autoLoadEntities: true,
      synchronize: false,
      logging: isDev ? ['error', 'warn', 'query'] : ['error'],
      migrationsRun: false,
      retryAttempts: 5,
      retryDelay: 3000,
      namingStrategy: new SnakeNamingStrategy(),
    };
  }
}
