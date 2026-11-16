// Teknoloji Gündem — yerel geliştirme veritabanını demo verisiyle doldurur.
//
// Çalıştırmak için:
//   npm run seed
//
// Ne yapar:
//   1) Bağlı olduğu veritabanının "localhost" + "deneme_proje_new" olduğunu
//      doğrular (yanlışlıkla başka bir veritabanını silmeyi önlemek için).
//   2) Tüm tabloları temizler (TRUNCATE ... RESTART IDENTITY CASCADE).
//   3) Gerçek NestJS servislerini (UsersService, NewsService, LikesService,
//      CommentsService, SubscriptionsService) kullanarak demo veriyi oluşturur
//      — böylece bcrypt hash'leme, duplicate-email kontrolü, Like'ın tekil
//      (user, news) kısıtı gibi tüm iş kuralları otomatik olarak uygulanır.
//
// Bu script sadece LOKAL GELİŞTİRME veritabanı için tasarlanmıştır.

import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';

import { AppModule } from '../src/app.module';
import { UsersService } from '../src/users/users.service';
import { CategoriesService } from '../src/categories/categories.service';
import { NewsService } from '../src/news/news.service';
import { LikesService } from '../src/likes/likes.service';
import { CommentsService } from '../src/comments/comments.service';
import { SubscriptionsService } from '../src/subscriptions/subscriptions.service';
import { User } from '../src/users/entities/users.entity';
import { UserRole } from '../src/users/enums/user-role.enum';
import { UserSubscription } from '../src/subscriptions/entities/user-subscription.entity';
import { SubscriptionStatus } from '../src/subscriptions/enums/subscription-status.enum';

const DEMO_PASSWORD = 'Teknoloji2024!';

const CATEGORY_NAMES: string[] = [
  'Yapay Zeka',
  'Girişimler',
  'Yatırım & Exit',
  'Siber Güvenlik',
  'Ürün & İnovasyon',
  'Teknoloji Politikası',
];

// profileImageUrl: cinsiyete uygun, sadece yüzü gösteren (Unsplash'ın
// fit=facearea kırpmasıyla), ücretsiz lisanslı bir profil fotoğrafı.
interface DemoUserSeed {
  key: string;
  firstName: string;
  lastName: string;
  email: string;
  profileImageUrl: string;
}

const DEMO_USERS: DemoUserSeed[] = [
  {
    key: 'deniz',
    firstName: 'Deniz',
    lastName: 'Kaya',
    email: 'deniz.kaya@teknolojigundem.test',
    profileImageUrl:
      'https://images.unsplash.com/photo-1649433658557-54cf58577c68?fit=facearea&facepad=2.5&w=400&h=400&q=80',
  },
  {
    key: 'elif',
    firstName: 'Elif',
    lastName: 'Yıldız',
    email: 'elif.yildiz@teknolojigundem.test',
    profileImageUrl:
      'https://images.unsplash.com/photo-1564564295391-7f24f26f568b?fit=facearea&facepad=2.5&w=400&h=400&q=80',
  },
  {
    key: 'mert',
    firstName: 'Mert',
    lastName: 'Aydın',
    email: 'mert.aydin@teknolojigundem.test',
    profileImageUrl:
      'https://images.unsplash.com/photo-1667996113116-02fe641c5528?fit=facearea&facepad=2.5&w=400&h=400&q=80',
  },
  {
    key: 'sena',
    firstName: 'Sena',
    lastName: 'Kurt',
    email: 'sena.kurt@teknolojigundem.test',
    profileImageUrl:
      'https://images.unsplash.com/photo-1758518727888-ffa196002e59?fit=facearea&facepad=2.5&w=400&h=400&q=80',
  },
  {
    key: 'can',
    firstName: 'Can',
    lastName: 'Öztürk',
    email: 'can.ozturk@teknolojigundem.test',
    profileImageUrl:
      'https://images.unsplash.com/photo-1696603865152-74514c198a07?fit=facearea&facepad=2.5&w=400&h=400&q=80',
  },
  {
    key: 'ayse',
    firstName: 'Ayşe',
    lastName: 'Demir',
    email: 'ayse.demir@teknolojigundem.test',
    profileImageUrl:
      'https://images.unsplash.com/photo-1670301130983-d5e3fb519fe9?fit=facearea&facepad=2.5&w=400&h=400&q=80',
  },
];

// Hangi demo kullanıcı ADMIN olacak.
const ADMIN_KEY = 'ayse';
// Aktif premium üyeliği olacak kullanıcı.
const PREMIUM_KEY = 'mert';
// Süresi dolmuş (expired) bir üyelik örneği için kullanılacak kullanıcı.
const EXPIRED_PREMIUM_KEY = 'sena';

