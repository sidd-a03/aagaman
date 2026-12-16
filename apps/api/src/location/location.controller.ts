import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import {
  startShareSchema,
  updateShareSchema,
  type StartShareInput,
  type UpdateShareInput,
} from '@repo/validation';
import { ZodValidationPipe } from '../common/validator/zod-validation.pipe.js';
import { LocationService } from './location.service.js';

@Controller('location')
export class LocationController {
  constructor(private readonly location: LocationService) {}

  @Post('start')
  start(
    @Session() session: UserSession,
    @Body(new ZodValidationPipe(startShareSchema)) body: StartShareInput,
  ) {
    return this.location.start(session.user.id, body);
  }

  @Post('update')
  @HttpCode(200)
  update(
    @Session() session: UserSession,
    @Body(new ZodValidationPipe(updateShareSchema)) body: UpdateShareInput,
  ) {
    return this.location.update(session.user.id, body);
  }

  @Post('stop')
  @HttpCode(200)
  stop(@Session() session: UserSession) {
    return this.location.stop(session.user.id);
  }
}
