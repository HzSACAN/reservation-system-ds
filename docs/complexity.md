# Karmaşıklık Analizi

Bu dokümanda projede kullanılan veri yapıları ve algoritmaların zaman ve alan karmaşıklıkları açıklanmaktadır.

## 1. AVL-Based Interval Tree

Çakışma kontrolü için kullanılan dengelenmiş arama ağacı.

| Operasyon | Zaman | Alan | Açıklama |
|-----------|-------|------|----------|
| `insert` | O(log n) | O(1) | AVL rotasyonları ile dengeli ekleme |
| `delete` | O(log n) | O(1) | AVL rotasyonları ile dengeli silme |
| `hasOverlap` | O(log n) | O(1) | Tek çakışma kontrolü |
| `findOverlaps` | O(k log n) | O(k) | k = bulunan çakışma sayısı |
| `getIntervalsInRange` | O(k + log n) | O(k) | Belirli aralıktaki tüm interval'lar |

**Neden AVL?**
- BST'nin worst case O(n) olmasını önler
- Dengeleme garantisi: height ≤ 1.44 log n
- maxEnd alanı ile interval overlap sorguları optimize

## 2. Min-Heap

"En erken biten rezervasyon" sorguları için priority queue.

| Operasyon | Zaman | Alan | Açıklama |
|-----------|-------|------|----------|
| `insert` | O(log n) | O(1) | Heapify-up |
| `extractMin` | O(log n) | O(1) | Heapify-down |
| `peek` | O(1) | O(1) | Root erişimi |
| `remove` | O(n) | O(1) | Lineer arama + heapify |
| `buildHeap` | O(n) | O(1) | Bottom-up construction |

**Kullanım:**
- En erken biten rezervasyonu O(1)'de bul
- "En yakın boşalan oda" sorguları

## 3. Stack (Undo/Redo)

LIFO yapısı ile işlem geçmişi yönetimi.

| Operasyon | Zaman | Alan | Açıklama |
|-----------|-------|------|----------|
| `push` | O(1) | O(1) | Üste ekle |
| `pop` | O(1) | O(1) | Üstten çıkar |
| `peek` | O(1) | O(1) | Üsttekini gör |
| `isEmpty` | O(1) | O(1) | Boşluk kontrolü |

**Uygulama:**
- 2 Stack: undoStack + redoStack
- CREATE → undo = DELETE
- DELETE → undo = CREATE
- Yeni işlem → redoStack.clear()

## 4. Queue (Waitlist)

FIFO yapısı ile bekleme listesi.

| Operasyon | Zaman | Alan | Açıklama |
|-----------|-------|------|----------|
| `enqueue` | O(1)* | O(1) | Sona ekle |
| `dequeue` | O(1) | O(1) | Baştan çıkar |
| `peek` | O(1) | O(1) | Baştakini gör |
| `remove` | O(n) | O(1) | Belirli elemanı sil |

*Amortized - array resize durumunda O(n)

**FIFO garantisi:**
- İlk gelen talep, ilk değerlendirilir
- İptal sonrası otomatik atama sıralı yapılır

## 5. Graph + Dijkstra

Oda konumları için weighted graph ve en kısa yol bulma.

| Operasyon | Zaman | Alan | Açıklama |
|-----------|-------|------|----------|
| `addNode` | O(1) | O(1) | Node ekleme |
| `addEdge` | O(1) | O(1) | Edge ekleme |
| `dijkstra` | O((V+E) log V)* | O(V) | Tüm mesafeler |
| `getDistance` | O((V+E) log V) | O(V) | İki nokta arası |
| `findNearestNodes` | O((V+E) log V + V log V) | O(V) | En yakın N node |

*Basit implementasyon: O(V²), Min-Heap ile: O((V+E) log V)

**Alternatif oda önerisi:**
1. Dijkstra ile başlangıç noktasından mesafeler hesapla
2. Kapasite/özellik filtresi uygula
3. Çakışma olmayan odaları bul
4. Mesafeye göre sırala

## 6. Sıralama Algoritmaları

### Mergesort (startTime)

| Metrik | Değer |
|--------|-------|
| Best Case | O(n log n) |
| Average Case | O(n log n) |
| Worst Case | O(n log n) |
| Alan | O(n) |
| Stable | ✓ |

**Neden Mergesort?**
- Garantili O(n log n)
- Stable sort (aynı start time'larda sıra korunur)

### Quicksort (roomId + startTime)

| Metrik | Değer |
|--------|-------|
| Best Case | O(n log n) |
| Average Case | O(n log n) |
| Worst Case | O(n²) |
| Alan | O(log n) |
| Stable | ✗ |

**Neden Quicksort?**
- Ortalama durumda hızlı
- In-place (düşük bellek)
- Cache-friendly

### Heapsort (endTime)

| Metrik | Değer |
|--------|-------|
| Best Case | O(n log n) |
| Average Case | O(n log n) |
| Worst Case | O(n log n) |
| Alan | O(1) |
| Stable | ✗ |

## 7. Binary Search

Sıralı listede arama.

| Operasyon | Zaman | Açıklama |
|-----------|-------|----------|
| `lowerBound` | O(log n) | ≥ target olan ilk indeks |
| `upperBound` | O(log n) | > target olan ilk indeks |
| `exactSearch` | O(log n) | Tam eşleşme |

**Kullanım:**
- Gün içi rezervasyon aralığını bul
- Sıralı listede hızlı arama

## 8. Özet Tablo

| Yapı/Algoritma | Insert | Delete | Search | Space |
|----------------|--------|--------|--------|-------|
| AVL Interval Tree | O(log n) | O(log n) | O(log n) | O(n) |
| Min-Heap | O(log n) | O(log n)* | O(n) | O(n) |
| Stack | O(1) | O(1) | - | O(n) |
| Queue | O(1) | O(1) | O(n) | O(n) |
| Graph (adjacency list) | O(1) | O(E) | O(V+E) | O(V+E) |
| Dijkstra | - | - | O((V+E)logV) | O(V) |
| Mergesort | - | - | O(n log n) | O(n) |
| Quicksort | - | - | O(n log n)** | O(log n) |
| Binary Search | - | - | O(log n) | O(1) |

*Arbitrary delete için O(n) arama + O(log n) heapify
**Average case, worst case O(n²)
