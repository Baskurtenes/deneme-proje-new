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

  // Haber oluştururken/güncellerken gönderilen etiket adlarını alır; zaten
  // varsa mevcut Tag'i kullanır, yoksa yenisini oluşturur. Böylece admin'in
  // önceden "kategori gibi" etiket oluşturması gerekmez.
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

  // Bir haberle en az bir etiketi ortak olan diğer haberlerin id'lerini döner
  // (kendisi hariç). "Benzer haberler" önerisinde kullanılıyor.
  async findRelatedNewsIds(newsId: number): Promise<number[]> {
    const tags = await this.tagRepository.find({
      where: { news: { id: newsId } },
      relations: { news: true },
    });

    const relatedIds = new Set<number>();

    for (const tag of tags) {
      for (const news of tag.news) {
        if (news.id !== newsId) {
          relatedIds.add(news.id);
        }
      }
    }

    return [...relatedIds];
  }

  // Arama kelimesiyle eşleşen etiketlere sahip haberlerin id'lerini döner.
  // NewsService.findAll() bunu, title/body aramasına ek bir OR koşulu olarak
  // kullanıyor. Pagination'lı ana sorguda tags'i join etmek (ManyToMany +
  // take/skip) satırları çoğaltıp yanlış sonuç verebileceği için, bu arama
  // bilerek ayrı ve basit bir ön-sorgu olarak tutuluyor.
  async findNewsIdsMatching(search: string): Promise<number[]> {
    const matchingTags = await this.tagRepository.find({
      where: { name: ILike(`%${search}%`) },
      relations: { news: true },
    });

    const newsIds = new Set<number>();

    for (const tag of matchingTags) {
      for (const news of tag.news) {
        newsIds.add(news.id);
      }
    }

    return [...newsIds];
  }
}
