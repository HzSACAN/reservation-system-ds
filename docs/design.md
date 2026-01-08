# Sistem Tasarımı

Bu dokümanda sistemin mimarisi, modüller ve veri akışı açıklanmaktadır.

## 1. Mimari Genel Bakış

```
┌─────────────────────────────────────────────────────────────┐
│                         CLIENT                               │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐         │
│  │  Dashboard  │  │  Create     │  │  Waitlist   │         │
│  │  Page       │  │  Reservation│  │  Page       │         │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘         │
│         │                │                │                 │
│         └────────────────┼────────────────┘                 │
│                          │                                  │
│                   ┌──────▼──────┐                          │
│                   │  API Client │                          │
│                   └──────┬──────┘                          │
└──────────────────────────┼──────────────────────────────────┘
                           │ HTTP/REST
┌──────────────────────────▼──────────────────────────────────┐
│                     EXPRESS SERVER                           │
│                   ┌──────────────┐                          │
│                   │    Routes    │                          │
│                   └──────┬───────┘                          │
│                          │                                  │
│  ┌───────────────────────┼───────────────────────┐         │
│  │              SERVICE LAYER                     │         │
│  │  ┌─────────────┐  ┌─────────────┐             │         │
│  │  │ Reservation │  │ Suggestion  │             │         │
│  │  │ Service     │  │ Service     │             │         │
│  │  └──────┬──────┘  └──────┬──────┘             │         │
│  │         │                │                     │         │
│  │  ┌──────▼──────┐  ┌──────▼──────┐             │         │
│  │  │IntervalTree │  │   Graph     │             │         │
│  │  │   (AVL)     │  │  Dijkstra   │             │         │
│  │  └─────────────┘  └─────────────┘             │         │
│  │                                                │         │
│  │  ┌─────────────┐  ┌─────────────┐             │         │
│  │  │ Waitlist    │  │  UndoRedo   │             │         │
│  │  │ Service     │  │  Service    │             │         │
│  │  └──────┬──────┘  └──────┬──────┘             │         │
│  │         │                │                     │         │
│  │  ┌──────▼──────┐  ┌──────▼──────┐             │         │
│  │  │   Queue     │  │   Stacks    │             │         │
│  │  │   (FIFO)    │  │ (Undo/Redo) │             │         │
│  │  └─────────────┘  └─────────────┘             │         │
│  └────────────────────────────────────────────────┘         │
│                          │                                  │
│                   ┌──────▼──────┐                          │
│                   │ IO Service  │                          │
│                   └──────┬──────┘                          │
└──────────────────────────┼──────────────────────────────────┘
                           │
                    ┌──────▼──────┐
                    │    DATA     │
                    │ (JSON/CSV)  │
                    └─────────────┘
```

## 2. Modüller

### 2.1 Core (Veri Yapıları)

#### IntervalTree (AVL-Based)
```typescript
// Node yapısı
interface IntervalNode {
  interval: { start, end, data };
  maxEnd: number;    // Subtree'deki max end
  height: number;    // AVL dengesi için
  left, right: IntervalNode | null;
}
```

**Önemli metodlar:**
- `insert()`: AVL rotasyonları ile dengeli ekleme
- `delete()`: Silme + rebalance
- `hasOverlap()`: O(log n) çakışma kontrolü
- `findOverlaps()`: Tüm çakışan aralıkları bul

#### Graph + Dijkstra
```typescript
// Adjacency list temsili
adjacencyList: Map<nodeId, Map<neighborId, weight>>
```

**Dijkstra akışı:**
1. Başlangıç node'undan tüm mesafeleri ∞ yap
2. Başlangıç mesafesi = 0
3. En küçük mesafeli ziyaret edilmemiş node'u seç
4. Komşularının mesafelerini güncelle
5. Tüm node'lar ziyaret edilene kadar tekrarla

### 2.2 Services

#### ReservationService
- Her oda için ayrı IntervalTree
- MinHeap ile en erken biten rezervasyon
- Sıralı listeler (Mergesort/Quicksort)

```typescript
class ReservationService {
  roomTrees: Map<roomId, IntervalTree>;
  endTimeHeap: MinHeap<Reservation>;
  sortedByStart: Reservation[];
}
```

#### SuggestionService
Çakışma durumunda alternatif önerileri:

