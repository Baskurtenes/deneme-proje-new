# STUDY_PLAN — 5 gün, 19 saat (seviye: 1/10)

> **Hedef:** Büyük bir NestJS projesini açınca kaybolmamak. Bir isteğin hangi dosyalardan geçtiğini kendin takip edebilmek. Temel kavramları "ne, hangi problemi çözüyor, bu projede neden böyle" diye anlatabilmek. Bilmediğin yerde "bilmiyorum, şuraya bakarım" diyebilmek.
>
> **Kural:** Derinlik genişlikten önce gelir. 5 konuyu gerçekten anlamak, 15 konuyu ezberlemekten iyidir.

## Öncelik haritası

| Seviye | Konular |
|---|---|
| **Derin** (her adımı anlatabilmelisin) | (1) İsteğin yolu + DI + DTO/validation · (2) Entity ilişkileri · (3) Repository metotları · (4) Auth zinciri · (5) Haber akışı ve sahiplik |
| **Orta** (akışı ve tabloları anlatabilmelisin) | Premium abonelik · Liste/sayfalama/arama · Beğeni/yorum |
| **Yüzeysel** (ne yapar, hangi dosya) | Görseller · Mail · Döviz · `/haber/:slug` sayfası · Swagger · İstek sınırı · En çok okunanlar / admin istatistik (QueryBuilder) · Etiketler |

## Günlük tablo

| Gün | Süre | Ön koşul mini dersi | İş 1 | İş 2 | İş 3 |
|---|---|---|---|---|---|
| 1 | 2 sa | HTTP, class, decorator, async/await (45 dk) | İsteğin yolu + DI (45 dk) | DTO + validation (30 dk) | — |
| 2 | 2 sa | SQL: tablo, PK, FK, JOIN (40 dk) | ManyToOne / OneToMany, FK nerede (50 dk) | ManyToMany + `@Unique` / CASCADE (30 dk) | — |
| 3 | 5 sa | Arrow function, destructuring, generic, `Promise<T>` (30 dk) | Repository metotları (2 sa) | Şifre hash + login + JWT (2 sa 30 dk) | — |
| 4 | 5 sa | Authorization header, 401/403, metadata (20 dk) | Guard ve decorator zinciri (1 sa 40 dk) | Haber akışı + sahiplik + onay + premium (2 sa) | **İlk prova** (1 sa) |
| 5 | 5 sa | — | Tam mentor provası (2 sa 15 dk) | Eksik kapatma + yüzeysel tur (1 sa 45 dk) | 2 dk proje anlatımı + son prova (1 sa) |

---

## Hazırlık (Gün 1'den önce, 10 dk)

1. Docker Desktop'ı aç: `open -a Docker` → `docker start postgres`
2. Çalışma branch'i: `git checkout main && git pull && git checkout -b study-mode`
3. Sunucu: `npm run start:dev` (değişiklikleri anında görürsün)
4. Postman'de bir environment: `baseUrl = http://localhost:3000`
5. Kullanıcılar: normal kullanıcı `deniz.kaya@teknolojigundem.test`, admin `ayse.demir@teknolojigundem.test`; şifre `scripts/seed.ts` içindeki `DEMO_PASSWORD`. Lokal veritabanı boşsa `npm run seed` (dikkat: **lokal** tabloları sıfırlar).
6. Veritabanına bakmak için: `docker exec -it postgres psql -U postgres -d deneme_proje_new`

**Bozma deneyleri kuralı:** sadece `study-mode` branch'inde. Deneyden sonra `git restore <dosya>` ile geri al. **Asla commit etme.**

---

## Gün 1 — 2 saat · İsteğin yolu, DI, DTO

### Ön koşul mini dersi (45 dk)
| Parça | Süre | Ne öğreneceksin |
|---|---|---|
| HTTP | 15 dk | İstek = method (GET/POST/PATCH/DELETE) + URL + header + body. Cevap = status kodu + body. 200/201/400/401/403/404/409/500 ne demek. |
| class ve constructor | 10 dk | `class Kedi { constructor(private isim: string) {} }` — nesne kalıbı, `this`, `private` |
| decorator | 10 dk | `@Get()` gibi `@` ile başlayan şey: bir sınıfa/metoda **etiket yapıştırır**, Nest bu etiketi okuyup davranır |
| async/await + Promise | 10 dk | Veritabanı cevabı hemen gelmez; `await` "cevap gelene kadar bekle" demek, `Promise` "ileride gelecek değer" |

