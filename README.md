# Randevu/Salon Rezervasyon Sistemi

TypeScript ile geliştirilmiş kapsamlı bir rezervasyon sistemi. AVL-based Interval Tree, Dijkstra, Stack/Queue, Min-Heap ve diğer veri yapıları kullanılarak oluşturulmuştur.

## 🚀 Özellikler

- **Çoklu Oda Yönetimi**: Birden fazla oda/salon için rezervasyon oluşturma, iptal etme, güncelleme
- **Çakışma Kontrolü**: AVL-based Interval Tree ile O(log n) çakışma tespiti
- **Akıllı Öneriler**: Dijkstra algoritması ile en yakın alternatif oda önerisi
- **Bekleme Listesi**: FIFO Queue ile otomatik atama
- **Undo/Redo**: İki Stack ile işlem geri alma/yeniden yapma
- **CLI & GUI**: Hem komut satırı hem web arayüzü

## 📦 Kurulum

```bash
# Bağımlıkları yükle
npm install

# Client bağımlıklarını yükle
cd client && npm install && cd ..
```

## 🖥️ Çalıştırma

### CLI (Komut Satırı)
```bash
npm run dev:cli
```

### GUI (Web Arayüzü)
```bash
# Backend ve frontend'i birlikte başlat
npm run dev

# Veya ayrı ayrı:
npm run dev:server  # Backend (http://localhost:3000)
npm run dev:client  # Frontend (http://localhost:5173)
```

### Demo
```bash
npm run demo
```

### Testler
```bash
npm test
```

### Dışa Aktarma
```bash
npm run export
```

## 📁 Proje Yapısı

```
reservation-system/
├── src/
│   ├── core/              # Temel veri yapıları
│   │   ├── interval-tree.ts  # AVL Interval Tree
│   │   ├── min-heap.ts       # Min-Heap
│   │   ├── stack.ts          # Stack
│   │   ├── queue.ts          # Queue
│   │   └── graph.ts          # Graph + Dijkstra
│   ├── algorithms/        # Sıralama ve arama
│   │   ├── sorting.ts        # Mergesort, Quicksort, Heapsort
│   │   └── search.ts         # Binary Search
│   ├── models/            # Veri modelleri
│   ├── services/          # İş mantığı
│   ├── io/                # Dosya işlemleri
│   └── cli/               # CLI arayüzü
├── server/                # Express API
├── client/                # Vite GUI
├── data/                  # JSON verileri
├── export/                # Dışa aktarım
├── docs/                  # Dokümantasyon
└── tests/                 # Testler
```

## 🎯 CLI Komutları

| Numara | Komut |
|--------|-------|
| 1 | Odaları Listele |
| 2 | Oda Ekle |
| 3 | Rezervasyon Oluştur |
| 4 | Rezervasyon Güncelle |
| 5 | Rezervasyon İptal |
| 6 | Uygunluk Sorgusu |
| 7 | Alternatif Öner |
| 8 | Bekleme Listesine Ekle |
| 9 | Bekleme Listesini Göster |
| 10 | Undo (Geri Al) |
| 11 | Redo (Yeniden Yap) |
| 12 | Dışa Aktar |
| 13 | Demo Senaryosu |
| 0 | Çıkış |

## 🌐 API Endpoints

### Odalar
- `GET /api/rooms` - Tüm odaları getir
- `GET /api/rooms/:id` - Belirli odayı getir

### Rezervasyonlar
- `GET /api/reservations` - Rezervasyonları getir
- `POST /api/reservations` - Yeni rezervasyon oluştur
- `PUT /api/reservations/:id` - Rezervasyon güncelle
- `DELETE /api/reservations/:id` - Rezervasyon sil

### Uygunluk
- `POST /api/availability` - Uygunluk kontrolü
- `GET /api/availability/summary` - Günlük özet

### Öneriler
- `POST /api/suggest` - Alternatif oda/zaman önerisi

### Bekleme Listesi
- `GET /api/waitlist` - Bekleme listesini getir
- `POST /api/waitlist` - Bekleme listesine ekle
- `DELETE /api/waitlist/:id` - Bekleme listesinden sil
- `POST /api/waitlist/retry` - Tüm talepleri dene

### Undo/Redo
- `POST /api/undo` - Geri al
- `POST /api/redo` - Yeniden yap
- `GET /api/undo-redo/status` - Durum bilgisi

## 📊 Veri Yapıları ve Algoritmalar

| Veri Yapısı | Kullanım Alanı | Karmaşıklık |
|-------------|----------------|-------------|
| AVL Interval Tree | Çakışma kontrolü | O(log n) insert/delete/search |
| Min-Heap | En erken biten rezervasyon | O(log n) insert, O(1) peek |
| Stack | Undo/Redo | O(1) push/pop |
| Queue | Bekleme listesi | O(1) enqueue/dequeue |
| Graph + Dijkstra | En yakın oda | O((V+E) log V) |
| Mergesort | startTime sıralama | O(n log n) |
| Quicksort | roomId+time sıralama | O(n log n) |
| Binary Search | Gün içi arama | O(log n) |

## 📝 Lisans

MIT