// index -> (category, author, premium?, kaç gün önce yayınlandı, başlık, içerik, etiketler?)
// coverImageUrl: her haberin konusuna uygun, ücretsiz (Unsplash License) bir
// kapak görseli — her haberde farklı bir görsel kullanılıyor (tekrar yok).
interface NewsSeed {
  category: string;
  author: string;
  isPremium: boolean;
  daysAgo: number;
  title: string;
  body: string;
  tags?: string[];
  coverImageUrl: string;
}

const NEWS_SEED: NewsSeed[] = [
  {
    category: 'Yapay Zeka',
    author: 'deniz',
    isPremium: false,
    daysAgo: 1,
    title:
      'Türkçe Dil Modelinde Yeni Bir Aşama: Daha Az Veriyle Daha İyi Sonuç',
    body: 'Yerli bir araştırma ekibi, Türkçe doğal dil işleme modelinde daha az eğitim verisiyle daha yüksek doğruluk elde ettiklerini duyurdu. Ekip, modelin özellikle müşteri hizmetleri ve belge özetleme senaryolarında test edildiğini belirtti. Çalışmanın açık kaynak olarak paylaşılması planlanıyor.',
    tags: ['LLM', 'Türkçe NLP'],
    coverImageUrl:
      'https://images.unsplash.com/photo-1675557009875-436f71457475?w=1200&q=80&auto=format&fit=crop',
  },
  {
    category: 'Yapay Zeka',
    author: 'elif',
    isPremium: false,
    daysAgo: 3,
    title: 'Yapay Zeka Destekli Tanı Sistemine Sağlık Sektöründen Yoğun İlgi',
    body: 'Bir sağlık teknolojisi şirketi, geliştirdiği görüntü analiz sistemiyle erken teşhis süreçlerini hızlandırdığını açıkladı. Sistem, pilot hastanelerde radyoloji uzmanlarına ikinci bir görüş sunacak şekilde konumlandırılıyor. Şirket, düzenleyici onay sürecinin devam ettiğini belirtti.',
    tags: ['Sağlık Teknolojisi', 'Yapay Zeka'],
    coverImageUrl:
      'https://images.unsplash.com/photo-1758691461973-553db5285280?w=1200&q=80&auto=format&fit=crop',
  },
  {
    category: 'Yapay Zeka',
    author: 'can',
    isPremium: false,
    daysAgo: 6,
    title: 'Yapay Zeka Ajanları Kurumsal Yazılımlara Entegre Ediliyor',
    body: 'Kurumsal yazılım sağlayıcıları, otomatik görev tamamlayan yapay zeka ajanlarını ürünlerine eklemeye başladı. Bu ajanlar, e-posta yanıtlama ve rapor hazırlama gibi tekrarlayan işleri insan müdahalesi olmadan tamamlayabiliyor. Uzmanlar, benimseme hızının önümüzdeki yıl artacağını öngörüyor.',
    coverImageUrl:
      'https://images.unsplash.com/photo-1762328862557-e0a36587cd3c?w=1200&q=80&auto=format&fit=crop',
  },
  {
    category: 'Yapay Zeka',
    author: 'deniz',
    isPremium: true,
    daysAgo: 9,
    title: 'Büyük Dil Modeli Eğitiminde Enerji Maliyeti Tartışması Büyüyor',
    body: 'Büyük dil modellerinin eğitiminde harcanan enerji miktarı, sektörde sürdürülebilirlik tartışmalarını yeniden gündeme getirdi. Bazı şirketler, daha küçük ve verimli modellere yönelerek maliyeti düşürmeyi hedefliyor. Analistler, bu yönelimin önümüzdeki dönemde yaygınlaşacağını değerlendiriyor.',
    tags: ['LLM', 'Sürdürülebilirlik'],
    coverImageUrl:
      'https://images.unsplash.com/photo-1668196469420-5947dc8236e3?w=1200&q=80&auto=format&fit=crop',
  },
  {
    category: 'Yapay Zeka',
    author: 'sena',
    isPremium: false,
    daysAgo: 14,
    title: 'Üretken Yapay Zeka Araçları Küçük İşletmelerde Yaygınlaşıyor',
    body: 'Küçük ve orta ölçekli işletmeler, içerik üretimi ve müşteri desteğinde üretken yapay zeka araçlarını giderek daha fazla kullanıyor. Kullanıcılar, bu araçların özellikle zaman tasarrufu sağladığını belirtiyor. Sektör temsilcileri, fiyatlandırma modellerinin daha esnek hale geldiğini aktardı.',
    tags: ['Üretken Yapay Zeka', 'KOBİ'],
    coverImageUrl:
      'https://images.unsplash.com/photo-1684327596702-6bbbe1422375?w=1200&q=80&auto=format&fit=crop',
  },

  {
    category: 'Girişimler',
    author: 'can',
    isPremium: false,
    daysAgo: 0,
    title: 'Erken Aşama Girişimlere Yönelik Yeni Hızlandırma Programı Başladı',
    body: 'Bir girişim hızlandırma programı, erken aşamadaki teknoloji girişimlerine mentorluk ve ofis desteği sunmaya başladığını duyurdu. Program kapsamında seçilen girişimler, üç aylık yoğun bir danışmanlık sürecinden geçecek. Başvuruların önümüzdeki ay sonuçlanması bekleniyor.',
    coverImageUrl:
      'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=1200&q=80&auto=format&fit=crop',
  },
  {
    category: 'Girişimler',
    author: 'can',
    isPremium: false,
    daysAgo: 2,
    title: 'Girişimcilik Ekosisteminde Kadın Kurucu Sayısı Artıyor',
    body: 'Son bir yıllık verilere göre, teknoloji girişimlerinde kadın kurucu oranında belirgin bir artış gözlendi. Ekosistem temsilcileri, bu artışın mentorluk programlarının etkisiyle ilişkili olabileceğini değerlendirdi. Yeni destek programlarının bu eğilimi güçlendirmesi hedefleniyor.',
    coverImageUrl:
      'https://images.unsplash.com/photo-1758876017801-f5a892ee460a?w=1200&q=80&auto=format&fit=crop',
  },
  {
    category: 'Girişimler',
    author: 'elif',
    isPremium: false,
    daysAgo: 4,
    title: 'Girişimler Arası İş Birliği Modelleri Yaygınlaşıyor',
    body: 'Farklı alanlarda faaliyet gösteren girişimler, ürünlerini birbirine entegre ederek ortak müşteri tabanına ulaşmayı hedefliyor. Bu tür iş birlikleri, özellikle pazarlama maliyetlerini paylaşma açısından avantaj sağlıyor. Uzmanlar, modelin büyüme aşamasındaki girişimler için cazip olduğunu belirtiyor.',
    coverImageUrl:
      'https://images.unsplash.com/photo-1549923746-c502d488b3ea?w=1200&q=80&auto=format&fit=crop',
  },
  {
    category: 'Girişimler',
    author: 'mert',
    isPremium: true,
    daysAgo: 7,
    title: 'Bir Girişim, Seri A Turunda Beklenenin Üzerinde Yatırım Aldı',
    body: 'Erken aşama bir teknoloji girişimi, Seri A yatırım turunda hedeflediği rakamın üzerinde bir finansman sağladığını duyurdu. Kurucu ekip, yatırımın büyük kısmını ürün geliştirme ve yeni pazarlara açılma için kullanacaklarını belirtti. Turda yerli ve yabancı yatırımcılar yer aldı.',
    tags: ['Seri A', 'Yatırım'],
    coverImageUrl:
      'https://images.unsplash.com/photo-1758519289022-5f9dea0d8cdc?w=1200&q=80&auto=format&fit=crop',
  },
  {
    category: 'Girişimler',
    author: 'deniz',
    isPremium: false,
    daysAgo: 11,
    title: 'Girişim Vize Programına Başvurular Yeniden Açıldı',
    body: 'Yurt dışında büyümeyi hedefleyen girişimciler için düzenlenen vize destek programına başvurular yeniden açıldı. Program, seçilen girişimcilere danışmanlık ve başvuru sürecinde rehberlik sağlıyor. Geçen dönem başvuranların büyük kısmının süreci başarıyla tamamladığı belirtildi.',
    coverImageUrl:
      'https://images.unsplash.com/photo-1463974410942-a86f10912495?w=1200&q=80&auto=format&fit=crop',
  },

  {
    category: 'Yatırım & Exit',
    author: 'mert',
    isPremium: false,
    daysAgo: 1,
    title: 'Teknoloji Girişimlerine Yönelik Fon Büyüklüğü Yeni Rekor Kırdı',
    body: 'Bölgedeki teknoloji girişimlerine ayrılan toplam yatırım fonu büyüklüğü, önceki yılın rakamlarını geride bıraktı. Yatırımcılar, özellikle yapay zeka ve finansal teknoloji alanındaki girişimlere ilgisini artırdı. Analistler, bu eğilimin yıl sonuna kadar süreceğini öngörüyor.',
    coverImageUrl:
      'https://images.unsplash.com/photo-1758519289013-9442fb2aeac6?w=1200&q=80&auto=format&fit=crop',
  },
  {
    category: 'Yatırım & Exit',
    author: 'sena',
    isPremium: true,
    daysAgo: 5,
    title: 'Bir Teknoloji Şirketi Küresel Oyuncuya Satıldı',
    body: 'Yerli bir teknoloji şirketi, uluslararası bir oyuncu tarafından satın alındığını duyurdu. Anlaşma detayları açıklanmadı ancak kurucu ekibin şirkette görevine devam edeceği belirtildi. Sektör temsilcileri, bu satışın bölgedeki exit hareketliliğini artırabileceğini değerlendirdi.',
    tags: ['Exit', 'Birleşme ve Satın Alma'],
    coverImageUrl:
      'https://images.unsplash.com/photo-1758518731462-d091b0b4ed0d?w=1200&q=80&auto=format&fit=crop',
  },
  {
    category: 'Yatırım & Exit',
    author: 'elif',
    isPremium: false,
    daysAgo: 8,
    title: 'Melek Yatırımcı Ağı Yeni Üyelerle Genişliyor',
    body: 'Bir melek yatırımcı ağı, erken aşama girişimlere kaynak aktarmak amacıyla yeni üyelerle genişlediğini açıkladı. Ağ, özellikle ilk yatırımını yapacak girişimcilere mentorluk desteği de sunuyor. Üyeler arasında deneyimli teknoloji yöneticileri de bulunuyor.',
    coverImageUrl:
      'https://images.unsplash.com/photo-1758518727613-00192aed759b?w=1200&q=80&auto=format&fit=crop',
  },
  {
    category: 'Yatırım & Exit',
    author: 'can',
    isPremium: false,
    daysAgo: 16,
    title: 'Risk Sermayesi Fonları Erken Aşamaya Ağırlık Veriyor',
    body: 'Risk sermayesi fonları, son dönemde erken aşama girişimlere ayırdıkları payı artırdı. Fon yöneticileri, bu değişimin uzun vadeli büyüme potansiyeli taşıyan ekiplere odaklanma isteğinden kaynaklandığını belirtti. Girişimciler, bu eğilimi olumlu karşıladıklarını ifade etti.',
    tags: ['Risk Sermayesi', 'Yatırım'],
    coverImageUrl:
      'https://images.unsplash.com/photo-1726056652663-8f1e42b2fc95?w=1200&q=80&auto=format&fit=crop',
  },

  {
    category: 'Siber Güvenlik',
    author: 'deniz',
    isPremium: false,
    daysAgo: 2,
    title: 'Kurumsal Veri Güvenliğinde Yeni Standartlar Konuşuluyor',
    body: 'Siber güvenlik uzmanları, kurumsal veri koruma standartlarının güncellenmesi gerektiğini vurguladı. Özellikle uzaktan çalışma modellerinin yaygınlaşmasıyla birlikte yeni risk alanları ortaya çıktığı belirtildi. Şirketlere, çalışan farkındalık eğitimlerini artırmaları öneriliyor.',
    coverImageUrl:
      'https://images.unsplash.com/photo-1642783327432-d269921e0f20?w=1200&q=80&auto=format&fit=crop',
  },
  {
    category: 'Siber Güvenlik',
    author: 'ayse',
    isPremium: false,
    daysAgo: 6,
    title:
      'Küçük İşletmeler Siber Saldırılara Karşı Daha Dirençli Hale Geliyor',
    body: 'Küçük ve orta ölçekli işletmeler, temel siber güvenlik önlemlerini artırarak saldırılara karşı direncini yükseltiyor. Uzmanlar, düzenli yedekleme ve çok faktörlü kimlik doğrulamanın en etkili yöntemler arasında olduğunu belirtti. Destek programlarının bu alandaki farkındalığı artırdığı gözlendi.',
    coverImageUrl:
      'https://images.unsplash.com/photo-1742836531258-052ce894f42e?w=1200&q=80&auto=format&fit=crop',
  },
  {
    category: 'Siber Güvenlik',
    author: 'sena',
    isPremium: true,
    daysAgo: 10,
    title: 'Büyük Ölçekli Veri İhlali Sektörde Alarm Oluşturdu',
    body: 'Bir teknoloji şirketinde yaşanan veri ihlali, sektörde güvenlik önlemlerinin yeniden gözden geçirilmesine neden oldu. Şirket, etkilenen kullanıcıları bilgilendirdiğini ve ek güvenlik katmanları eklediğini açıkladı. Uzmanlar, benzer olayların önlenmesi için düzenli denetimlerin önemine dikkat çekti.',
    tags: ['Veri İhlali', 'Siber Güvenlik'],
    coverImageUrl:
      'https://images.unsplash.com/flagged/photo-1560854351-80d479959a1f?w=1200&q=80&auto=format&fit=crop',
  },
  {
    category: 'Siber Güvenlik',
    author: 'elif',
    isPremium: false,
    daysAgo: 19,
    title: 'Siber Güvenlik Alanında Nitelikli İşgücü Açığı Büyüyor',
    body: 'Sektör raporlarına göre, siber güvenlik alanında nitelikli işgücü açığı büyümeye devam ediyor. Şirketler, bu açığı kapatmak için iç eğitim programlarına yatırım yapıyor. Üniversitelerin ilgili bölümlerdeki kontenjanları artırması da gündemde.',
    coverImageUrl:
      'https://images.unsplash.com/photo-1705579609949-f4a73c9eee4f?w=1200&q=80&auto=format&fit=crop',
  },

  {
    category: 'Ürün & İnovasyon',
    author: 'can',
    isPremium: false,
    daysAgo: 3,
    title:
      'Kullanıcı Deneyimi Tasarımında Yapay Zeka Destekli Araçlar Yükselişte',
    body: 'Ürün tasarım ekipleri, kullanıcı deneyimi süreçlerinde yapay zeka destekli prototipleme araçlarını giderek daha fazla tercih ediyor. Bu araçlar, tasarım sürecini hızlandırırken test aşamasında da zaman tasarrufu sağlıyor. Tasarımcılar, araçların yaratıcı sürece engel olmadığını vurguluyor.',
    coverImageUrl:
      'https://images.unsplash.com/photo-1587355760421-b9de3226a046?w=1200&q=80&auto=format&fit=crop',
  },
  {
    category: 'Ürün & İnovasyon',
    author: 'mert',
    isPremium: false,
    daysAgo: 5,
    title:
      'Ürün Geliştirme Ekiplerinde Çevik Metodolojiler Yeniden Şekilleniyor',
    body: 'Teknoloji şirketleri, ürün geliştirme süreçlerinde çevik metodolojileri uzaktan çalışma düzenine göre yeniden yapılandırıyor. Ekipler, kısa döngülü geri bildirim mekanizmalarının verimliliği artırdığını belirtiyor. Yöneticiler, bu modelin kalıcı hale gelebileceğini değerlendiriyor.',
    coverImageUrl:
      'https://images.unsplash.com/photo-1766074903112-79661da9ab45?w=1200&q=80&auto=format&fit=crop',
  },
  {
    category: 'Ürün & İnovasyon',
    author: 'deniz',
    isPremium: false,
    daysAgo: 12,
    title: 'Donanım Girişimleri Yazılım Odaklı İş Modellerine Yöneliyor',
    body: 'Donanım üreten girişimler, gelir modellerini çeşitlendirmek amacıyla yazılım ve abonelik tabanlı hizmetlere yöneliyor. Bu yaklaşım, tek seferlik satış yerine sürekli gelir akışı yaratmayı hedefliyor. Yatırımcılar, bu tür hibrit modelleri olumlu değerlendiriyor.',
    coverImageUrl:
      'https://images.unsplash.com/photo-1723622555972-37af178c623a?w=1200&q=80&auto=format&fit=crop',
  },
  {
    category: 'Ürün & İnovasyon',
    author: 'elif',
    isPremium: true,
    daysAgo: 21,
    title:
      'Yeni Nesil Ürün Analitiği Araçları Karar Alma Sürecini Hızlandırıyor',
    body: 'Ürün ekipleri, kullanıcı davranışını gerçek zamanlı analiz eden yeni nesil araçlarla karar alma süreçlerini hızlandırıyor. Bu araçlar, özellik önceliklendirmede veri odaklı bir yaklaşım sunuyor. Şirketler, araçların entegrasyon sürecinin kısa sürdüğünü belirtiyor.',
    tags: ['Ürün Analitiği', 'Veri Odaklı Karar'],
    coverImageUrl:
      'https://images.unsplash.com/photo-1686061592689-312bbfb5c055?w=1200&q=80&auto=format&fit=crop',
  },

  {
    category: 'Teknoloji Politikası',
    author: 'sena',
    isPremium: false,
    daysAgo: 1,
    title: 'Yapay Zeka Düzenlemelerine İlişkin Yeni Taslak Paylaşıldı',
    body: 'Yetkililer, yapay zeka uygulamalarının şeffaflık ve hesap verebilirlik ilkelerini kapsayan yeni bir düzenleme taslağı paylaştı. Taslak, özellikle yüksek riskli uygulamalar için ek denetim mekanizmaları öngörüyor. Sektör temsilcileri, düzenlemenin inovasyonu engellememesi gerektiğini vurguladı.',
    tags: ['Regülasyon', 'Yapay Zeka'],
    coverImageUrl:
      'https://images.unsplash.com/photo-1664575262619-b28fef7a40a4?w=1200&q=80&auto=format&fit=crop',
  },
  {
    category: 'Teknoloji Politikası',
    author: 'ayse',
    isPremium: true,
    daysAgo: 4,
    title:
      'Veri Yerelleştirme Tartışmaları Teknoloji Şirketlerini Yakından İlgilendiriyor',
    body: 'Veri yerelleştirme gereklilikleri, uluslararası teknoloji şirketlerinin operasyon maliyetlerini doğrudan etkiliyor. Şirketler, yerel veri merkezi yatırımlarını artırarak uyum sağlamaya çalışıyor. Politika yapıcılar, düzenlemenin veri güvenliğini artırmayı hedeflediğini belirtiyor.',
    coverImageUrl:
      'https://images.unsplash.com/photo-1744868562210-fffb7fa882d9?w=1200&q=80&auto=format&fit=crop',
  },
  {
    category: 'Teknoloji Politikası',
    author: 'can',
    isPremium: false,
    daysAgo: 15,
    title: 'Dijital Okuryazarlık Programları Kamu Kurumlarına Yayılıyor',
    body: 'Kamu kurumları, çalışanlarına yönelik dijital okuryazarlık ve temel yapay zeka eğitimi programlarını genişletiyor. Programlar, kurumsal verimliliği artırmanın yanı sıra dijital dönüşüm sürecini hızlandırmayı hedefliyor. Katılımcılardan alınan geri bildirimler olumlu olarak değerlendiriliyor.',
    coverImageUrl:
      'https://images.unsplash.com/photo-1745556380300-f9a6dd5854da?w=1200&q=80&auto=format&fit=crop',
  },
];

