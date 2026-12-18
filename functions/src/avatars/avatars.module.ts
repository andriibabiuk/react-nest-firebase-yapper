import { Module } from '@nestjs/common'
import { UploadsModule } from '../uploads/uploads.module.js'
import { AvatarStorage } from './avatar-storage.service.js'

@Module({
  imports: [UploadsModule],
  providers: [AvatarStorage],
  exports: [AvatarStorage],
})
export class AvatarsModule {}
