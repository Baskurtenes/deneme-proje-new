import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';

import { Tag } from './entities/tag.entity';

@Injectable()
export class TagsService {
  constructor(
    @InjectRepository(Tag)
    private tagRepository: Repository<Tag>,
  ) {}

  findAll(): Promise<Tag[]> {
    return this.tagRepository.find({ order: { name: 'ASC' } });
  }

  async findOrCreateMany(names: string[]): Promise<Tag[]> {
    const tags: Tag[] = [];

    for (const rawName of names) {
      const name = rawName.trim();

      if (!name) {
        continue;
      }

      let tag = await this.tagRepository.findOneBy({ name });

      if (!tag) {
        tag = await this.tagRepository.save(
          this.tagRepository.create({ name }),
        );
      }

      tags.push(tag);
    }

    return tags;
  }

  findForNews(newsId: number): Promise<Tag[]> {
    return this.tagRepository.find({
      where: { news: { id: newsId } },
      order: { name: 'ASC' },
    });
  }

  async findRelatedNewsIds(newsId: number): Promise<number[]> {
    const tags = await this.tagRepository.find({
      where: { news: { id: newsId } },
      relations: { news: true },
    });

    const newsIds = collectNewsIds(tags);

    return newsIds.filter((id) => id !== newsId);
  }

  async findNewsIdsMatching(search: string): Promise<number[]> {
    const matchingTags = await this.tagRepository.find({
      where: { name: ILike(`%${search}%`) },
      relations: { news: true },
    });

    return collectNewsIds(matchingTags);
  }
}

function collectNewsIds(tags: Tag[]): number[] {
  const uniqueNewsIds = new Set<number>();

  for (const tag of tags) {
    for (const news of tag.news) {
      uniqueNewsIds.add(news.id);
    }
  }

  return Array.from(uniqueNewsIds);
}
