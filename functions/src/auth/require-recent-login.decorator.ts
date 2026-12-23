import { applyDecorators, UseGuards } from '@nestjs/common'
import { RecentLoginGuard } from './recent-login.guard.js'

export const RequireRecentLogin = () => applyDecorators(UseGuards(RecentLoginGuard))