1. **Alternatif Oda:**
   - Kapasite/özellik filtrele
   - Çakışma olmayan odaları bul
   - Dijkstra ile mesafeleri hesapla
   - Mesafeye göre sırala

2. **Alternatif Zaman:**
   - O günün rezervasyonlarını al
   - Boş slotları hesapla
   - İstenen süreye uyanları filtrele
   - İstenen zamana yakınlığa göre sırala

#### WaitlistService
FIFO Queue ile:
1. `add()`: Kuyruğa ekle
2. `processQueue()`: İptal sonrası sırayla dene
3. Uygun olan ilk talep için rezervasyon oluştur

#### UndoRedoService
İki Stack:
```
[undoStack] ← recordOperation()
           ↔ undo() → [redoStack]
           ← redo() ←
```

### 2.3 IO

- JSON import/export (rooms, reservations, graph, waitlist)
- CSV export (rooms, reservations)
- Validasyon + hata mesajları

## 3. Veri Akışı

### Rezervasyon Oluşturma
```
1. Client → POST /api/reservations
2. Routes → reservationService.create()
3. ReservationService:
   a. getTree(roomId)
   b. tree.hasOverlap(start, end)
   c. Çakışma var? → return conflicts + suggestions
   d. Çakışma yok? → tree.insert() + heap.insert()
4. undoRedoService.recordCreate()
5. ioService.saveReservations()
6. Response → Client
```

### Rezervasyon İptal
```
1. DELETE /api/reservations/:id
2. reservationService.delete()
3. undoRedoService.recordDelete()
4. waitlistService.processQueue()  ← Otomatik atama!
5. Eşleşme varsa → yeni rezervasyon oluştur
6. Response (with waitlist matches)
```

### Alternatif Öneri
```
1. POST /api/suggest
2. suggestionService.suggestAll():
   a. suggestAlternativeRooms():
      - roomService.filterRooms(capacity, features)
      - reservationService.hasConflict() check
      - graph.dijkstra(originLocationNodeId)
      - Sort by distance
   b. suggestAlternativeTimeSlots():
      - reservationService.getRoomReservationsForDay()
      - Calculate free slots
      - Sort by proximity to desired time
3. Response
```

## 4. GUI Ekranları

### Dashboard
- İstatistikler (oda, rezervasyon, bekleme sayıları)
- Tarih ve oda seçici
- Günlük rezervasyon listesi (timeline)
- Oda durumu özeti (dolu/boş saatler)
- Undo/Redo butonları

### Rezervasyon Oluştur
- Form: oda, başlık, kişi, tarih/saat
- Oda bilgi kartı
- Çakışma durumunda:
  - Çakışan rezervasyonlar listesi
  - Alternatif oda önerileri (Dijkstra sonuçları)
  - Alternatif zaman önerileri
  - Bekleme listesine ekle butonu

### Bekleme Listesi
- Talep tablosu (sıra, kişi, oda, zaman)
- "Dene" ve "Sil" aksiyonları
- "Tümünü Dene" butonu
- FIFO açıklaması

## 5. Teknoloji Stack

| Katman | Teknoloji |
|--------|-----------|
| Dil | TypeScript |
| Backend | Express.js |
| Frontend | Vite + Vanilla TS |
| Test | Vitest |
| Veri | JSON dosyaları |

## 6. Dosya Yapısı

```
src/
├── core/
│   ├── interval-tree.ts   # AVL Interval Tree
│   ├── min-heap.ts        # Min-Heap
│   ├── stack.ts           # Stack
│   ├── queue.ts           # Queue
│   └── graph.ts           # Graph + Dijkstra
├── algorithms/
│   ├── sorting.ts         # Mergesort, Quicksort, Heapsort
│   └── search.ts          # Binary Search
├── models/
│   └── models.ts          # Room, Reservation, WaitlistRequest
├── services/
│   ├── room-service.ts
│   ├── reservation-service.ts
│   ├── waitlist-service.ts
│   ├── undo-redo-service.ts
│   ├── suggestion-service.ts
│   └── availability-service.ts
├── io/
│   └── io-service.ts      # JSON/CSV import/export
└── cli/
    ├── cli.ts             # Menü sistemi
    └── demo.ts            # Demo senaryosu
```
