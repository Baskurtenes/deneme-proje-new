import {
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  StreamableFile,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';

import { ImagesService } from './images.service';
import { Public } from '../authentication/decorators/public.decorator';

@ApiTags('images')
@Controller('images')
export class ImagesController {
  constructor(private imagesService: ImagesService) {}

  // Bir sayfada çok sayıda görsel olabildiği için istek sınırına dahil
  // edilmiyor. Görsel hiç değişmediğinden tarayıcı uzun süre önbellekte tutar.
  @Public()
  @SkipThrottle()
  @Get(':id')
  @Header('Cache-Control', 'public, max-age=31536000, immutable')
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<StreamableFile> {
    const image = await this.imagesService.findOne(id);

    return new StreamableFile(image.data, { type: image.mimeType });
  }
}
