import { Body, Controller, Get, Patch, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import {
  createHouseholdSchema,
  joinHouseholdSchema,
  setHomeSchema,
  type CreateHouseholdInput,
  type JoinHouseholdInput,
  type SetHomeInput,
} from '@repo/validation';
import { ZodValidationPipe } from '../common/validator/zod-validation.pipe.js';
import { HouseholdsService } from './households.service.js';

@Controller('households')
export class HouseholdsController {
  constructor(private readonly households: HouseholdsService) {}

  @Get('me')
  mine(@Session() session: UserSession) {
    return this.households.getMine(session.user.id);
  }

  @Patch('me')
  setHome(
    @Session() session: UserSession,
    @Body(new ZodValidationPipe(setHomeSchema)) body: SetHomeInput,
  ) {
    return this.households.setHome(session.user.id, body);
  }

  @Post()
  create(
    @Session() session: UserSession,
    @Body(new ZodValidationPipe(createHouseholdSchema)) body: CreateHouseholdInput,
  ) {
    return this.households.create(session.user, body);
  }

  @Post('join')
  @Throttle({ long: { limit: 5, ttl: 15 * 60_000 } })
  join(
    @Session() session: UserSession,
    @Body(new ZodValidationPipe(joinHouseholdSchema)) body: JoinHouseholdInput,
  ) {
    return this.households.join(session.user, body);
  }
}
