import { Module } from '@nestjs/common'
import { AvatarStorage } from './avatar-storage.service.js'

@Module({
  providers: [AvatarStorage],
  exports: [AvatarStorage],
})
export class AvatarsModule {}
