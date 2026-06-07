# Çiçek Tanıma Projesi

Teachable Machine ile eğitilmiş bir model kullanarak çiçekleri kameradan tanıyan mobil uygulama ve Node.js API sunucusu.

## Gereksinimler

- [Node.js](https://nodejs.org/) 18 veya üzeri
- [Expo Go](https://expo.dev/go) (telefonda test için) veya Android emülatör
- Telefon ve bilgisayar **aynı Wi‑Fi ağında** olmalı

## Hızlı başlangıç

### 1. Backend (API sunucusu)

```bash
cd backend
npm install
npm start
```

Sunucu `http://0.0.0.0:3000` üzerinde dinler. Sağlık kontrolü: [http://localhost:3000/health](http://localhost:3000/health)

### 2. Bilgisayar IP adresinizi bulun

Windows PowerShell:

```powershell
ipconfig
```

`IPv4 Address` satırındaki adresi not edin (ör. `192.168.1.23`).

### 3. Frontend (mobil uygulama)

`frontend` klasöründe API adresini ayarlayın. `app.config.js` içindeki `extra.apiUrl` değerini kendi IP’nizle güncelleyin veya ortam değişkeni kullanın:

```bash
cd frontend
npm install
set EXPO_PUBLIC_API_URL=http://192.168.1.23:3000
npm start
```

Expo QR kodunu telefonunuzla tarayın (Expo Go ile) veya emülatörde `a` (Android) tuşuna basın.

## Model dosyaları

`backend` klasöründe şunlar olmalı:

| Dosya | Açıklama |
|-------|----------|
| `model.json` | Model yapısı |
| `weights.bin` | Model ağırlıkları |
| `metadata.json` | Çiçek sınıf isimleri |

Teachable Machine’den **TensorFlow.js** formatında export edip bu üç dosyayı `backend` içine kopyalayın.

## Tanınan çiçekler

afrika_papatyasi, aycicegi, begonvil, dikenli_tac, gul, lale, menekse, nergis, papatya, sarmasik_gul

## Sorun giderme

| Sorun | Çözüm |
|-------|--------|
| Bağlantı hatası | Backend çalışıyor mu? IP doğru mu? Aynı Wi‑Fi mi? |
| Model yüklenmedi | `weights.bin` `backend` klasöründe mi? |
| Android HTTP engeli | `app.json` içinde `usesCleartextTraffic: true` zaten ayarlı |
| Port 8081 dolu | `npx expo start --port 8082` |

## Proje yapısı

```
CicekTanimaProjesi/
├── backend/          # Express + TensorFlow.js API
│   ├── index.js
│   ├── model.json
│   ├── weights.bin
│   └── metadata.json
└── frontend/         # Expo React Native uygulaması
    ├── App.js
    └── app.config.js
```
