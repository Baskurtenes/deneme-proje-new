// Tüm sayfaların paylaştığı küçük yardımcı fonksiyonlar.
// Frontend aynı sunucudan servis edildiği için (NestJS ServeStaticModule),
// API isteklerini direkt göreli path ile atıyoruz — CORS'a gerek yok.

const TOKEN_KEY = 'accessToken';

function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

function isLoggedIn() {
  return Boolean(getToken());
}

// JWT'nin payload kısmını okur (sadece arayüzü düzenlemek için — gerçek
// yetkilendirme backend'deki RolesGuard'da yapılıyor, buradaki sadece
// "admin menüsünü göster/gösterme" gibi görsel bir kolaylık).
function getCurrentUser() {
  const token = getToken();

  if (!token) {
    return null;
  }

  try {
    const payloadBase64 = token.split('.')[1];
    return JSON.parse(atob(payloadBase64));
  } catch {
    return null;
  }
}

function logout() {
  clearToken();
  window.location.href = '/login.html';
}

// Haberin paylaşılabilir, okunabilir adresi: /haber/<slug>
function newsUrl(news) {
  return news.slug ? `/haber/${news.slug}` : `/news-detail.html?id=${news.id}`;
}

const NEWS_STATUS_LABELS = {
  pending: 'Onay bekliyor',
  published: 'Yayında',
  rejected: 'Reddedildi',
};

function newsStatusBadge(status) {
  return `<span class="status-pill status-pill--${status}">${NEWS_STATUS_LABELS[status] ?? status}</span>`;
}

// Haber listesi gibi sayfalarda ?page=1&search=foo gibi query string'ler
// kurmak için küçük bir yardımcı. undefined/null/'' olan alanları atlar.
function buildQueryString(params) {
  const entries = Object.entries(params).filter(
    ([, value]) => value !== undefined && value !== null && value !== '',
  );

  if (entries.length === 0) {
    return '';
  }

  const query = entries.map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join('&');

  return `?${query}`;
}

