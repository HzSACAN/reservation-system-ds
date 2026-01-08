// Suggestion Service
// Alternatif oda ve zaman önerileri
// Dijkstra ile en yakın oda bulma

import { Graph, type DijkstraResult } from '../core/graph.js';
import type { Room, Reservation, AlternativeRoom, TimeSlot } from '../models/models.js';
import type { RoomService } from './room-service.js';
import type { ReservationService } from './reservation-service.js';

export class SuggestionService {
  private graph: Graph = new Graph();

  constructor(
    private roomService: RoomService,
    private reservationService: ReservationService
  ) {}

  // Graf'ı yükle
  loadGraph(graphData: { nodes: { id: string; name: string }[]; edges: { from: string; to: string; weight: number }[] }): void {
    this.graph.loadFromJson(graphData);
  }

  // Graf'ı getir
  getGraph(): Graph {
    return this.graph;
  }

  // Alternatif oda öner (Dijkstra + filtreleme)
  suggestAlternativeRooms(
    originalRoomId: string,
    start: string,
    end: string,
    minCapacity?: number,
    requiredFeatures?: string[],
    maxResults: number = 5
  ): AlternativeRoom[] {
    const originalRoom = this.roomService.getRoom(originalRoomId);
    if (!originalRoom) return [];

    // Uygun odaları filtrele
    const candidateRooms = this.roomService.filterRooms(
      minCapacity ?? originalRoom.capacity,
      requiredFeatures ?? originalRoom.features
    );

    // Çakışma olmayan odaları bul
    const availableRooms = candidateRooms.filter(room => {
      if (room.id === originalRoomId) return false;
      return !this.reservationService.hasConflict(room.id, start, end);
    });

    if (availableRooms.length === 0) return [];

    // Dijkstra ile mesafeleri hesapla
    const dijkstraResults = this.graph.dijkstra(originalRoom.locationNodeId);

    // Mesafeye göre sırala
    const suggestions: AlternativeRoom[] = availableRooms
      .map(room => {
        const result = dijkstraResults.get(room.locationNodeId);
        return {
          room,
          distance: result?.distance ?? Infinity,
          path: result?.path ?? [],
        };
      })
      .filter(s => s.distance !== Infinity)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, maxResults);

    return suggestions;
  }

  // Alternatif zaman öner
  suggestAlternativeTimeSlots(
    roomId: string,
    desiredStart: string,
    desiredEnd: string,
    date: string,
    maxResults: number = 5
  ): TimeSlot[] {
    // O gün için tüm rezervasyonları al
    const dayReservations = this.reservationService.getRoomReservationsForDay(roomId, date);
    
    // İstenen süre (dakika)
    const desiredDuration = (new Date(desiredEnd).getTime() - new Date(desiredStart).getTime()) / (1000 * 60);

    // Günün başlangıcı ve sonu
    const dayStart = new Date(date);
    dayStart.setHours(8, 0, 0, 0); // 08:00 başlangıç
    const dayEnd = new Date(date);
    dayEnd.setHours(22, 0, 0, 0); // 22:00 bitiş

    // Boş slotları bul
    const freeSlots: TimeSlot[] = [];
    let currentTime = dayStart.getTime();

    for (const reservation of dayReservations) {
      const resStart = new Date(reservation.start).getTime();
      const resEnd = new Date(reservation.end).getTime();

      // Reservasyondan önce boşluk var mı?
      if (resStart > currentTime) {
        const gapMinutes = (resStart - currentTime) / (1000 * 60);
        if (gapMinutes >= desiredDuration) {
          freeSlots.push({
            start: new Date(currentTime).toISOString(),
            end: new Date(currentTime + desiredDuration * 60 * 1000).toISOString(),
          });
        }
      }

      currentTime = Math.max(currentTime, resEnd);
    }

    // Günün sonuna kadar boşluk var mı?
    if (dayEnd.getTime() > currentTime) {
      const gapMinutes = (dayEnd.getTime() - currentTime) / (1000 * 60);
      if (gapMinutes >= desiredDuration) {
        freeSlots.push({
          start: new Date(currentTime).toISOString(),
          end: new Date(currentTime + desiredDuration * 60 * 1000).toISOString(),
        });
      }
    }

    // İstenen zamana en yakın slotları önce göster
    const desiredTime = new Date(desiredStart).getTime();
    freeSlots.sort((a, b) => {
      const aDiff = Math.abs(new Date(a.start).getTime() - desiredTime);
      const bDiff = Math.abs(new Date(b.start).getTime() - desiredTime);
      return aDiff - bDiff;
    });

    return freeSlots.slice(0, maxResults);
  }

  // Hem oda hem zaman önerisi
  suggestAll(
    roomId: string,
    start: string,
    end: string,
    minCapacity?: number,
    requiredFeatures?: string[]
  ): { alternativeRooms: AlternativeRoom[]; alternativeTimeSlots: TimeSlot[] } {
    const date = start.split('T')[0];

    return {
      alternativeRooms: this.suggestAlternativeRooms(roomId, start, end, minCapacity, requiredFeatures),
      alternativeTimeSlots: this.suggestAlternativeTimeSlots(roomId, start, end, date),
    };
  }

  // Belirli bir noktadan en yakın N uygun odayı bul
  findNearestAvailableRooms(
    locationNodeId: string,
    start: string,
    end: string,
    minCapacity?: number,
    requiredFeatures?: string[],
    maxResults: number = 5
  ): AlternativeRoom[] {
    // Uygun odaları filtrele
    const candidateRooms = this.roomService.filterRooms(minCapacity, requiredFeatures);

    // Çakışma olmayan odaları bul
    const availableRooms = candidateRooms.filter(room =>
      !this.reservationService.hasConflict(room.id, start, end)
    );

    if (availableRooms.length === 0) return [];

    // Dijkstra ile mesafeleri hesapla
    const dijkstraResults = this.graph.dijkstra(locationNodeId);

    // Mesafeye göre sırala
    return availableRooms
      .map(room => {
        const result = dijkstraResults.get(room.locationNodeId);
        return {
          room,
          distance: result?.distance ?? Infinity,
          path: result?.path ?? [],
        };
      })
      .filter(s => s.distance !== Infinity)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, maxResults);
  }
}
