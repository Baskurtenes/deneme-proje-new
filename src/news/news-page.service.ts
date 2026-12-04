import { Injectable } from '@nestjs/common';
import { readFile } from 'fs/promises';
import { join } from 'path';

import { NewsService } from './news.service';
import { toExcerpt } from './excerpt';
import { getAppUrl } from '../common/app-url';

const TEMPLATE_PATH = join(process.cwd(), 'public', 'news-detail.html');

@Injectable()
export class NewsPageService {
  constructor(private readonly newsService: NewsService) {}

  async render(slug: string): Promise<string> {
    const template = await readFile(TEMPLATE_PATH, 'utf8');
    const news = await this.newsService.findPublishedBySlug(slug);

    if (!news) {
      return template;
    }

    const appUrl = getAppUrl();
    const description = toExcerpt(news.body, 160);
    const imageUrl = toAbsoluteImageUrl(news.coverImageUrl, appUrl);
    const pageUrl = `${appUrl}/haber/${slug}`;

    const headTags: string[] = [
      `<title>${escapeHtml(news.title)} · Teknoloji Gündem</title>`,
      `<meta name="description" content="${escapeHtml(description)}" />`,
      `<meta property="og:type" content="article" />`,
      `<meta property="og:site_name" content="Teknoloji Gündem" />`,
      `<meta property="og:title" content="${escapeHtml(news.title)}" />`,
      `<meta property="og:description" content="${escapeHtml(description)}" />`,
      `<meta property="og:url" content="${escapeHtml(pageUrl)}" />`,
    ];

    if (imageUrl) {
      headTags.push(
        `<meta property="og:image" content="${escapeHtml(imageUrl)}" />`,
      );
    }

    headTags.push(`<meta name="twitter:card" content="summary_large_image" />`);

    const headHtml = headTags.join('\n    ');

    return template.replace(/<title>.*<\/title>/, headHtml);
  }
}

function toAbsoluteImageUrl(
  imageUrl: string | null | undefined,
  appUrl: string,
): string | null | undefined {
  if (imageUrl?.startsWith('/')) {
    return `${appUrl}${imageUrl}`;
  }

  return imageUrl;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}
