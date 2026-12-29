# 🐾 PATİ MAFYASI (Ca$h 'n Guns — 2. Edisyon Kuralları)

**Ca$h 'n Guns (Second Edition)** kurallarının bire bir uygulandığı, **4–8 oyunculu** gerçek zamanlı online multiplayer web kutu oyunu — mafya kedileri temasıyla!

## Özellikler
- **Bire Bir Ca$h 'n Guns 2. Edisyon Kuralları:**
  - Tam **64 kartlık ganimet destesi** (40 Banknot, 9 Elmas + $60.000 Elmas Bonusu, 10 Tablo Seti, 2 İlk Yardım, 3 Şarjör)
  - 8 tur, 3 `BANG!` + 5 `CLICK`, Başkedi (Godfather) ayrıcalığı, 1-2-3 Nişan Alma & Cesaret Testi, eşzamanlı çatışma çözümü, gizli blöf koruması
  - **16 resmi Özel Karakter Gücünün tamamı** (lobide açılıp kapatılabilir)
- **3D WebGL (Three.js) Masaüstü:** 3D poker masası, şapkalı/gözlüklü 3D mafya kedi figürleri, hedeflere dönen 3D silahlar & lazer nişan çizgileri, 3D tıklanabilir ganimetler, eğilme/vurulma/kıvılcım animasyonları ve serbest kamera döndürme
- **Gerçek Zamanlı Online Multiplayer:** Oda kodu ve düz HTTPS linkiyle başka şehirlerdeki (ör. Ankara ↔ Tokat) arkadaşlarla telefon/PC'den doğrudan oynama
- **Blöf Yapan Akıllı Botlar:** 4–8 kişi şartını kolayca doldurmak veya tek başına oynamak için boş koltuklara bot ekleme
- **Sıfır Harici Bağımlılık:** Sadece Python 3.11 standart kütüphanesi ile çalışır (`pip install` gerektirmez!)

## Çalıştırma

### 1) Başka Şehirdeki Arkadaşlarla Online Oynamak (Önerilen)
Klasördeki `online_baslat.bat` dosyasına çift tıkla **veya** terminalde çalıştır:

```powershell
cd C:\Users\batu0\.gemini\antigravity\scratch\pati-mafyasi
python server.py --online
```

Sunucu otomatik olarak bir **HTTPS online link** (`https://....lhr.life`) açar.
- Sen tarayıcında `http://localhost:8765` adresini açıp **Yeni Soygun Odası Kur** de.
- Lobideki **📋 Davet Linki Kopyala** butonuna basıp linki WhatsApp/Discord'dan arkadaşlarına gönder! (Arkadaşın ister telefondan ister bilgisayardan, başka şehirde olsa bile doğrudan odana katılır.)

### 2) Sadece Yerel / Aynı Wi-Fi'de Oynamak
```powershell
python server.py
```

## 7/24 Kalıcı Ücretsiz Yayınlama (Render.com — Bilgisayar Kapalıyken Bile Çalışır)

Proje `render.yaml`, `Dockerfile`, `Procfile` ve `/health` kontrol noktasıyla buluta hazır durumdadır (ek paket veya kredi kartı gerektirmez):

1. GitHub'da `pati-mafyasi` adında boş bir repo oluştur (https://github.com/new).
2. Proje klasöründe şu iki komutu çalıştır:
   ```powershell
   git remote add origin https://github.com/hatja000-dot/pati-mafyasi.git
   git push -u origin main
   ```
3. https://dashboard.render.com adresinde GitHub ile giriş yap → **New +** → **Blueprint** → `pati-mafyasi` reposunu seç → **Apply**.
4. ~30 saniye içinde kalıcı linkin hazır olur (örn: `https://pati-mafyasi.onrender.com`)! Artık Ankara'dan da Tokat'tan da her zaman aynı linkten oynayabilirsiniz.

## Testleri Çalıştırma

```powershell
python tests/test_engine.py
```