// Her kayıt hangi haberi ve hangi kullanıcıları kullanacağını açıkça söyler.
// Obje dizisi, Record + Object.entries + Number dönüşümünden daha kolay okunur.
interface LikeSeed {
  newsIndex: number;
  userKeys: string[];
}

const LIKES_SEED: LikeSeed[] = [
  { newsIndex: 5, userKeys: ['deniz', 'elif', 'mert', 'sena', 'can', 'ayse'] },
  { newsIndex: 10, userKeys: ['deniz', 'elif', 'mert', 'sena'] },
  { newsIndex: 18, userKeys: ['elif', 'can', 'ayse'] },
  { newsIndex: 1, userKeys: ['deniz', 'mert'] },
  { newsIndex: 7, userKeys: ['can', 'sena'] },
  { newsIndex: 14, userKeys: ['ayse'] },
  { newsIndex: 22, userKeys: ['deniz'] },
];

interface CommentSeedGroup {
  newsIndex: number;
  comments: Array<{ author: string; content: string }>;
}

const COMMENTS_SEED: CommentSeedGroup[] = [
  {
    newsIndex: 5,
    comments: [
      {
        author: 'elif',
        content: 'Böyle programlar erken aşama ekipler için çok değerli.',
      },
      { author: 'can', content: 'Başvuru sürecini nasıl takip edebiliriz?' },
    ],
  },
  {
    newsIndex: 10,
    comments: [
      { author: 'sena', content: 'Bu rakamlar ekosistem için umut verici.' },
    ],
  },
  {
    newsIndex: 18,
    comments: [
      {
        author: 'deniz',
        content: 'Ekibimizde de bu araçları denemeye başladık.',
      },
      { author: 'mert', content: 'Tasarım sürecini gerçekten hızlandırıyor.' },
    ],
  },
  {
    newsIndex: 1,
    comments: [
      {
        author: 'can',
        content: 'Sağlık alanında bu tür uygulamalar hayat kurtarabilir.',
      },
    ],
  },
  {
    newsIndex: 7,
    comments: [
      {
        author: 'ayse',
        content: 'İş birliği modelleri maliyetleri düşürmede etkili.',
      },
    ],
  },
  {
    newsIndex: 19,
    comments: [
      {
        author: 'elif',
        content: 'Kısa döngüler bizim ekipte de fark yarattı.',
      },
    ],
  },
  {
    newsIndex: 22,
    comments: [
      { author: 'sena', content: 'Dengeli bir düzenleme olması önemli.' },
      {
        author: 'deniz',
        content: 'İnovasyonu engellememesi gerçekten kritik.',
      },
    ],
  },
  {
    newsIndex: 24,
    comments: [
      {
        author: 'can',
        content: 'Kamu kurumlarında bu tür eğitimler çok gerekliydi.',
      },
    ],
  },
  {
    newsIndex: 14,
    comments: [
      {
        author: 'mert',
        content: 'Güvenlik standartlarının güncellenmesi şarttı.',
      },
    ],
  },
];

