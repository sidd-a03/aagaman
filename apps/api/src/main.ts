import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { AppConfig } from './config/configuration.js';
import { RedisIoAdapter } from './common/redis/redis-io.adapter.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
    routeConflictPolicy: { 
      duplicate: 'error', 
      shadow: 'warn' 
    },
  });

  app.useSecurityHeaders();

  app.set('trust proxy', 1);

  const config = app.get<ConfigService<AppConfig, true>>(ConfigService);

  const PORT = config.getOrThrow('port', { infer: true })

  const redisUrl = config.get('redis.url', { infer: true });
  
  if (redisUrl) {
    const ws = new RedisIoAdapter(app);
    await ws.connectToRedis(redisUrl);
    app.useWebSocketAdapter(ws);
  }

  app.setGlobalPrefix('api', { exclude: ['/api/auth/{*path}'] })

  app.enableShutdownHooks();

  await app.listen(PORT);
}
await bootstrap();
