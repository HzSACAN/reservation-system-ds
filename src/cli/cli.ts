// CLI - Command Line Interface
// Menü sistemi ve tüm komutlar

import readlineSync from 'readline-sync';
import { RoomService, ReservationService, WaitlistService, UndoRedoService, SuggestionService, AvailabilityService } from '../services/index.js';
import { IOService, type GraphData } from '../io/index.js';
import type { Room, Reservation, WaitlistRequest } from '../models/index.js';

// Servisler
const ioService = new IOService();
const roomService = new RoomService();
const reservationService = new ReservationService();
const waitlistService = new WaitlistService(reservationService, roomService);
const undoRedoService = new UndoRedoService(reservationService);
const suggestionService = new SuggestionService(roomService, reservationService);
const availabilityService = new AvailabilityService(roomService, reservationService);

// Veri yükle
function loadData(): void {
  console.log('\n📂 Veriler yükleniyor...');
  
  // Odalar
  const roomsResult = ioService.loadRooms();
  if (roomsResult.success && roomsResult.data) {
    roomService.loadFromJson(roomsResult.data);
    console.log(`  ✓ ${roomsResult.data.length} oda yüklendi`);
  } else {
    console.log('  ⚠ Oda verisi yüklenemedi:', roomsResult.errors);
  }

  // Rezervasyonlar
  const reservationsResult = ioService.loadReservations();
  if (reservationsResult.success && reservationsResult.data) {
    reservationService.loadFromJson(reservationsResult.data);
    console.log(`  ✓ ${reservationsResult.data.length} rezervasyon yüklendi`);
  } else {
    console.log('  ⚠ Rezervasyon verisi yüklenemedi:', reservationsResult.errors);
  }

  // Graf
  const graphResult = ioService.loadGraph();
  if (graphResult.success && graphResult.data && graphResult.data[0]) {
    suggestionService.loadGraph(graphResult.data[0]);
    console.log(`  ✓ Graf yüklendi (${graphResult.data[0].nodes.length} düğüm, ${graphResult.data[0].edges.length} kenar)`);
  }

  // Bekleme listesi
  const waitlistResult = ioService.loadWaitlist();
  if (waitlistResult.success && waitlistResult.data) {
    waitlistService.loadFromJson(waitlistResult.data);
    console.log(`  ✓ ${waitlistResult.data.length} bekleme talebi yüklendi`);
  }
}

// Veri kaydet
function saveData(): void {
  console.log('\n💾 Veriler kaydediliyor...');
  ioService.saveRooms(roomService.toJson());
  ioService.saveReservations(reservationService.toJson());
  ioService.saveWaitlist(waitlistService.toJson());
  console.log('  ✓ Tüm veriler kaydedildi');
}

// Ana menü
function showMenu(): void {
  console.log('\n╔════════════════════════════════════════╗');
  console.log('║   🏢 REZERVASYON SİSTEMİ - ANA MENÜ    ║');
  console.log('╠════════════════════════════════════════╣');
  console.log('║  1. Odaları Listele                    ║');
  console.log('║  2. Oda Ekle                           ║');
  console.log('║  3. Rezervasyon Oluştur                ║');
  console.log('║  4. Rezervasyon Güncelle               ║');
  console.log('║  5. Rezervasyon İptal                  ║');
  console.log('║  6. Uygunluk Sorgusu                   ║');
  console.log('║  7. Alternatif Öner                    ║');
  console.log('║  8. Bekleme Listesine Ekle             ║');
  console.log('║  9. Bekleme Listesini Göster           ║');
  console.log('║ 10. Undo (Geri Al)                     ║');
  console.log('║ 11. Redo (Yeniden Yap)                 ║');
  console.log('║ 12. Dışa Aktar                         ║');
  console.log('║ 13. Demo Senaryosu                     ║');
  console.log('║  0. Çıkış                              ║');
  console.log('╚════════════════════════════════════════╝');
}