// index -> okuyan kullanıcı key'leri (tekrarlı girişler viewCount'u artırır).
// Premium haberlerde (3, 8, 11, 16, 21, 23) sadece aktif premium üyeliği olan
// 'mert' kullanılıyor — aksi halde NewsService 403 fırlatır.
interface ReadSeed {
  newsIndex: number;
  userKeys: string[];
}

const READS_SEED: ReadSeed[] = [
  { newsIndex: 0, userKeys: ['deniz'] },
  { newsIndex: 1, userKeys: ['deniz', 'mert', 'elif'] },
  { newsIndex: 2, userKeys: ['elif'] },
  { newsIndex: 3, userKeys: ['mert', 'mert'] },
  { newsIndex: 4, userKeys: ['can'] },
  {
    newsIndex: 5,
    userKeys: [
      'deniz',
      'elif',
      'mert',
      'sena',
      'can',
      'ayse',
      'deniz',
      'elif',
      'mert',
    ],
  },
  { newsIndex: 6, userKeys: ['mert'] },
  { newsIndex: 7, userKeys: ['can', 'sena'] },
  { newsIndex: 8, userKeys: ['mert'] },
  { newsIndex: 9, userKeys: ['sena'] },
  { newsIndex: 10, userKeys: ['deniz', 'elif', 'mert', 'sena', 'can'] },
  { newsIndex: 11, userKeys: ['mert', 'mert', 'mert'] },
  { newsIndex: 12, userKeys: ['ayse'] },
  { newsIndex: 13, userKeys: ['deniz'] },
  { newsIndex: 14, userKeys: ['mert', 'ayse'] },
  { newsIndex: 15, userKeys: ['elif'] },
  { newsIndex: 16, userKeys: ['mert'] },
  { newsIndex: 17, userKeys: ['can'] },
  { newsIndex: 18, userKeys: ['elif', 'can', 'ayse', 'deniz'] },
  { newsIndex: 19, userKeys: ['elif', 'deniz'] },
  { newsIndex: 20, userKeys: ['mert'] },
  { newsIndex: 21, userKeys: ['mert'] },
  { newsIndex: 22, userKeys: ['sena', 'deniz'] },
  { newsIndex: 23, userKeys: ['mert', 'mert'] },
  { newsIndex: 24, userKeys: ['can', 'elif'] },
];

