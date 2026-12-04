import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Image } from './entities/image.entity';

const IMAGE_URL_PREFIX = '/images/';

@Injectable()
export class ImagesService {
  constructor(
    @InjectRepository(Image)
    private readonly imageRepository: Repository<Image>,
  ) {}

  async save(file: Express.Multer.File): Promise<string> {
    const image = this.imageRepository.create({
      data: file.buffer,
      mimeType: file.mimetype,
    });

    const savedImage = await this.imageRepository.save(image);

    return `${IMAGE_URL_PREFIX}${savedImage.id}`;
  }

  async findOne(id: string): Promise<Image> {
    const image = await this.imageRepository.findOneBy({ id });

    if (!image) {
      throw new NotFoundException('Görsel bulunamadı');
    }

    return image;
  }

  async removeByUrl(url: string | null | undefined): Promise<void> {
    if (!url?.startsWith(IMAGE_URL_PREFIX)) {
      return;
    }

    const id = url.slice(IMAGE_URL_PREFIX.length);
    await this.imageRepository.delete({ id });
  }
}
