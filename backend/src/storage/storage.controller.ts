import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { StorageService } from './storage.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Storage')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('storage')
export class StorageController {
  constructor(private service: StorageService) {}

  @Post('presign')
  getPresignedUrl(@Body() dto: { folder: string; mimetype: string; ext: string }) {
    return this.service.getPresignedUploadUrl(dto.folder, dto.mimetype, dto.ext);
  }
}
