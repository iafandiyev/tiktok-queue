# TikTok Musiqi Növbəsi (TikTok Music Queue)

Bu layihə, TikTok linklərini real vaxt rejimində növbəyə əlavə etmək və idarə etmək üçün hazırlanmış, Apple dizayn səviyyəsində, tam responsive (mobil və kompüter uyğunluqlu) premium veb tətbiqidir.

Tətbiq tamamilə Azərbaycan dilində hazırlanmışdır və GitHub Pages-ə birbaşa deploy oluna bilən şəkildə konfiqurasiya edilmişdir.

## 🚀 Texnologiyalar

- **Next.js 15 (Static HTML Export)** — Sürətli statik səhifələr üçün.
- **React 19 & TypeScript** — Güclü tip təhlükəsizliyi və komponent arxitekturası.
- **Tailwind CSS v4** — Premium glassmorphism və neon effektli dizayn sistemi.
- **Framer Motion** — 60 FPS sürətində rəvan animasiyalar.
- **Firebase Firestore** — Real-time bulut məlumat bazası (könüllü).
- **LocalStorage Fallback** — Əgər Firebase qoşulmayıbsa və ya oflayn rejimdədirsə, məlumatları brauzerin yerli yaddaşında saxlayan və tablar arası sinxronizasiya edən sistem.
- **PWA (Progressive Web App)** — Manifest və Service Worker sayəsində tətbiqi telefona/kompüterə quraşdırmaq və oflayn istifadə etmək mümkündür.

## 🎨 Premium Apple Dizaynı

- **Glassmorphism** — Yarı şəffaf panellər, rəvan blur effektləri (`backdrop-filter`).
- **Glow & Pulse** — Növbə statuslarına uyğun neon parıltılar və animasiyalı işıqlar.
- **Animated Background** — Arxa fonda yavaş hərəkət edən gradient rəng kürələri.
- **Oxunaqlı Qalın Mətnlər** — Bütün mətnlər və başlıqlar qalın, aydın və yüksək kontrastlıdır.

---

## 🛠️ Quraşdırma və Yerli Başlatma

Layihəni yerli kompüterinizdə başlatmaq üçün aşağıdakı addımları izləyin:

1. **Kitabxanaları yükləyin:**
   ```bash
   npm install
   ```

2. **Tətbiqi inkişaf (development) rejimində başladın:**
   ```bash
   npm run dev
   ```
   Tətbiq brauzerinizdə `http://localhost:3000` ünvanında açılacaqdır.

3. **Layihəni statik olaraq yığın (Build):**
   ```bash
   npm run build
   ```
   Bu komanda `out` qovluğunda tam hazır statik HTML, CSS və JS fayllarını yaradacaq.

---

## 🔐 Admin Paneli Məlumatları

İstifadəçi növbəsini idarə etmək üçün admin panelinə daxil olmalısınız:

- **Keçid linki:** `/admin`
- **İstifadəçi adı (Username):** `admin`
- **Şifrə (Password):** `admin123`

### Admin Panelinin İmkanları:
- **Statistikalar Paneli:** Ümumi link sayı, bugünkü fəallıq və son hərəkətlərin monitorinqi.
- **Mahnılar Yükləndi Düyməsi:** Bu böyük yaşıl düyməyə basdıqda:
  1. Mövcud aktiv növbə arxivləşir və "Yükləmə Tarixçəsi" səhifəsinə köçürülür.
  2. Aktiv növbə siyahısı tam təmizlənir.
  3. Yeni əlavə ediləcək linkin növbə nömrəsi yenidən 1-dən başlayır.
  4. Ekran boyu premium uğur animasiyası açılır və bildiriş göstərilir.
- **CRUD İdarəetməsi:** Aktiv linkləri birbaşa cədvəldən silmək, redaktə etmək və statusunu ("Gözləyir", "İşlənir", "Tamamlandı") dəyişmək mümkündür.
- **Export Seçimləri:** Siyahını CSV (Excel formatı) və ya JSON olaraq kompüterə yükləmək.
- **Logların İzlənməsi:** Admin fəaliyyət tarixçəsinin qeydləri.

---

## 🗄️ Firebase Firestore Tənzimlənməsi (Könüllü)

Tətbiq heç bir tənzimləmə olmadan yerli yaddaşda (LocalStorage) mükəmməl işləyir. Lakin real bulut bazası qoşmaq istəyirsinizsə:

1. Layihənin kök qovluğunda `.env.local` adlı fayl yaradın.
2. Aşağıdakı Firebase açarlarını daxil edin:
   ```env
   NEXT_PUBLIC_FIREBASE_API_KEY=sizin_api_key
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=sizin_auth_domain
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=sizin_project_id
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=sizin_storage_bucket
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=sizin_sender_id
   NEXT_PUBLIC_FIREBASE_APP_ID=sizin_app_id
   ```
3. Tətbiqi yenidən başladın. Sol altda "Bulut verilənlər bazası aktivdir (Firebase)" bildirişi çıxacaq və məlumatlar Firestore ilə real-time sinxronizasiya olunacaq.

---

## 📦 GitHub Pages Deployment

Layihə GitHub Actions vasitəsilə avtomatik yerləşdirilmək üçün tam konfiqurasiya olunub.

1. Layihəni öz GitHub repozitoriyanıza yükləyin (push).
2. GitHub repozitoriyanızın tənzimləmələrinə gedin: **Settings ➡️ Pages**
3. **Build and deployment** bölməsində **Source** hissəsini **GitHub Actions** olaraq seçin.
4. `.github/workflows/nextjs.yml` faylı sayəsində repozitoriyaya hər kod yüklədikdə tətbiqiniz avtomatik build olunub pulsuz olaraq GitHub Pages-də yayımlanacaqdır!
