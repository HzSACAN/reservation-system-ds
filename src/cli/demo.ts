// Demo Script - Otomatik demo senaryosu

import { RoomService, ReservationService, WaitlistService, UndoRedoService, SuggestionService, AvailabilityService } from '../services/index.js';
import { IOService } from '../io/index.js';
import type { Reservation, WaitlistRequest } from '../models/index.js';

console.log('🎬 REZERVASYON SİSTEMİ - OTOMATİK DEMO');
console.log('═'.repeat(60));

// Servisleri başlat
const ioService = new IOService();
const roomService = new RoomService();
const reservationService = new ReservationService();
const waitlistService = new WaitlistService(reservationService, roomService);
const undoRedoService = new UndoRedoService(reservationService);
const suggestionService = new SuggestionService(roomService, reservationService);
const availabilityService = new AvailabilityService(roomService, reservationService);

// Veri yükle
console.log('\n📂 Veriler yükleniyor...');
const roomsResult = ioService.loadRooms();
if (roomsResult.success && roomsResult.data) {
  roomService.loadFromJson(roomsResult.data);
  console.log(`   ✓ ${roomsResult.data.length} oda yüklendi`);
}

const reservationsResult = ioService.loadReservations();
if (reservationsResult.success && reservationsResult.data) {
  reservationService.loadFromJson(reservationsResult.data);
  console.log(`   ✓ ${reservationsResult.data.length} rezervasyon yüklendi`);
}

const graphResult = ioService.loadGraph();
if (graphResult.success && graphResult.data && graphResult.data[0]) {
  suggestionService.loadGraph(graphResult.data[0]);
  console.log(`   ✓ Graf yüklendi`);
}

