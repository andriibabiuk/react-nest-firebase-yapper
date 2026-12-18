import { applyDecorators, UseGuards } from '@nestjs/common'
import { VerifiedEmailGuard } from './verified-email.guard.js'

export const RequireVerifiedEmail = () => applyDecorators(UseGuards(VerifiedEmailGuard))
