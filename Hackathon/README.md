# Genç İnegöl Dijital

İnegöl’deki işletmeler ile üniversite öğrencilerini buluşturan, akademik denetimli **mikro-staj ve proje pazaryeri** için hazırlanmış hackathon MVP’si. Bu sürüm yalnızca ön yüz (React) içerir; veriler tarayıcıda **localStorage** üzerinde saklanır.

## Teknolojiler

- React 19, TypeScript
- Vite 8
- Tailwind CSS 4 (`@tailwindcss/vite`)
- React Router 7
- Lucide React

## Kurulum

```bash
npm install
npm run dev
```

Üretim derlemesi:

```bash
npm run build
npm run preview
```

## Demo roller

| Rol | Hızlı giriş | Örnek e-posta (şifre: `demo123`) |
|-----|-------------|-----------------------------------|
| Öğrenci | Giriş sayfası → Demo Öğrenci | `emre.kaya@ogrenci.edu.tr` |
| İşletme | Demo İşletme | `mehmet@inegolmobilya.com` |
| Yönetim | Demo Yönetim | `admin@inegol.edu.tr` |
| Üniversite | Demo Üniversite | `deniz.korkmaz@inegol.edu.tr` |

İlk açılışta örnek kullanıcılar, profiller, 6 proje ve örnek başvurular otomatik yüklenir (yalnızca bir kez; mevcut verinin üzerine yazılmaz). Üniversite rolü, yönetim paneliyle aynı ekrana gider; kayıt ekranından da seçilebilir.

Öğrenci profilinde çalışma modeli artık **çoklu seçim** (`availabilities` dizisi); eski tarayıcı verisinde tek `availability` alanı varsa okuma sırasında otomatik diziye çevrilir.

## AI eşleştirme (Match Engine)

Gerçek LLM yoktur. `src/utils/aiMatchEngine.ts` içinde **kural tabanlı** skor üretilir:

- Beceri eşleşmesi: %40  
- Deneyim seviyesi: %20  
- İlgi alanı: %10  
- Çalışma modeli: %10  
- Proje tipi / önceki proje etiketleri: %10  
- Portfolyo metni ve etiket benzerliği: %10  

Çıktılar: toplam skor (0–100), etiket (Çok Uygun / Uygun / Geliştirilebilir Uyum / Düşük Uyum), kısa özet metin ve madde madde gerekçeler.

Ana fonksiyonlar: `calculateStudentProjectMatch`, `generateMatchReasons`, `getMatchLabel`, `rankCandidatesForProject`.

## localStorage anahtarları

| Anahtar | İçerik |
|---------|--------|
| `genc_inegol_initialized` | İlk kurulum bayrağı (`1`) |
| `genc_inegol_users` | Kullanıcı listesi |
| `genc_inegol_student_profiles` | Öğrenci profilleri |
| `genc_inegol_business_profiles` | İşletme profilleri |
| `genc_inegol_projects` | Projeler |
| `genc_inegol_applications` | Başvurular |
| `genc_inegol_current_user` | Oturumdaki kullanıcı id |
| `genc_inegol_activity` | Son işlemler (yönetim paneli) |

Veriyi sıfırlamak için tarayıcıda bu anahtarları silin veya “Application → Local Storage” üzerinden temizleyin; sayfa yenilendiğinde seed tekrar oluşmaz (`initialized` kalırsa). Tam sıfır için `localStorage`’ı domain için temizleyin.

## Rotalar

- `/` — Landing  
- `/login`, `/register`  
- `/projects`, `/projects/:id`  
- `/dashboard/student`, `/dashboard/business`, `/dashboard/admin`  

---

Sunum için öneri akışı: Landing → Demo öğrenci → önerilen projeler ve AI skoru → proje detayında başvuru → işletme panelinde aday sıralaması ve başvuru durumu → yönetimde proje onayı ve istatistikler.