// Demo adımları
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function runDemo() {
  console.log('\n' + '─'.repeat(60));
  console.log('📋 DEMO ADIMLARI');
  console.log('─'.repeat(60));

  // 1. Mevcut odaları göster
  console.log('\n1️⃣  ODALAR');
  roomService.getAllRooms().forEach(room => {
    console.log(`    [${room.id}] ${room.name} (Kapasite: ${room.capacity})`);
  });

  await sleep(500);

  // 2. Yeni rezervasyon oluştur
  console.log('\n2️⃣  YENİ REZERVASYON OLUŞTUR');
  const newRes: Reservation = {
    id: `demo-${Date.now()}`,
    roomId: 'room-1',
    title: 'Veri Yapıları Sunumu',
    owner: 'Dr. Algoritma',
    start: '2026-01-10T14:00:00+03:00',
    end: '2026-01-10T15:30:00+03:00',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  
  let result = reservationService.create(newRes);
  if (result.success) {
    undoRedoService.recordCreate(newRes);
    console.log(`    ✓ Oluşturuldu: "${newRes.title}"`);
    console.log(`      Oda: ${newRes.roomId} | ${newRes.start.split('T')[1].slice(0,5)} - ${newRes.end.split('T')[1].slice(0,5)}`);
  }

  await sleep(500);

  // 3. Çakışan rezervasyon dene
  console.log('\n3️⃣  ÇAKIŞMA TESTİ');
  const conflictRes: Reservation = {
    id: `conflict-${Date.now()}`,
    roomId: 'room-1',
    title: 'Çakışan Toplantı',
    owner: 'Bay Çakışma',
    start: '2026-01-10T14:30:00+03:00',
    end: '2026-01-10T16:00:00+03:00',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  result = reservationService.create(conflictRes);
  if (!result.success) {
    console.log('    ❌ Çakışma tespit edildi!');
    console.log('    📍 Çakışan: ' + result.conflicts?.[0]?.title);
  }

  await sleep(500);

  // 4. Dijkstra ile alternatif oda öner
  console.log('\n4️⃣  ALTERNATİF ODA ÖNERİSİ (Dijkstra)');
  const suggestions = suggestionService.suggestAll('room-1', conflictRes.start, conflictRes.end);
  
  if (suggestions.alternativeRooms.length > 0) {
    console.log('    En yakın uygun odalar:');
    suggestions.alternativeRooms.slice(0, 3).forEach((alt, i) => {
      console.log(`      ${i + 1}. ${alt.room.name} - Mesafe: ${alt.distance}m`);
      console.log(`         Yol: ${alt.path.join(' → ')}`);
    });
  }

  await sleep(500);

  // 5. Alternatif zaman öner
  console.log('\n5️⃣  ALTERNATİF ZAMAN ÖNERİSİ');
  if (suggestions.alternativeTimeSlots.length > 0) {
    console.log('    Uygun zaman dilimleri:');
    suggestions.alternativeTimeSlots.slice(0, 3).forEach((slot, i) => {
      const start = new Date(slot.start).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
      const end = new Date(slot.end).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
      console.log(`      ${i + 1}. ${start} - ${end}`);
    });
  }

  await sleep(500);

  // 6. Undo/Redo test
  console.log('\n6️⃣  UNDO/REDO TESTİ');
  console.log('    Undo stack: ' + undoRedoService.undoCount() + ' işlem');
  
  const undoResult = undoRedoService.undo();
  if (undoResult.success) {
    console.log(`    ↩️ Geri alındı: ${undoResult.operation?.reservation.title}`);
  }
  
  const redoResult = undoRedoService.redo();
  if (redoResult.success) {
    console.log(`    ↪️ Yeniden yapıldı: ${redoResult.operation?.reservation.title}`);
  }

  await sleep(500);

  // 7. Bekleme listesi test
  console.log('\n7️⃣  BEKLEME LİSTESİ TESTİ');
  const waitReq: WaitlistRequest = {
    id: `wait-${Date.now()}`,
    roomId: 'room-1',
    minCapacity: 5,
    features: [],
    desiredStart: '2026-01-10T14:00:00+03:00',
    desiredEnd: '2026-01-10T15:30:00+03:00',
    owner: 'Bekleyen Öğrenci',
    createdAt: new Date().toISOString(),
  };
  waitlistService.add(waitReq);
  console.log(`    ⏳ Bekleme listesine eklendi: ${waitReq.owner}`);
  console.log(`    📋 Bekleme listesi boyutu: ${waitlistService.size()}`);

  await sleep(500);

  // 8. İptal ve otomatik atama
  console.log('\n8️⃣  İPTAL VE OTOMATİK ATAMA');
  const deleted = reservationService.delete(newRes.id);
  if (deleted) {
    console.log(`    🗑️ İptal edildi: ${deleted.title}`);
    
    const matches = waitlistService.processQueue();
    if (matches.length > 0) {
      console.log('    🎉 Otomatik atama yapıldı!');
      matches.forEach(m => {
        console.log(`       ${m.request.owner} → ${m.reservation?.roomId}`);
      });
    }
  }

  await sleep(500);

  // 9. Min-Heap test
  console.log('\n9️⃣  MIN-HEAP TESTİ');
  const earliest = reservationService.getEarliestEnding();
  if (earliest) {
    console.log(`    ⏰ En erken biten rezervasyon:`);
    console.log(`       ${earliest.title} - ${earliest.end.split('T')[1].slice(0,5)}`);
  }

  await sleep(500);

  // 10. Sıralama testleri
  console.log('\n🔟  SIRALAMA TESTLERİ');
  const sorted = reservationService.getSortedByStartTime();
  console.log('    Mergesort ile sıralanmış (startTime):');
  sorted.slice(0, 3).forEach(r => {
    console.log(`      - ${r.title} (${r.start.split('T')[0]})`);
  });

  const sortedByRoom = reservationService.getSortedByRoomAndTime();
  console.log('    Quicksort ile sıralanmış (roomId + startTime):');
  sortedByRoom.slice(0, 3).forEach(r => {
    console.log(`      - [${r.roomId}] ${r.title}`);
  });

  // Özet
  console.log('\n' + '═'.repeat(60));
  console.log('📊 DEMO ÖZET');
  console.log('═'.repeat(60));
  console.log(`    ✓ AVL Interval Tree: Çakışma kontrolü O(log n)`);
  console.log(`    ✓ Dijkstra: En yakın alternatif oda bulma`);
  console.log(`    ✓ Stack: Undo/Redo işlemleri`);
  console.log(`    ✓ Queue: FIFO bekleme listesi`);
  console.log(`    ✓ Min-Heap: En erken biten rezervasyon O(1)`);
  console.log(`    ✓ Mergesort: startTime sıralaması O(n log n)`);
  console.log(`    ✓ Quicksort: roomId+startTime sıralaması O(n log n)`);
  console.log(`    ✓ Binary Search: Gün içi rezervasyon bulma O(log n)`);
  console.log('\n🎉 Demo tamamlandı!\n');
}

runDemo();
