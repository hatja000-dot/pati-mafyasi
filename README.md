# 🎲 ASO'NUN BOARDGAMESİ — Çok Oyunlu Online Masa Oyunu Platformu

Tek lobi, tek oda kodu, tek link altında birden fazla gerçek zamanlı online masa oyunu!

## Dahili Oyunlar
1. **🔫 Pati Mafyası (4–8 Oyuncu • Kedi Mafyası):**
   - Bire bir **Ca$h 'n Guns 2. Edisyon** kuralları, 64 kartlık ganimet destesi, 16 özel pati gücü, 3D WebGL (Three.js) masaüstü ve blöf yapan akıllı botlar.
2. **🦴 HavPoly (2–6 Oyuncu • Köpek Monopoly):**
   - 40 karelik köpek mahallesi tahtası, 8 özel köpek avatarı, 16 Hav Şans + 16 Kemik Sandığı kartı, çift zar & Barınak (Kodes), açık artırma, eşit kurallı Kulübe/Villa inşası, ipotek, oyuncular arası takas ve akıllı köpek botları.

## Tek Çatı Lobi Özellikleri
- Lobi kurarken oynanacak oyunu seç (**Pati Mafyası** veya **HavPoly**).
- Oyun bitip lobiye dönünce oda dağılmadan kurucu üst bardan diğer oyuna geçebilir.
- **Sıfır Harici Bağımlılık:** Sadece Python 3.11 standart kütüphanesi ile çalışır (`pip install` gerektirmez).

## Çalıştırma

### 1) Kendi Bilgisayarından Anında Online Linkle Oynamak
`online_baslat.bat` dosyasına çift tıkla veya:
```powershell
python server.py --online
```

### 2) 7/24 Kalıcı Ücretsiz Web Linki (Render.com)
Proje `render.yaml`, `Dockerfile`, `Procfile` ve `/health` ile Render'a doğrudan hazırdır:
1. GitHub'daki `pati-mafyasi` reposuna gönder (`git push origin main`).
2. https://dashboard.render.com adresinden GitHub ile giriş yap → **New +** → **Blueprint** → `pati-mafyasi` reposunu seç → **Apply** (zaten bağlıysa her `git push` sonrası otomatik güncellenir).

## Testleri Çalıştırma
```powershell
python tests/test_engine.py
python tests/test_hub_and_havpoly.py
```
