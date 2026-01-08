// Availability Service
// Uygunluk sorguları

import type { Room, Reservation, AvailabilityQuery, AvailabilityResult } from '../models/models.js';
import type { RoomService } from './room-service.js';
import type { ReservationService } from './reservation-service.js';

export class AvailabilityService {
  constructor(
    private roomService: RoomService,
    private reservationService: ReservationService
  ) {}

  // Belirli oda belirli zaman uygun mu?
  checkRoomAvailability(roomId: string, start: string, end: string): AvailabilityResult {
    const room = this.roomService.getRoom(roomId);
    if (!room) {
      return { isAvailable: false };
    }

    const conflicts = this.reservationService.getConflicts(roomId, start, end);
    
    return {
      isAvailable: conflicts.length === 0,
      room,
      conflicts: conflicts.length > 0 ? conflicts : undefined,
    };
  }

  // Sorgu ile uygunluk kontrolü
  checkAvailability(query: AvailabilityQuery): AvailabilityResult[] {
    const results: AvailabilityResult[] = [];

    // Belirli oda istenmişse
    if (query.roomId) {
      const result = this.checkRoomAvailability(query.roomId, query.start, query.end);
      results.push(result);
    } else {
      // Tüm odaları kontrol et
      const rooms = this.roomService.filterRooms(query.minCapacity, query.features);

      for (const room of rooms) {
        const result = this.checkRoomAvailability(room.id, query.start, query.end);
        results.push(result);
      }
    }

    return results;
  }

  // Belirli zaman aralığında uygun odaları bul
  findAvailableRooms(start: string, end: string, minCapacity?: number, features?: string[]): Room[] {
    const rooms = this.roomService.filterRooms(minCapacity, features);

    return rooms.filter(room =>
      !this.reservationService.hasConflict(room.id, start, end)
    );
  }

  // Belirli gün için oda'nın boş saatlerini bul
  getFreeTimeSlots(roomId: string, date: string): { start: string; end: string }[] {
    const reservations = this.reservationService.getRoomReservationsForDay(roomId, date);

    // Günün başlangıcı ve sonu (08:00 - 22:00)
    const dayStart = new Date(date);
    dayStart.setHours(8, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setHours(22, 0, 0, 0);

    const freeSlots: { start: string; end: string }[] = [];
    let currentTime = dayStart.getTime();

    for (const reservation of reservations) {
      const resStart = new Date(reservation.start).getTime();
      const resEnd = new Date(reservation.end).getTime();

      // Reservasyondan önce boşluk var mı?
      if (resStart > currentTime) {
        freeSlots.push({
          start: new Date(currentTime).toISOString(),
          end: new Date(resStart).toISOString(),
        });
      }

      currentTime = Math.max(currentTime, resEnd);
    }

    // Günün sonuna kadar boşluk var mı?
    if (dayEnd.getTime() > currentTime) {
      freeSlots.push({
        start: new Date(currentTime).toISOString(),
        end: dayEnd.toISOString(),
      });
    }

    return freeSlots;
  }

  // Tüm odalar için günlük özet
  getDailySummary(date: string): { room: Room; reservationCount: number; busyHours: number; freeHours: number }[] {
    const rooms = this.roomService.getAllRooms();
    const summary: { room: Room; reservationCount: number; busyHours: number; freeHours: number }[] = [];

    for (const room of rooms) {
      const reservations = this.reservationService.getRoomReservationsForDay(room.id, date);
      
      let busyMinutes = 0;
      for (const res of reservations) {
        const start = new Date(res.start).getTime();
        const end = new Date(res.end).getTime();
        busyMinutes += (end - start) / (1000 * 60);
      }

      const totalHours = 14; // 08:00 - 22:00
      const busyHours = busyMinutes / 60;
      const freeHours = totalHours - busyHours;

      summary.push({
        room,
        reservationCount: reservations.length,
        busyHours: Math.round(busyHours * 10) / 10,
        freeHours: Math.round(freeHours * 10) / 10,
      });
    }

    return summary;
  }
}
