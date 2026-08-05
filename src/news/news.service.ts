import { Injectable, NotFoundException } from '@nestjs/common';
import { New } from './entities/news.entity';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { UpdateNewDto } from './dto/update-news.dto';

@Injectable()
export class NewsService {
  newRepository: Repository<New>;

  constructor(
    @InjectRepository(New)
    newRepository: Repository<New>,
  ) {
    this.newRepository = newRepository;
  }

  findAll() {
    return this.newRepository.find();
  }

  async findOne(id: number) {
    const foundNew = await this.newRepository.findOneBy({ id: id });

    if (!foundNew) {
      throw new NotFoundException('Haber Bulunamadı');
    }

    return foundNew;
  }

  create(title: string, body: string) {
    const newNew = this.newRepository.create({
      title,
      body,
    });
    return this.newRepository.save(newNew);
  }
  async update(id: number, body: UpdateNewDto) {
    const updateNew = await this.findOne(id);
    this.newRepository.merge(updateNew, body);
    return this.newRepository.save(updateNew);
  }
}
