import { Injectable, NotFoundException } from '@nestjs/common';
import { New } from './entities/news.entity';
import { User } from '../users/entities/users.entity';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { UpdateNewDto } from './dto/update-news.dto';
import { CreateNewDto } from './dto/create-news.dto';

@Injectable()
export class NewsService {
  constructor(
    @InjectRepository(New)
    private newRepository: Repository<New>,

    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  findAll() {
    return this.newRepository.find({
      relations: {
        author: true,
      },
    });
  }
  async findOne(id: number) {
    const foundNew = await this.newRepository.findOne({
      where: {
        id: id,
      },
      relations: {
        author: true,
      },
    });

    if (!foundNew) {
      throw new NotFoundException('Haber Bulunamadı');
    }

    return foundNew;
  }

  async create(body: CreateNewDto) {
    const authorUser = await this.userRepository.findOneBy({
      id: body.authorId,
    });

    const newNew = this.newRepository.create({
      title: body.title,
      body: body.body,
      author: authorUser!,
    });

    return this.newRepository.save(newNew);
  }

  async update(id: number, body: UpdateNewDto) {
    const updateNew = await this.findOne(id);
    this.newRepository.merge(updateNew, body);
    return this.newRepository.save(updateNew);
  }
}