async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
  });

  const dataSource = app.get(DataSource);

  // 1) Güvenlik kontrolü — yanlış bir veritabanını temizlemeyi önler.
  // Lokal "deneme_proje_new" DIŞINDA bir veritabanına (örn. Neon) kasıtlı
  // olarak seed atmak istiyorsan, SEED_CONFIRM=yes ortam değişkenini
  // ayarlayıp tekrar çalıştırman gerekir — yanlışlıkla çalıştırmayı önler.
  const options = dataSource.options as { host?: string; database?: string };
  const isKnownLocalDatabase =
    options.host === 'localhost' && options.database === 'deneme_proje_new';

  if (!isKnownLocalDatabase && process.env.SEED_CONFIRM !== 'yes') {
    throw new Error(
      `Beklenmeyen veritabanı bağlantısı (host=${options.host}, database=${options.database}). ` +
        'Bu, lokal geliştirme veritabanı değil. Buraya kasıtlı olarak seed atmak istiyorsan, ' +
        'SEED_CONFIRM=yes ortam değişkeniyle tekrar çalıştır.',
    );
  }

  console.log(
    `Bağlı veritabanı: ${options.host}/${options.database}${isKnownLocalDatabase ? ' (lokal geliştirme)' : ' (SEED_CONFIRM ile onaylandı)'} — devam ediliyor.`,
  );

  // 2) Mevcut veriyi temizle (şema/tablolar silinmiyor, sadece satırlar).
  const tables = [
    'auth_activities',
    'payments',
    'user_subscriptions',
    'user_actions',
    'likes',
    'comments',
    'news_tags',
    'tags',
    'news',
    'subscription_plans',
    'categories',
    'users',
    'images',
  ];
  console.log(`Temizlenecek tablolar: ${tables.join(', ')}`);
  await dataSource.query(
    `TRUNCATE TABLE ${tables.join(', ')} RESTART IDENTITY CASCADE;`,
  );

  const usersService = app.get(UsersService);
  const categoriesService = app.get(CategoriesService);
  const newsService = app.get(NewsService);
  const likesService = app.get(LikesService);
  const commentsService = app.get(CommentsService);
  const subscriptionsService = app.get(SubscriptionsService);
  const userRepository = dataSource.getRepository(User);
  const userSubscriptionRepository = dataSource.getRepository(UserSubscription);

  // 3) Kategoriler
  const categoriesByName = new Map<string, number>();
  for (const name of CATEGORY_NAMES) {
    const category = await categoriesService.create({ name });
    categoriesByName.set(name, category.id);
  }
  console.log(`${categoriesByName.size} kategori oluşturuldu.`);

  // 4) Kullanıcılar
  const usersByKey = new Map<string, { id: number; email: string }>();
  for (const demoUser of DEMO_USERS) {
    const created = await usersService.create({
      firstName: demoUser.firstName,
      lastName: demoUser.lastName,
      email: demoUser.email,
      password: DEMO_PASSWORD,
    });
    await usersService.setProfileImageUrl(
      created.id,
      demoUser.profileImageUrl,
      created.id,
      UserRole.USER,
    );
    usersByKey.set(demoUser.key, {
      id: created.id,
      email: demoUser.email,
    });
  }
  console.log(`${usersByKey.size} kullanıcı oluşturuldu.`);

  // ADMIN_KEY kullanıcısını yönetici yap (register endpoint'i role almıyor,
  // tıpkı production'da olduğu gibi admin ataması doğrudan veritabanında yapılıyor).
  const adminUser = usersByKey.get(ADMIN_KEY);
  if (!adminUser) {
    throw new Error(`Admin olarak atanacak kullanıcı bulunamadı: ${ADMIN_KEY}`);
  }
  await userRepository.update({ id: adminUser.id }, { role: UserRole.ADMIN });
  console.log(`${ADMIN_KEY} kullanıcısı ADMIN yapıldı.`);

  // 5) Haberler
  const newsRecords: { id: number; daysAgo: number }[] = [];
  for (const item of NEWS_SEED) {
    const author = usersByKey.get(item.author);
    const categoryId = categoriesByName.get(item.category);
    if (!author || !categoryId) {
      throw new Error(`Haber için eksik referans: ${item.title}`);
    }

    const news = await newsService.create(
      {
        title: item.title,
        body: item.body,
        categoryId,
        isPremium: item.isPremium,
        tagNames: item.tags,
      },
      author.id,
      UserRole.USER,
    );

    await newsService.setCoverImageUrl(
      news.id,
      item.coverImageUrl,
      author.id,
      UserRole.USER,
    );

    // Yazar admin olmadığı için haber "onay bekliyor" durumunda oluşur;
    // demo verisi yayında görünsün diye editör onayını burada veriyoruz.
    await newsService.publish(news.id);

    newsRecords.push({ id: news.id, daysAgo: item.daysAgo });
  }
  console.log(`${newsRecords.length} haber oluşturuldu.`);

  // createdAt'i geriye tarihleyerek pagination/sort/filter için gerçekçi
  // bir dağılım oluştur (@CreateDateColumn insert anında "now()" yazdığı için
  // bu, ayrı bir UPDATE adımı olarak yapılıyor).
  for (const record of newsRecords) {
    await dataSource.query(
      `UPDATE news SET "createdAt" = NOW() - ($1 * INTERVAL '1 day') WHERE id = $2`,
      [record.daysAgo, record.id],
    );
  }

  // 6) Premium planlar + abonelikler
  const monthlyPlan = await subscriptionsService.createPlan({
    name: 'Aylık Premium',
    price: 49.9,
    durationInDays: 30,
  });
  const yearlyPlan = await subscriptionsService.createPlan({
    name: 'Yıllık Premium',
    price: 449.9,
    durationInDays: 365,
  });
  console.log('2 premium plan oluşturuldu: Aylık Premium, Yıllık Premium.');

  const premiumUser = usersByKey.get(PREMIUM_KEY);
  if (!premiumUser) {
    throw new Error(`Premium üye olacak kullanıcı bulunamadı: ${PREMIUM_KEY}`);
  }
  await subscriptionsService.purchasePlan(premiumUser.id, yearlyPlan.id);
  console.log(
    `${PREMIUM_KEY} kullanıcısı için aktif premium üyelik oluşturuldu (Yıllık Premium).`,
  );

  const expiredUser = usersByKey.get(EXPIRED_PREMIUM_KEY);
  if (!expiredUser) {
    throw new Error(
      `Süresi dolmuş üyelik örneği için kullanıcı bulunamadı: ${EXPIRED_PREMIUM_KEY}`,
    );
  }
  await subscriptionsService.purchasePlan(expiredUser.id, monthlyPlan.id);
  const expiredSubscription = await userSubscriptionRepository.findOne({
    where: { user: { id: expiredUser.id } },
    order: { createdAt: 'DESC' },
  });
  if (expiredSubscription) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 60);
    const endDate = new Date();
    endDate.setDate(endDate.getDate() - 30);
    expiredSubscription.status = SubscriptionStatus.EXPIRED;
    expiredSubscription.startDate = startDate;
    expiredSubscription.endDate = endDate;
    await userSubscriptionRepository.save(expiredSubscription);
  }
  console.log(
    `${EXPIRED_PREMIUM_KEY} kullanıcısı için süresi dolmuş bir üyelik örneği oluşturuldu.`,
  );

  // 7) Beğeniler
  let likeCount = 0;
  for (const likeSeed of LIKES_SEED) {
    const news = newsRecords[likeSeed.newsIndex];
    for (const likerKey of likeSeed.userKeys) {
      const liker = usersByKey.get(likerKey);
      if (!liker) {
        continue;
      }
      await likesService.like(news.id, liker.id);
      likeCount += 1;
    }
  }
  console.log(`${likeCount} beğeni oluşturuldu.`);

  // 8) Yorumlar
  let commentCount = 0;
  for (const commentGroup of COMMENTS_SEED) {
    const news = newsRecords[commentGroup.newsIndex];
    for (const commentSeed of commentGroup.comments) {
      const author = usersByKey.get(commentSeed.author);
      if (!author) {
        continue;
      }
      await commentsService.create(news.id, author.id, {
        content: commentSeed.content,
      });
      commentCount += 1;
    }
  }
  console.log(`${commentCount} yorum oluşturuldu.`);

  // 9) Okunma (READ) kayıtları — viewCount dağılımı için.
  let readCount = 0;
  for (const readSeed of READS_SEED) {
    const news = newsRecords[readSeed.newsIndex];
    for (const readerKey of readSeed.userKeys) {
      const reader = usersByKey.get(readerKey);
      if (!reader) {
        continue;
      }
      await newsService.findOneForReader(news.id, {
        userId: reader.id,
        email: reader.email,
        role: UserRole.USER,
      });
      readCount += 1;
    }
  }
  console.log(`${readCount} okunma (READ) kaydı oluşturuldu.`);

  console.log('\nSeed tamamlandı.');

  await app.close();
}

main().catch((error) => {
  console.error('Seed başarısız oldu:', error);
  process.exit(1);
});