function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// Haber sitelerindeki gibi "5 dk önce", "3 saat önce"; bir haftadan eski
// haberlerde normal tarih.
function timeAgo(dateString) {
  const minutes = Math.floor((Date.now() - new Date(dateString).getTime()) / 60000);

  if (minutes < 1) {
    return 'az önce';
  }
  if (minutes < 60) {
    return `${minutes} dk önce`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours} saat önce`;
  }

  const days = Math.floor(hours / 24);
  if (days < 7) {
    return `${days} gün önce`;
  }

  return formatDate(dateString);
}

// Haber metninden kabaca bir okuma süresi tahmini üretir (dakikada ~200
// kelime okunduğu varsayılıyor). Tamamen frontend'de hesaplanır, backend'den
// ekstra bir veri gerektirmez.
function estimateReadingTime(text) {
  const wordsPerMinute = 200;
  const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(wordCount / wordsPerMinute));
  return `${minutes} dk okuma`;
}

// Avatar baloncuklarında göstermek için en fazla 2 harfli kısaltma üretir.
// (isim yoksa email'in ilk harfini kullanır — JWT payload'ında isim yok.)
function initials(a, b) {
  const first = (a || '').trim().charAt(0);
  const second = (b || '').trim().charAt(0);
  return (first + second).toUpperCase() || '?';
}

// API'den gelen kullanıcı üretimli metinleri template string içinde güvenle
// göstermek için HTML özel karakterlerini düz metne çevirir.
function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

// Her API çağrısını saran ortak fonksiyon: token varsa Authorization
// header'ına ekler, hata varsa backend'in döndürdüğü mesajı fırlatır.
async function apiFetch(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  const token = getToken();

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(path, { ...options, headers });
  const isJson = response.headers.get('content-type')?.includes('application/json');
  const body = isJson ? await response.json() : null;

  // Token'ın süresi dolmuşsa (1 saat) sunucu 401 döner. Token'ı silip sayfayı
  // misafir olarak yeniliyoruz; korumalı sayfalar zaten girişe yönlendirir.
  if (response.status === 401 && token && path !== '/authentication/login') {
    clearToken();
    window.location.reload();
  }

  if (!response.ok) {
    const message = body?.message || 'İşlem tamamlanamadı. Lütfen tekrar dene.';
    throw new Error(Array.isArray(message) ? message.join(', ') : message);
  }

  return body;
}

// Giriş yapılmamışsa login sayfasına yönlendirir. Korumalı sayfaların
// başında çağrılır.
function requireLogin() {
  if (!isLoggedIn()) {
    window.location.href = '/login.html';
  }
}

function todayLabel() {
  return new Date().toLocaleDateString('tr-TR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

// Ortak marka başlığını (masthead) sayfaya basar ve giriş durumuna göre
// linkleri ayarlar. Kategori şeridi, sayfa yüklendikten sonra ayrıca
// (async) dolduruluyor — masthead'in kendisi hep senkron ve anında görünür.
function renderNavbar(activePage) {
  const container = document.getElementById('navbar');

  if (!container) {
    return;
  }

  const user = getCurrentUser();
  const isAdmin = user?.role === 'admin';

  const link = (href, label, page) =>
    `<a class="app-nav__link ${activePage === page ? 'is-active' : ''}" href="${href}">${label}</a>`;

  container.innerHTML = `
    <header class="app-nav">
      <div class="app-nav__utility">
        <div class="app-nav__utility-inner">
          <span class="app-nav__date">${todayLabel()}</span>
          <div class="app-nav__account">
            ${
              user
                ? `<a class="btn btn-sm btn-primary" href="/news-create.html">+ Haber Oluştur</a>
                   <span class="app-nav__avatar" id="navAvatar">${escapeHtml(initials(user.email))}</span>
                   <span class="app-nav__email d-none d-sm-inline">${escapeHtml(user.email)}</span>
                   <button class="btn btn-sm btn-ghost" id="logoutBtn">Çıkış</button>`
                : `<a class="btn btn-sm btn-primary" href="/login.html">Giriş Yap</a>`
            }
          </div>
        </div>
      </div>

      <div class="app-nav__title-row">
        <a class="app-nav__brand" href="/">Teknoloji Gündem</a>
        <span class="app-nav__edition">Yapay Zeka · Girişimler · Yatırım</span>
      </div>

      <div class="app-nav__strip">
        <div class="app-nav__strip-inner">
          <nav class="app-nav__sections" id="navSections">
            ${link('/news.html', 'Haberler', 'news')}
          </nav>
          <div class="app-nav__pages">
            ${link('/subscriptions.html', 'Premium', 'subscriptions')}
            ${user ? link('/profile.html', 'Profilim', 'profile') : ''}
            ${isAdmin ? link('/admin.html', 'Admin', 'admin') : ''}
          </div>
        </div>
      </div>
    </header>
  `;

  document.getElementById('logoutBtn')?.addEventListener('click', logout);

  // Navbar'daki baloncuk, profil fotoğrafı varsa onu gösterir — JWT'de
  // profileImageUrl olmadığından bu bilgi için ayrı bir istek gerekiyor.
  if (user) {
    apiFetch('/users/me')
      .then((me) => {
        if (!me.profileImageUrl) {
          return;
        }
        const avatar = document.getElementById('navAvatar');
        if (!avatar) {
          return;
        }
        const img = document.createElement('img');
        img.src = me.profileImageUrl;
        img.alt = '';
        img.className = 'app-nav__avatar';
        avatar.replaceWith(img);
      })
      .catch(() => {
        // Avatar ikincil bir detay — yüklenemezse baş harfler görünmeye devam eder.
      });
  }

  // Kategori şeridi gerçek /categories verisiyle dolduruluyor — bu endpoint
  // herkese açık, misafir ziyaretçiler de kategori gezinmesini görür.
  apiFetch('/categories')
    .then((categories) => {
      const nav = document.getElementById('navSections');
      if (!nav) {
        return;
      }
      const activeCategoryId = new URLSearchParams(window.location.search).get('categoryId');
      nav.innerHTML +=
        categories
          .map((category) => {
            const isActiveCategory = activeCategoryId === String(category.id);
            return `<a class="app-nav__link ${isActiveCategory ? 'is-active' : ''}" href="/news.html?categoryId=${category.id}">${escapeHtml(category.name)}</a>`;
          })
          .join('');
    })
    .catch(() => {
      // Kategori şeridi ikincil bir gezinme yardımcısı — yüklenemezse
      // masthead zaten çalışır durumda, akışı bozmaz.
    });
}

function showError(elementId, error) {
  const el = document.getElementById(elementId);

  if (!el) {
    return;
  }

  el.textContent = error instanceof Error ? error.message : String(error);
  el.classList.remove('d-none');
}

function hideError(elementId) {
  document.getElementById(elementId)?.classList.add('d-none');
}
