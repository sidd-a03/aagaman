import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import {
  heartbeatSchema,
  registerDeviceSchema,
  type HeartbeatInput,
  type RegisterDeviceInput,
} from '@repo/validation';
import { ZodValidationPipe } from '../common/validator/zod-validation.pipe.js';
import { DevicesService } from './devices.service.js';

@Controller('devices')
export class DevicesController {
  constructor(private readonly devices: DevicesService) {}

  @Post('register')
  register(
    @Session() session: UserSession,
    @Body(new ZodValidationPipe(registerDeviceSchema)) body: RegisterDeviceInput,
  ) {
    return this.devices.register(session.user.id, body);
  }

  @Post('heartbeat')
  @HttpCode(200)
  heartbeat(
    @Session() session: UserSession,
    @Body(new ZodValidationPipe(heartbeatSchema)) body: HeartbeatInput,
  ) {
    return this.devices.heartbeat(session.user.id, body);
  }
}