### İş 1 — İsteğin yolu + DI (45 dk) · DERİN
- **Hedef:** "`GET /categories` gelince hangi dosyalar hangi sırayla çalışır?" sorusunu cevaplayabilmek. Constructor'daki servis/repository'yi kimin oluşturduğunu (DI) söyleyebilmek.
- **Ön koşul:** class, decorator.
- **Dosyalar (sırayla):**
  - `src/main.ts:8-37` — uygulamanın başladığı yer
  - `src/app.module.ts:22-66` — tüm modüllerin listesi, veritabanı bağlantısı (`:24-37`)
  - `src/categories/categories.module.ts:9-14` — modülün parçaları
  - `src/categories/categories.controller.ts:25-33` — `@Controller('categories')` + `@Get()`
  - `src/categories/categories.service.ts:14-26` — `@Injectable`, constructor'da repository, `find`
- **Postman:** `GET {{baseUrl}}/categories`
- **Boz-gör:** `src/categories/categories.module.ts:10` içinde `forFeature([Category, NewsArticle])` listesinden `Category`'yi sil → terminalde uygulama açılırken hangi hata çıkıyor? (Nest, `CategoriesService`'e repository veremiyor.) `git restore` ile geri al.
- **Cümle kalıbı:** "İstek önce ___'a gelir, o işi ___'a devreder, o da ___ ile veritabanına gider. Bu nesneleri ben `new` ile oluşturmuyorum, ___ benim yerime oluşturup constructor'a veriyor; buna ___ denir."

