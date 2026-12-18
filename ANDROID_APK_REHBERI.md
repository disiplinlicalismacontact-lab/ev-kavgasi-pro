# Ev Kavgası Pro 3D — GitHub + Kişisel Android APK Rehberi

Bu proje **mağazada yayınlama zorunluluğu olmadan**, doğrudan kendi GitHub hesabından otomatik `.apk` üretip telefonuna/tabletine kurman için hazırlandı.

## 1. GitHub'a Nasıl Bağlayıp APK Üretirsin?
1. GitHub'da kendi hesabında **Private (Gizli)** veya **Public** yeni bir repo oluştur (ör. `ev-kavgasi-pro`).
2. `C:\Users\disip\.gemini\antigravity\scratch\ev-kavgasi-pro` klasöründe şu komutları çalıştır:
   ```bash
   git init
   git add .
   git commit -m "Ev Kavgasi Pro 3D ilk surum"
   git branch -M main
   git remote add origin https://github.com/<KULLANICI_ADIN>/ev-kavgasi-pro.git
   git push -u origin main
   ```
3. GitHub'da reponun **Actions** sekmesine gir -> **Build Android APK** iş akışı otomatik başlar (veya **Run workflow** ile başlat).
4. ~2 dakika sonra en altta **Artifacts -> `ev-kavgasi-pro-3d-apk`** dosyasını indir, içindeki `app-debug.apk`'yı telefonuna kur!

## 2. Telefon Isınma Koruması
- Telefonda açılışta otomatik **Serin (40 FPS)** modu aktiftir.
- Menü altındaki butonla **Serin (40 FPS) / Dengeli (50 FPS) / Ultra (60 FPS)** arasında geçiş yapabilirsin.

## 3. Güncelleme İstediğinde
Bana "şu özelliği ekle / güncelle" dediğinde ben bu klasörü güncelleyip `git push` yapmanı söylerim; GitHub Actions otomatik yeni `.apk` üretir.
