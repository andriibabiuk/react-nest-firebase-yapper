import { Module } from '@nestjs/common'
import { AuthModule } from './auth/auth.module.js'
import { FirebaseModule } from './firebase/firebase.module.js'
import { HealthModule } from './health/health.module.js'
import { MeModule } from './me/me.module.js'
import { UsersModule } from './users/users.module.js'

@Module({
  imports: [FirebaseModule, AuthModule, HealthModule, MeModule, UsersModule],
})
export class AppModule {}