// 1. Odaları listele
function listRooms(): void {
  console.log('\n📋 ODALAR');
  console.log('─'.repeat(60));
  
  const rooms = roomService.getAllRooms();
  if (rooms.length === 0) {
    console.log('  Kayıtlı oda yok.');
    return;
  }

  rooms.forEach(room => {
    console.log(`  [${room.id}] ${room.name}`);
    console.log(`      Kapasite: ${room.capacity} | Özellikler: ${room.features.join(', ') || 'Yok'}`);
    console.log(`      Konum: ${room.locationNodeId}`);
  });
}

// 2. Oda ekle
function addRoom(): void {
  console.log('\n➕ ODA EKLE');
  console.log('─'.repeat(40));

  const id = readlineSync.question('ID: ');
  const name = readlineSync.question('İsim: ');
  const capacity = parseInt(readlineSync.question('Kapasite: '), 10);
  const featuresStr = readlineSync.question('Özellikler (virgülle ayır): ');
  const locationNodeId = readlineSync.question('Konum Node ID: ');

  const room: Room = {
    id,
    name,
    capacity,
    features: featuresStr ? featuresStr.split(',').map(f => f.trim()) : [],
    locationNodeId,
  };

  roomService.addRoom(room);
  saveData();
  console.log(`\n✓ Oda eklendi: ${room.name}`);
}

