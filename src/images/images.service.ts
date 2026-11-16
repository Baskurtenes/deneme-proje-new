import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Image } from './entities/image.entity';

const IMAGE_URL_PREFIX = '/images/';

@Injectable()
export class ImagesService {
  constructor(
    @InjectRepository(Image)
    private imageRepository: Repository<Image>,
  ) {}

  // Yüklenen dosyayı kaydeder ve tarayıcının görseli çekeceği adresi döner
  // (ör. "/images/3f2c...").
  async save(file: Express.Multer.File): Promise<string> {
    const image = await this.imageRepository.save(
      this.imageRepository.create({
        data: file.buffer,
        mimeType: file.mimetype,
      }),
    );

    return `${IMAGE_URL_PREFIX}${image.id}`;
  }

  async findOne(id: string): Promise<Image> {
    const image = await this.imageRepository.findOneBy({ id });

    if (!image) {
      throw new NotFoundException('Görsel bulunamadı');
    }

    return image;
  }

  // Bir görsel değiştirilirken/kaldırılırken eskisini siler. Adres bizim
  // sakladığımız bir görsele ait değilse (ör. internetten yapıştırılmış bir
  // link) silinecek bir şey yoktur.
  async removeByUrl(url: string | null | undefined): Promise<void> {
    if (!url?.startsWith(IMAGE_URL_PREFIX)) {
      return;
    }

    const id = url.slice(IMAGE_URL_PREFIX.length);
    await this.imageRepository.delete({ id });
  }
}
