import { Module } from '@nestjs/common';
import { HealthController } from './health.controller.js';
import { KeepAliveService } from './keep-alive.js';

@Module({
  controllers: [HealthController],
  providers: [KeepAliveService],
})
export class HealthModule {}
