// Services Initialization
// Shared services instance for API

import { RoomService, ReservationService, WaitlistService, UndoRedoService, SuggestionService, AvailabilityService } from '../src/services/index.js';
import { IOService } from '../src/io/index.js';

// Singleton instances
export const ioService = new IOService();
export const roomService = new RoomService();
export const reservationService = new ReservationService();
export const waitlistService = new WaitlistService(reservationService, roomService);
export const undoRedoService = new UndoRedoService(reservationService);
export const suggestionService = new SuggestionService(roomService, reservationService);
export const availabilityService = new AvailabilityService(roomService, reservationService);

// Load data on startup
export function initializeServices(): void {
  console.log('📂 Loading data...');

  // Rooms
  const roomsResult = ioService.loadRooms();
  if (roomsResult.success && roomsResult.data) {
    roomService.loadFromJson(roomsResult.data);
    console.log(`   ✓ ${roomsResult.data.length} rooms loaded`);
  }

  // Reservations
  const reservationsResult = ioService.loadReservations();
  if (reservationsResult.success && reservationsResult.data) {
    reservationService.loadFromJson(reservationsResult.data);
    console.log(`   ✓ ${reservationsResult.data.length} reservations loaded`);
  }

  // Graph
  const graphResult = ioService.loadGraph();
  if (graphResult.success && graphResult.data && graphResult.data[0]) {
    suggestionService.loadGraph(graphResult.data[0]);
    console.log(`   ✓ Graph loaded (${graphResult.data[0].nodes.length} nodes)`);
  }

  // Waitlist
  const waitlistResult = ioService.loadWaitlist();
  if (waitlistResult.success && waitlistResult.data) {
    waitlistService.loadFromJson(waitlistResult.data);
    console.log(`   ✓ ${waitlistResult.data.length} waitlist requests loaded`);
  }
}

// Save data
export function saveAllData(): void {
  ioService.saveRooms(roomService.toJson());
  ioService.saveReservations(reservationService.toJson());
  ioService.saveWaitlist(waitlistService.toJson());
}