// 3. Rezervasyon oluştur
function createReservation(): void {
  console.log('\n📅 REZERVASYON OLUŞTUR');
  console.log('─'.repeat(40));
  
  listRooms();
  
  const roomId = readlineSync.question('\nOda ID: ');
  const room = roomService.getRoom(roomId);
  if (!room) {
    console.log('❌ Oda bulunamadı!');
    return;
  }

  const title = readlineSync.question('Başlık: ');
  const owner = readlineSync.question('Sahibi: ');
  const start = readlineSync.question('Başlangıç (YYYY-MM-DDTHH:mm): ') + ':00+03:00';
  const end = readlineSync.question('Bitiş (YYYY-MM-DDTHH:mm): ') + ':00+03:00';

  const reservation: Reservation = {
    id: `res-${Date.now()}`,
    roomId,
    title,
    owner,
    start,
    end,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const result = reservationService.create(reservation);

  if (result.success) {
    undoRedoService.recordCreate(reservation);
    saveData();
    console.log(`\n✓ Rezervasyon oluşturuldu: ${reservation.id}`);
  } else {
    console.log('\n❌ Çakışma tespit edildi!');
    result.conflicts?.forEach(c => {
      console.log(`   - ${c.title} (${c.start} - ${c.end})`);
    });
    
    const suggest = readlineSync.keyInYN('\nAlternatif önerisi görmek ister misiniz?');
    if (suggest) {
      suggestAlternatives(roomId, start, end);
    }
  }
}

// 4. Rezervasyon güncelle
function updateReservation(): void {
  console.log('\n✏️ REZERVASYON GÜNCELLE');
  console.log('─'.repeat(40));

  const reservations = reservationService.getAll();
  if (reservations.length === 0) {
    console.log('Kayıtlı rezervasyon yok.');
    return;
  }

  reservations.forEach(r => {
    console.log(`  [${r.id}] ${r.title} - ${r.roomId} (${r.start.split('T')[0]})`);
  });

  const id = readlineSync.question('\nRezervasyon ID: ');
  const existing = reservationService.get(id);
  if (!existing) {
    console.log('❌ Rezervasyon bulunamadı!');
    return;
  }

  console.log(`\nMevcut: ${existing.title} | ${existing.start} - ${existing.end}`);
  console.log('(Değiştirmek istemediğiniz alanları boş bırakın)');

  const title = readlineSync.question(`Yeni başlık [${existing.title}]: `) || existing.title;
  const startInput = readlineSync.question(`Yeni başlangıç [${existing.start}]: `);
  const endInput = readlineSync.question(`Yeni bitiş [${existing.end}]: `);

  const start = startInput ? startInput + ':00+03:00' : existing.start;
  const end = endInput ? endInput + ':00+03:00' : existing.end;

  const result = reservationService.update(id, { title, start, end });

  if (result.success && result.updated) {
    undoRedoService.recordUpdate(existing, result.updated);
    saveData();
    console.log('\n✓ Rezervasyon güncellendi');
  } else {
    console.log('\n❌ Güncelleme başarısız - çakışma var');
  }
}

// 5. Rezervasyon iptal
function cancelReservation(): void {
  console.log('\n🗑️ REZERVASYON İPTAL');
  console.log('─'.repeat(40));

  const reservations = reservationService.getAll();
  reservations.forEach(r => {
    console.log(`  [${r.id}] ${r.title} - ${r.roomId}`);
  });

  const id = readlineSync.question('\nRezervasyon ID: ');
  const deleted = reservationService.delete(id);

  if (deleted) {
    undoRedoService.recordDelete(deleted);
    
    // Bekleme listesini kontrol et
    const matches = waitlistService.processQueue();
    if (matches.length > 0) {
      console.log('\n🎉 Bekleme listesinden eşleşme yapıldı:');
      matches.forEach(m => {
        console.log(`   ${m.request.owner} -> ${m.reservation?.roomId}`);
      });
    }

    saveData();
    console.log('\n✓ Rezervasyon iptal edildi');
  } else {
    console.log('❌ Rezervasyon bulunamadı!');
  }
}

// 6. Uygunluk sorgusu
function checkAvailability(): void {
  console.log('\n🔍 UYGUNLUK SORGUSU');
  console.log('─'.repeat(40));
  
  console.log('1. Belirli oda için');
  console.log('2. Tüm odalar için');
  
  const choice = readlineSync.questionInt('Seçim: ');

  let roomId: string | undefined;
  if (choice === 1) {
    listRooms();
    roomId = readlineSync.question('Oda ID: ');
  }

  const date = readlineSync.question('Tarih (YYYY-MM-DD): ');
  const start = readlineSync.question('Başlangıç saati (HH:mm): ');
  const end = readlineSync.question('Bitiş saati (HH:mm): ');

  const startIso = `${date}T${start}:00+03:00`;
  const endIso = `${date}T${end}:00+03:00`;

  if (roomId) {
    const result = availabilityService.checkRoomAvailability(roomId, startIso, endIso);
    console.log(`\nSonuç: ${result.isAvailable ? '✓ UYGUN' : '❌ DOLU'}`);
    if (result.conflicts) {
      console.log('Çakışan rezervasyonlar:');
      result.conflicts.forEach(c => {
        console.log(`  - ${c.title} (${c.start} - ${c.end})`);
      });
    }
  } else {
    const available = availabilityService.findAvailableRooms(startIso, endIso);
    console.log(`\n✓ Uygun odalar (${available.length}):`);
    available.forEach(r => {
      console.log(`  - ${r.name} (Kapasite: ${r.capacity})`);
    });
  }
}

// 7. Alternatif öner
function suggestAlternatives(roomIdParam?: string, startParam?: string, endParam?: string): void {
  console.log('\n💡 ALTERNATİF ÖNER');
  console.log('─'.repeat(40));

  const roomId = roomIdParam || readlineSync.question('Orijinal Oda ID: ');
  const start = startParam || readlineSync.question('Başlangıç (YYYY-MM-DDTHH:mm): ') + ':00+03:00';
  const end = endParam || readlineSync.question('Bitiş (YYYY-MM-DDTHH:mm): ') + ':00+03:00';

  const suggestions = suggestionService.suggestAll(roomId, start, end);

  console.log('\n🏢 Alternatif Odalar (Dijkstra ile en yakın):');
  if (suggestions.alternativeRooms.length === 0) {
    console.log('  Uygun alternatif oda bulunamadı.');
  } else {
    suggestions.alternativeRooms.forEach((alt, i) => {
      console.log(`  ${i + 1}. ${alt.room.name} - Mesafe: ${alt.distance}m`);
      console.log(`     Yol: ${alt.path.join(' → ')}`);
    });
  }

  console.log('\n⏰ Alternatif Zaman Aralıkları:');
  if (suggestions.alternativeTimeSlots.length === 0) {
    console.log('  Uygun zaman aralığı bulunamadı.');
  } else {
    suggestions.alternativeTimeSlots.forEach((slot, i) => {
      const startTime = new Date(slot.start).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
      const endTime = new Date(slot.end).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
      console.log(`  ${i + 1}. ${startTime} - ${endTime}`);
    });
  }
}

// 8. Bekleme listesine ekle
function addToWaitlist(): void {
  console.log('\n⏳ BEKLEME LİSTESİNE EKLE');
  console.log('─'.repeat(40));

  const owner = readlineSync.question('Talep sahibi: ');
  const roomIdInput = readlineSync.question('Belirli oda ID (opsiyonel, boş bırakın): ');
  const minCapacity = parseInt(readlineSync.question('Minimum kapasite: '), 10) || 1;
  const featuresStr = readlineSync.question('Gereken özellikler (virgülle ayır, opsiyonel): ');
  const desiredStart = readlineSync.question('İstenen başlangıç (YYYY-MM-DDTHH:mm): ') + ':00+03:00';
  const desiredEnd = readlineSync.question('İstenen bitiş (YYYY-MM-DDTHH:mm): ') + ':00+03:00';

  const request: WaitlistRequest = {
    id: `wait-${Date.now()}`,
    roomId: roomIdInput || undefined,
    minCapacity,
    features: featuresStr ? featuresStr.split(',').map(f => f.trim()) : [],
    desiredStart,
    desiredEnd,
    owner,
    createdAt: new Date().toISOString(),
  };

  waitlistService.add(request);
  saveData();
  console.log(`\n✓ Bekleme listesine eklendi: ${request.id}`);
}

// 9. Bekleme listesini göster
function showWaitlist(): void {
  console.log('\n📋 BEKLEME LİSTESİ');
  console.log('─'.repeat(40));

  const requests = waitlistService.getAll();
  if (requests.length === 0) {
    console.log('Bekleme listesi boş.');
    return;
  }

  requests.forEach((req, i) => {
    console.log(`  ${i + 1}. [${req.id}] ${req.owner}`);
    console.log(`     Zaman: ${req.desiredStart} - ${req.desiredEnd}`);
    console.log(`     Kapasite: ${req.minCapacity}+ | Oda: ${req.roomId || 'Herhangi'}`);
  });
}

// 10. Undo
function undo(): void {
  const result = undoRedoService.undo();
  if (result.success) {
    saveData();
    console.log(`\n↩️ Geri alındı: ${result.operation?.type} - ${result.operation?.reservation.title}`);
  } else {
    console.log(`\n⚠ ${result.message}`);
  }
}

// 11. Redo
function redo(): void {
  const result = undoRedoService.redo();
  if (result.success) {
    saveData();
    console.log(`\n↪️ Yeniden yapıldı: ${result.operation?.type} - ${result.operation?.reservation.title}`);
  } else {
    console.log(`\n⚠ ${result.message}`);
  }
}

// 12. Dışa aktar
function exportData(): void {
  console.log('\n📤 DIŞA AKTAR');
  console.log('─'.repeat(40));

  const graphData = suggestionService.getGraph().toJson();
  const paths = ioService.exportAll(
    roomService.toJson(),
    reservationService.toJson(),
    waitlistService.toJson(),
    graphData
  );

  console.log('✓ Dosyalar oluşturuldu:');
  Object.entries(paths).forEach(([key, path]) => {
    console.log(`  - ${key}: ${path}`);
  });
}

// 13. Demo senaryosu
function runDemo(): void {
  console.log('\n🎬 DEMO SENARYOSU');
  console.log('═'.repeat(50));
  
  console.log('\n1️⃣ Yeni bir rezervasyon oluşturuyoruz...');
  const demoRes: Reservation = {
    id: `demo-${Date.now()}`,
    roomId: 'room-1',
    title: 'Demo Toplantısı',
    owner: 'Demo Kullanıcı',
    start: '2026-01-10T10:00:00+03:00',
    end: '2026-01-10T11:00:00+03:00',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  
  let result = reservationService.create(demoRes);
  if (result.success) {
    undoRedoService.recordCreate(demoRes);
    console.log(`   ✓ Oluşturuldu: ${demoRes.title}`);
  }

  console.log('\n2️⃣ Aynı saatte başka bir rezervasyon deniyoruz (çakışma)...');
  const conflictRes: Reservation = {
    id: `demo-conflict-${Date.now()}`,
    roomId: 'room-1',
    title: 'Çakışan Toplantı',
    owner: 'Başka Kullanıcı',
    start: '2026-01-10T10:30:00+03:00',
    end: '2026-01-10T11:30:00+03:00',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  
  result = reservationService.create(conflictRes);
  if (!result.success) {
    console.log('   ❌ Çakışma tespit edildi!');
    console.log('   Alternatifler öneriliyor...');
    
    const suggestions = suggestionService.suggestAll('room-1', conflictRes.start, conflictRes.end);
    console.log(`\n   🏢 En yakın alternatif oda: ${suggestions.alternativeRooms[0]?.room.name || 'Yok'}`);
    console.log(`   ⏰ En yakın alternatif saat: ${suggestions.alternativeTimeSlots[0]?.start.split('T')[1] || 'Yok'}`);
  }

  console.log('\n3️⃣ Undo ile son işlemi geri alıyoruz...');
  const undoResult = undoRedoService.undo();
  if (undoResult.success) {
    console.log(`   ↩️ Geri alındı: ${undoResult.operation?.reservation.title}`);
  }

  console.log('\n4️⃣ Redo ile tekrar yapıyoruz...');
  const redoResult = undoRedoService.redo();
  if (redoResult.success) {
    console.log(`   ↪️ Yeniden yapıldı: ${redoResult.operation?.reservation.title}`);
  }

  console.log('\n5️⃣ Bekleme listesine ekliyoruz...');
  const waitReq: WaitlistRequest = {
    id: `wait-demo-${Date.now()}`,
    roomId: 'room-1',
    minCapacity: 5,
    features: [],
    desiredStart: '2026-01-10T10:00:00+03:00',
    desiredEnd: '2026-01-10T11:00:00+03:00',
    owner: 'Bekleyen Kullanıcı',
    createdAt: new Date().toISOString(),
  };
  waitlistService.add(waitReq);
  console.log(`   ⏳ Bekleme listesine eklendi: ${waitReq.owner}`);

  console.log('\n6️⃣ Rezervasyonu iptal ediyoruz...');
  const deleted = reservationService.delete(demoRes.id);
  if (deleted) {
    const matches = waitlistService.processQueue();
    if (matches.length > 0) {
      console.log('   🎉 Bekleme listesinden otomatik atama yapıldı!');
      console.log(`   ${matches[0].request.owner} → ${matches[0].reservation?.roomId}`);
    } else {
      console.log('   ✓ Rezervasyon iptal edildi');
    }
  }

  console.log('\n═'.repeat(50));
  console.log('Demo tamamlandı! ✨');
}

// Ana döngü
function main(): void {
  console.log('\n🏢 REZERVASYON SİSTEMİ v1.0');
  console.log('AVL Interval Tree | Dijkstra | Stack/Queue | Min-Heap');
  
  loadData();

  let running = true;
  while (running) {
    showMenu();
    const choice = readlineSync.questionInt('\nSeçiminiz: ');

    switch (choice) {
      case 1: listRooms(); break;
      case 2: addRoom(); break;
      case 3: createReservation(); break;
      case 4: updateReservation(); break;
      case 5: cancelReservation(); break;
      case 6: checkAvailability(); break;
      case 7: suggestAlternatives(); break;
      case 8: addToWaitlist(); break;
      case 9: showWaitlist(); break;
      case 10: undo(); break;
      case 11: redo(); break;
      case 12: exportData(); break;
      case 13: runDemo(); break;
      case 0:
        saveData();
        running = false;
        console.log('\n👋 Güle güle!');
        break;
      default:
        console.log('\n⚠ Geçersiz seçim!');
    }
  }
}

main();
