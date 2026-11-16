import { Injectable } from '@nestjs/common';
import { readFile } from 'fs/promises';
import { join } from 'path';

import { NewsService } from './news.service';
import { toExcerpt } from './excerpt';

const TEMPLATE_PATH = join(process.cwd(), 'public', 'news-detail.html');

// /haber/:slug adresi için news-detail.html'i sunucuda hazırlar.
// Neden gerekli? WhatsApp, X, LinkedIn ve Google bir linki önizlerken
// sayfadaki JavaScript'i çalıştırmaz; sadece ilk gelen HTML'deki <meta>
// etiketlerine bakar. Bu yüzden başlık/özet/görsel etiketlerini burada,
// HTML tarayıcıya gitmeden önce yerleştiriyoruz.
@Injectable()
export class NewsPageService {
  constructor(private newsService: NewsService) {}

  async render(slug: string): Promise<string> {
    const template = await readFile(TEMPLATE_PATH, 'utf8');
    const news = await this.newsService.findPublishedBySlug(slug);

    // Haber yoksa veya yayında değilse sayfa olduğu gibi döner; sayfadaki
    // JavaScript "Haber bulunamadı" mesajını gösterir.
    if (!news) {
      return template;
    }

    const appUrl = process.env.APP_URL ?? 'http://localhost:3000';
    const description = toExcerpt(news.body, 160);
    const imageUrl = news.coverImageUrl?.startsWith('/')
      ? `${appUrl}${news.coverImageUrl}`
      : news.coverImageUrl;

    const headTags = [
      `<title>${escapeHtml(news.title)} · Teknoloji Gündem</title>`,
      `<meta name="description" content="${escapeHtml(description)}" />`,
      `<meta property="og:type" content="article" />`,
      `<meta property="og:site_name" content="Teknoloji Gündem" />`,
      `<meta property="og:title" content="${escapeHtml(news.title)}" />`,
      `<meta property="og:description" content="${escapeHtml(description)}" />`,
      `<meta property="og:url" content="${escapeHtml(`${appUrl}/haber/${slug}`)}" />`,
      imageUrl
        ? `<meta property="og:image" content="${escapeHtml(imageUrl)}" />`
        : '',
      `<meta name="twitter:card" content="summary_large_image" />`,
    ]
      .filter(Boolean)
      .join('\n    ');

    return template.replace(/<title>.*<\/title>/, headTags);
  }
}

// Haber başlığı kullanıcıdan geldiği için HTML'e yazmadan önce özel
// karakterleri kaçırıyoruz; aksi halde başlığa gömülen bir <script> çalışırdı.
function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}