### İş 2 — DTO + validation (30 dk) · DERİN
- **Hedef:** DTO'nun ne olduğunu ve hatalı bir body'nin controller'a hiç ulaşmadan nasıl 400 aldığını anlatabilmek.
- **Ön koşul:** decorator, HTTP 400.
- **Dosyalar:**
  - `src/users/dto/create-user.dto.ts:3-21` — `@IsEmail`, `@MinLength(6)` vb.
  - `src/main.ts:11-16` — global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`)
  - `src/users/users.controller.ts:68-73` — `@Body() body: CreateUserDto`
- **Postman:** `POST {{baseUrl}}/users`
  - Geçersiz e-posta (`"email": "abc"`) → 400
  - 5 karakterlik şifre → 400
  - Fazladan alan `"role": "admin"` → 400
  - Doğru body → 201 (cevapta şifre yok, neden?)
- **Boz-gör:** `src/main.ts:13-14` satırlarını sil → `"role": "admin"` ile kayıt ol → 201 dönüyor mu, kullanıcı admin oldu mu (psql: `select email, role from users order by id desc limit 1;`)? Admin olmadı çünkü servis sadece belirli alanları kullanıyor (`src/users/users.service.ts:64-69`) — **iki katmanlı koruma**. Geri al.
- **Cümle kalıbı:** "DTO, gelen body'nin ___ tarif eder. `ValidationPipe` bu kurallara uymayan isteği ___ koduyla geri çevirir; `whitelist` ise ___ yapar."

**Gün 1 soruları (örnek):** Controller ile service'in farkı ne? `@Injectable` olmasa ne olur? DTO olmasaydı hangi hatalar veritabanına kadar giderdi?

---

## Gün 2 — 2 saat · Entity ve ilişkiler

### Ön koşul mini dersi (40 dk)
| Parça | Süre | Ne öğreneceksin |
|---|---|---|
| Tablo, satır, kolon | 10 dk | Excel benzetmesi; psql'de `\dt`, `select * from categories;` |
| Primary key (PK) | 5 dk | Her satırın kimlik numarası (`id`) |
| Foreign key (FK) | 15 dk | Başka tablodaki bir satırı gösteren kolon: `news.authorId` → `users.id` |
| JOIN | 10 dk | İki tabloyu FK üzerinden birleştirmek: `select n.title, u."firstName" from news n join users u on u.id = n."authorId" limit 3;` |

### İş 1 — ManyToOne / OneToMany, FK nerede (50 dk) · DERİN
- **Hedef:** Bir entity'ye bakıp "FK hangi tabloda, owning side kim" diyebilmek. **Kural: FK her zaman `@ManyToOne` olan taraftaki tabloda durur. `@OneToMany` tabloda kolon yaratmaz, sadece TypeScript'ten okumayı kolaylaştırır.**
- **Ön koşul:** PK, FK.
- **Dosyalar:**
  - `src/news/entities/news.entity.ts:16-50` — `@Entity('news')`, `@Column`, `author` (`:30-31`), `category` (`:33-34`)
  - `src/users/entities/users.entity.ts:41-42` — `writtenNews` (OneToMany, kolon yok)
  - `src/categories/entities/category.entity.ts:13-14`
  - `src/comments/entities/comment.entity.ts:20-24` — tek yönlü ManyToOne (karşı tarafta OneToMany yok)
- **psql:** `\d news` → `authorId`, `categoryId` kolonlarını ve "Foreign-key constraints" bölümünü bul. `\d users` → orada `newsId` gibi bir kolon **yok**, neden?
- **Postman:** `GET {{baseUrl}}/news?limit=1` → cevaptaki `author` ve `category` nesneleri nereden geliyor?
- **Boz-gör:** `src/news/news.service.ts:138` içindeki `relations: { author: true, category: true }`'dan `author: true`'yu sil → `GET /news` ne oluyor? (500: yazar yüklenmediği için `toPublicAuthor` boş nesneyle çalışamıyor.) **İlişki otomatik yüklenmez; `relations` ile istersin.** Geri al.
- **Cümle kalıbı:** "Bir ___'ın bir ___'ı var, bir ___'ın çok ___'ı var. Bu yüzden FK ___ tablosunda ___ adıyla duruyor. Owning side ___ çünkü ___."

### İş 2 — ManyToMany + `@Unique` / CASCADE (30 dk) · DERİN
- **Hedef:** Çoka-çok ilişkinin neden ara tablo gerektirdiğini ve beğeni tablosundaki iki korumayı anlatabilmek.
- **Dosyalar:**
  - `src/news/entities/news.entity.ts:45-47` + `src/tags/entities/tag.entity.ts:13-14` — `@JoinTable({ name: 'news_tags' })` olan taraf owning side
  - `src/likes/entities/like.entity.ts:12-25` — `@Unique(['user', 'news'])`, `onDelete: 'CASCADE'`
- **psql:** `\d news_tags` (iki FK: `newsId`, `tagsId`) · `\d likes` (unique constraint'i bul)
- **Boz-gör (veritabanında):** `select "userId", "newsId" from likes limit 1;` ile bir satır al, aynı ikiliyi `insert into likes ("userId","newsId") values (X, Y);` ile tekrar eklemeyi dene → unique hatası. Bu bir deney, veri eklenmez.
- **Cümle kalıbı:** "Bir haberin çok etiketi, bir etiketin çok haberi olabileceği için FK'yi iki tabloya da koyamam; ___ adında ara tablo var. `@Unique` sayesinde ___, CASCADE sayesinde haber silinince ___."

**Gün 2 soruları (örnek):** `payments` tablosunda hangi FK'ler vardır? `@OneToMany`'yi silersem tabloda ne değişir? `user_actions` ile `news` arasındaki ilişki ne tip?

---

## Gün 3 — 5 saat · Repository metotları + şifre ve JWT

### Ön koşul mini dersi (30 dk)
| Parça | Süre | Örnek |
|---|---|---|
| Arrow function | 8 dk | `(news) => news.id` |
| Nesne ve dizi, destructuring | 8 dk | `const [list, total] = ...`, `const { tagNames, ...newsFields } = body` |
| Generic | 7 dk | `Repository<Category>`, `Promise<User>` — "hangi tipte şey" bilgisini taşıyan `< >` |
| `?.` ve `??` | 7 dk | `user?.role`, `process.env.PORT ?? 3000` |

### İş 1 — Repository metotları (2 saat) · DERİN (+ liste ve beğeni: ORTA)
- **Hedef:** `find` / `findOne` / `findOneBy` / `create` / `save` / `merge` / `update` / `remove` / `delete` / `count` / `findAndCount` farkını örnekle ve SQL karşılığıyla anlatabilmek.
- **Ön koşul:** Promise, generic, SQL SELECT/INSERT/UPDATE/DELETE.
- **Dosyalar (en basitten zora):**

| Metot | Dosya:satır | SQL karşılığı |
|---|---|---|
| `find({ order })` | `src/categories/categories.service.ts:24-26` | `SELECT … ORDER BY id` |
| `findOneBy` + 404 | `src/categories/categories.service.ts:36-44` | `SELECT … WHERE id = $1` |
| `create` + `save` | `src/categories/categories.service.ts:28-34` | `create` → SQL yok · `save` → `INSERT` |
| `merge` + `save` | `src/categories/categories.service.ts:46-56` | `UPDATE` |
| `count` + `remove` | `src/categories/categories.service.ts:58-72` | `SELECT COUNT(*)` · `DELETE` |
| `update` (okumadan yazar) | `src/authentication/authentication.service.ts:133-136` | `UPDATE … WHERE id` |
| `delete` vs `remove` | `src/images/images.service.ts:37-46` | `DELETE` (entity yüklemeden) |
| `findOne({ where, relations, select })` | `src/user-actions/user-actions.service.ts:61-73` | `SELECT` + `JOIN` + belirli kolonlar |
| Beğeni (orta) | `src/likes/likes.service.ts:35-63` | yayında mı → zaten var mı → `INSERT` → log |
| Liste: `findAndCount`, `skip`/`take`, `where` dizisi = OR (orta) | `src/news/news.service.ts:120-201` | `LIMIT/OFFSET`, `COUNT`, `ILIKE … OR …` |

- **Postman:** `POST /users` aynı e-postayla iki kez → ikincisi 409 · `GET /news?page=2&limit=3` · `GET /news?search=yapay` · (token gerektirenleri İş 2'den sonra dene: `POST /news/:id/like` iki kez → 409)
- **Boz-gör:** `src/users/users.service.ts:60` satırını (`assertEmailAvailable`) sil → aynı e-postayla tekrar kayıt → 409 yerine **500**. Ders: veriyi Postgres'in unique kuralı korur ama anlamlı mesajı servis verir. Geri al.
- **Cümle kalıbı:** "`create` sadece ___ hazırlar, veritabanına ___ yazar. Nesnede id varsa `save` ___ yapar, yoksa ___. `where` nesne olursa koşullar ___ ile, dizi olursa ___ ile birleşir."

### İş 2 — Şifre hash + login + JWT (2 saat 30 dk) · DERİN
- **Hedef:** Kayıt ve login'in 6 adımını sırayla söyleyebilmek; JWT'nin içinde ne olduğunu ve neden "imzalı ama şifreli değil" olduğunu anlatabilmek.
- **Ön koşul:** hash nedir (geri döndürülemez parmak izi; şifre ≠ hash), token nedir (giriş kartı benzetmesi).
- **Dosyalar:**
  - Kayıt: `src/users/users.service.ts:59-79` + `:199-201` (`bcrypt.hash`, 10 tur)
  - `select: false`: `src/users/entities/users.entity.ts:20-23`
  - Login: `src/authentication/authentication.service.ts:40-74` → kullanıcıyı bul (`:41-51`, şifreyi açıkça iste `:48`), `bcrypt.compare` (`:57`), token üret (`:63-67`), LOGIN logu
  - Token ayarları: `src/authentication/authentication.module.ts:21-27` (secret, `expiresIn: '1h'`)
  - Logout: `src/authentication/authentication.service.ts:76-82` (token'ı iptal etmez!)
- **Postman:** `POST /authentication/login` → `accessToken`'ı kopyala → jwt.io'ya yapıştır: `userId`, `email`, `role`, `iat`, `exp`'i gör. Yanlış şifre → 401. Kayıtlı olmayan e-posta → **aynı** 401 mesajı (neden?).
- **Boz-gör:** `src/authentication/authentication.service.ts:48` (`password: true`) satırını sil → login → 500 (hash gelmediği için `bcrypt.compare` patlıyor). Geri al.
- **Cümle kalıbı:** "Şifreyi veritabanına ___ olarak kaydediyorum; login'de gelen şifreyi ___ ile karşılaştırıyorum. Doğruysa içinde ___ olan, ___ ile imzalanmış bir token veriyorum. Token'ı herkes okuyabilir ama ___ değiştiremez."

**Gün 3 soruları (örnek):** `update` ile `merge + save` farkı? Neden yanlış e-posta ve yanlış şifre aynı mesajı alıyor? JWT süresi dolunca ne olur?

---

## Gün 4 — 5 saat · Guard'lar, haber akışı, ilk prova

### Ön koşul mini dersi (20 dk)
- `Authorization: Bearer <token>` header'ı nedir, Postman'de nereye yazılır (10 dk)
- 401 (kim olduğunu bilmiyorum) ile 403 (biliyorum ama izin yok) farkı (5 dk)
- "Metadata": decorator'ın metoda yapıştırdığı görünmez etiket; `Reflector` bu etiketi okur (5 dk)

### İş 1 — Guard ve decorator zinciri (1 saat 40 dk) · DERİN
- **Hedef:** Her isteğin geçtiği kapıları sırayla anlatabilmek; `@Public`, `@Roles`, `@CurrentUser`'ın ne yaptığını söyleyebilmek.
- **Dosyalar:**
  - Global kayıt: `src/authentication/authentication.module.ts:33-41` (`APP_GUARD`) — her route varsayılan olarak korumalı
  - Etiketler: `src/authentication/decorators/public.decorator.ts:3-5`, `roles.decorator.ts:4-6`
  - `src/authentication/guards/jwt-auth.guard.ts:23-39` (ana akış), `:41-48` (etiketi oku), `:50-67` (public route'ta opsiyonel token), `:69-90` (token yok/bozuk/süresi dolmuş → 401)
  - `src/authentication/guards/roles.guard.ts:14-35` (`false` → Nest 403 atar)
  - `src/authentication/decorators/current-user.decorator.ts:6-21` (`request.user`'dan okur)
  - Örnek kullanım: `src/users/users.controller.ts:35-44`
- **Postman:** `GET /users/me` token'sız → 401 · normal kullanıcı token'ıyla → 200 · normal kullanıcıyla `GET /users` → 403 · admin ile → 200
- **Boz-gör:** (a) `src/users/users.controller.ts:35` (`@Roles(UserRole.ADMIN)`) sil → normal kullanıcı tüm kullanıcıları görüyor mu? (b) `src/news/news.controller.ts:41` (`@Public()`) sil → token'sız `GET /news` → 401. İkisini de geri al.
- **Cümle kalıbı:** "Her istek önce ___ guard'a gelir. Route'ta ___ etiketi yoksa token ister; yoksa ___ döner. Sonra ___ guard rol etiketine bakar; rol uymuyorsa ___. Controller'da kim olduğunu ___ ile okurum, asla body'den almam çünkü ___."

### İş 2 — Haber akışı + sahiplik + onay + premium (2 saat) · DERİN (premium: ORTA)
- **Hedef:** Bir haberin oluşturulmasından yayınına kadar olan yolu, "başkası benim haberimi düzenleyebilir mi?" sorusunun kodla cevabını ve premium kapısını anlatabilmek.
- **Dosyalar (`src/news/news.service.ts`):**

| Akış | Satır | Bakılacak nokta |
|---|---|---|
| Oluşturma | `:382-432` | yazar/kategori var mı, başlık 409 (`:401`), durum admin ise PUBLISHED değilse PENDING (`:414-417`), slug neden ikinci adımda (`:422-423`), WRITE logu |
| Düzenleme | `:434-464` | `assertCanModify` (`:442-447`, tanımı `:587-599`), `merge` (`:455`), `sendBackToReview` (`:461`, tanımı `:573-577`) |
| Silme | `:466-482` | aynı sahiplik kontrolü + görseli de siler |
| Onay | `:542-558` + `src/news/news.controller.ts:115-126` | sadece admin |
| Okuma | `:284-318` | yayında değil → 404 (`:293`), premium ve abonelik yok → 403 (`:297-306`), giriş yapmışsa READ logu |
| Güvenli cevap | `:601-635` + `src/users/public-author.ts:10-17` | e-posta neden dönmüyor |
| Premium (orta) | `src/subscriptions/subscriptions.service.ts:87-127` (satın alma), `:129-146` (abonelik oluşturma), `:66-85` (erişim kontrolü) | ödeme ≠ abonelik; başarıya backend karar verir |

- **Postman:** Deniz ile `POST /news` (`{"title":"…","body":"…","categoryId":1}`) → `status: "pending"` · token'sız `GET /news/:id` → 404 · Deniz'in token'ıyla → 200 · Deniz ile `PATCH /news/:id/publish` → 403, admin ile → 200 · başka bir kullanıcıyla `PATCH /news/:id` → 403 · Premium: `GET /subscriptions/plans` → `POST /subscriptions/purchase {"planId":1}` → premium haberi önce/sonra aç (403 → 200)
- **Boz-gör:** (a) `src/news/news.service.ts:442-447` (`assertCanModify`) sil → başka kullanıcı haberi düzenleyebiliyor mu? (b) `:628`'de `toPublicAuthor(news.author)` yerine `news.author` yaz → cevapta e-posta görünüyor mu? (c) psql'de aboneliğin `endDate`'ini geçmişe çek → premium haber tekrar 403 ve `status` artık `expired`. Hepsini geri al.
- **Cümle kalıbı:** "Normal kullanıcının haberi ___ olarak oluşur, ___ yayınlar. Düzenleme ve silmede önce ___ kontrol ederim; değilse ___ döner. Yazar yayındaki haberini düzenlerse haber ___. Cevabı entity olarak değil ___ ile dönerim çünkü ___."

### İş 3 — İlk deneme provası (1 saat)
- Mentor rolünde 12–15 soru, tek tek; konu sırası: isteğin yolu → DTO → ilişkiler → repository → auth → haber akışı.
- Her cevaba not: ✅ net / 🟡 eksik / ❌ yanlış. Sonunda en zayıf 3 konu → Gün 5 İş 2.

---

## Gün 5 — 5 saat · Mentor provası

### İş 1 — Tam prova (2 saat 15 dk)
- Gerçek görüşme gibi: tek soru, takip soruları ("neden?", "kaldırsak ne olur?", "hangi dosyada?").
- Bloklar: mimari/DI → DTO → entity/ilişkiler → repository → auth/guard → haber akışı/sahiplik → premium, liste, beğeni/yorum → "Riskli noktalar" soruları.
- Her blok sonunda puan ve "şu cümleyi şöyle kur" önerisi.

### İş 2 — Eksik kapatma + yüzeysel tur (1 saat 45 dk)
- 1 sa 30 dk: provalarda zayıf çıkan 2–3 konu → dosyaya dön, kısa tekrar, yeni sorular.
- 15 dk yüzeysel tur — sadece "ne yapar, hangi dosya":

| Özellik | Tek cümle | Dosya |
|---|---|---|
| Görseller | Dosya Postgres'te `bytea` olarak saklanır, `GET /images/:id` ile sunulur | `src/images/images.service.ts`, `images.controller.ts` |
| Mail | Admin bir haberi kullanıcılara SendGrid ile yollar; şifre sıfırlama da aynı servisle | `src/mail/mail.service.ts`, `providers/sendgrid-email.provider.ts` |
| Döviz/altın | Dış API'den çekilir, 5 dk bellekte tutulur | `src/market-data/market-data.service.ts` |
| `/haber/:slug` | Paylaşım önizlemesi için başlık/görsel meta etiketlerini sunucuda basar | `src/news/news-page.service.ts` |
| Swagger | Tüm endpoint'lerin dokümanı ve deneme ekranı | `src/main.ts:18-34`, `/api/docs` |
| İstek sınırı | IP başına dakikada 120 istek, login'de 5 | `src/common/guards/client-ip-throttler.guard.ts`, `src/app.module.ts:51` |
| En çok okunanlar / admin istatistik | QueryBuilder ile `GROUP BY` + `COUNT` | `src/user-actions/user-actions.service.ts:81-99`, `src/admin-stats/admin-stats.service.ts:62-81` |
| Şifremi unuttum | Rastgele token, DB'de hash'i + 30 dk süre, herkese aynı mesaj | `src/authentication/authentication.service.ts:84-166` |

### İş 3 — 2 dakikalık anlatım + son prova (1 saat)
- **2 dk anlatım iskeleti:** Proje ne? → Teknolojiler (NestJS, TypeORM, PostgreSQL, JWT) → Mimari (modül/controller/service/entity) → En önemli akış (haber oluşturma → onay → yayın) → Güvenlik (hash, JWT, guard, sahiplik, güvenli cevap) → Bir zorluk ve ne öğrendin → Neyi farklı yapardın (Riskli noktalar'dan 1–2 tane).
- **Dürüst sınır cümleleri:** "Bu kısmı AI yardımıyla geliştirdim; akışı şöyle anlıyorum, ___ detayını henüz derinlemesine incelemedim, ___ dosyasına bakarak öğrenirim."
- 10 hızlı soru, kısa cevap.

---

## Riskli noktalar (mentor sorarsa kısa cevaplar)

| Risk | Yer | Kısa cevap |
|---|---|---|
| `synchronize: true` canlıda açık | `src/app.module.ts:32` | Şema her açılışta entity'den kurulur; kolon adı değişirse veri kaybolabilir. Gerçek projede migration kullanılır. |
| JWT secret'ın kodda varsayılanı var | `src/authentication/authentication.module.ts:22` | Env değişkeni unutulursa herkes `'dev-secret-key'` ile admin token üretebilir. Doğrusu: secret yoksa uygulama açılmasın. |
| Logout token'ı iptal etmiyor | `src/authentication/authentication.service.ts:76-82` | JWT durum tutmaz; token süresi (1 saat) dolana kadar geçerli. Çözüm: kısa token + refresh token veya kara liste. Rol değişince de tekrar login gerekir. |
| N+1 sorgu, `limit` üst sınırı yok | `src/news/news.service.ts:606-609`, `:122` | Her haber için 4 ek sorgu; `?limit=10000` sunucuyu yorar. Çözüm: üst sınır + toplu sorgu. |
| Race condition (önce kontrol, sonra yazma) | `src/likes/likes.service.ts:51-58`, başlık/e-posta kontrolleri | Aynı anda iki istek gelirse DB unique kuralı yakalar ama kullanıcı 500 görür. Çözüm: unique hatasını yakalayıp 409'a çevirmek. |
| Ödeme ve abonelik aynı transaction'da değil | `src/subscriptions/subscriptions.service.ts:118-124` | Ödeme kaydedilip abonelik kaydı başarısız olursa para alınmış ama abonelik yok. Çözüm: transaction. |
| Görüntülenme sayısı şişirilebilir | `src/news/news.service.ts:309-315` | Her yenileme yeni READ kaydı. Çözüm: kullanıcı+haber başına günde bir kayıt. |
| Benzer haberlerde etiket eşleşmesi çalışmıyor | `src/tags/tags.service.ts:49-58` | `where: { news: { id } }` + `relations: { news: true }` aynı join'i kullandığı için `tag.news` sadece haberin kendisini içeriyor; öneriler hep kategoriden geliyor. (Lokal veride doğrulandı, düzeltilmedi.) |
| Otomatik test yok | — | Testler bilerek kaldırıldı; doğrulama elle (Postman). Gerçek projede en azından auth ve sahiplik için test yazılırdı. |

---

## Kayma kuralı

Bir gün aksarsa **önce yüzeysel konular kesilir** (Gün 5 yüzeysel tur, sonra premium, sonra liste/arama, sonra beğeni/yorum). Temel konular (1) isteğin yolu + DI + DTO, (2) entity ilişkileri, (3) repository metotları, (4) auth zinciri **asla kesilmez**; gerekirse Gün 5'in prova süresinden alınır.

## 5 gün sonrası (bu sürede derinleşemeyecek konular)

- QueryBuilder'ı kendin yazmak (en çok okunanlar, admin istatistik)
- Transaction, migration, index
- Refresh token, token iptali, şifremi unuttum akışının tüm detayları
- Otomatik test yazmak (unit / e2e)
- Dosya yükleme (Multer) ve görselin veritabanında saklanması
- Rate limiting'in iç yapısı, Cloudflare ve IP
- SendGrid ve dış API çağrıları, önbellekleme
- Etiketler ve benzer haberler mantığı (+ yukarıdaki bug)
- Deploy (Render, Neon), Docker, environment değişkenleri
- Frontend (`public/`)
