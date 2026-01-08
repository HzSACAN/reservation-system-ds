// Export Runner - Dışa aktarma scripti

import { RoomService, ReservationService, WaitlistService, SuggestionService } from '../services/index.js';
import { IOService } from '../io/index.js';

console.log('📤 VERİ DIŞA AKTARMA');
console.log('═'.repeat(40));

const ioService = new IOService();
const roomService = new RoomService();
const reservationService = new ReservationService();
const waitlistService = new WaitlistService(reservationService, roomService);
const suggestionService = new SuggestionService(roomService, reservationService);

// Veri yükle
const roomsResult = ioService.loadRooms();
if (roomsResult.success && roomsResult.data) {
  roomService.loadFromJson(roomsResult.data);
}

const reservationsResult = ioService.loadReservations();
if (reservationsResult.success && reservationsResult.data) {
  reservationService.loadFromJson(reservationsResult.data);
}

const graphResult = ioService.loadGraph();
if (graphResult.success && graphResult.data && graphResult.data[0]) {
  suggestionService.loadGraph(graphResult.data[0]);
}

const waitlistResult = ioService.loadWaitlist();
if (waitlistResult.success && waitlistResult.data) {
  waitlistService.loadFromJson(waitlistResult.data);
}

// Dışa aktar
const paths = ioService.exportAll(
  roomService.toJson(),
  reservationService.toJson(),
  waitlistService.toJson(),
  suggestionService.getGraph().toJson()
);

console.log('\n✓ Dosyalar oluşturuldu:');
Object.entries(paths).forEach(([key, path]) => {
  console.log(`  ${key}: ${path}`);
});

console.log('\n✨ Dışa aktarma tamamlandı!');
