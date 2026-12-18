import { Module } from '@nestjs/common'
import { UploadedImageService } from './uploaded-image.service.js'

@Module({
  providers: [UploadedImageService],
  exports: [UploadedImageService],
})
export class UploadsModule {}
