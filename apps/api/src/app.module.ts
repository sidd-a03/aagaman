import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from '@thallesp/nestjs-better-auth';
import { auth } from './common/auth/auth.js';
import { ConfigModule } from '@nestjs/config';
import configuration from './config/configuration.js';
import { PrismaModule } from './common/prisma/prisma.module.js';
import { ScheduleModule } from '@nestjs/schedule';
import { HealthModule } from './health/health.module.js';
import { DevicesModule } from './devices/devices.module.js';
import { HouseholdsModule } from './households/households.module.js';
import { LocationModule } from './location/location.module.js';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { TransformInterceptor } from './common/transform/transform.interceptor.js';
import { validateEnv } from './config/env.js';
import { RateLimitModule } from './common/throttler/rate-limit.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
      load: [configuration],
    }),
    
    AuthModule.forRoot({
      auth,
    }),

    RateLimitModule,

    ScheduleModule.forRoot(),
    
    PrismaModule,
    
    HealthModule,

    DevicesModule,

    HouseholdsModule,

    LocationModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_INTERCEPTOR,
      useClass: TransformInterceptor,
    },
  ],
})
export class AppModule {}
