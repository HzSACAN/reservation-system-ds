// Waitlist Service
// FIFO Queue ile bekleme listesi yönetimi
// İptal sonrası otomatik atama

import { Queue } from '../core/queue.js';
import type { WaitlistRequest, Reservation } from '../models/models.js';
import type { ReservationService } from './reservation-service.js';
import type { RoomService } from './room-service.js';

export interface WaitlistMatchResult {
  request: WaitlistRequest;
  reservation?: Reservation;
  matched: boolean;
}

export class WaitlistService {
  private queue: Queue<WaitlistRequest> = new Queue();
  private requests: Map<string, WaitlistRequest> = new Map();

  constructor(
    private reservationService: ReservationService,
    private roomService: RoomService
  ) {}

  // Bekleme listesine ekle - O(1)
  add(request: WaitlistRequest): void {
    this.queue.enqueue(request);
    this.requests.set(request.id, request);
  }

  // Bekleme listesinden çıkar - O(n)
  remove(id: string): boolean {
    const removed = this.queue.remove(r => r.id === id);
    if (removed) {
      this.requests.delete(id);
    }
    return removed;
  }

  // ID ile getir
  get(id: string): WaitlistRequest | undefined {
    return this.requests.get(id);
  }

  // Tüm istekleri getir
  getAll(): WaitlistRequest[] {
    return this.queue.toArray();
  }

  // Sıradaki isteği getir (çıkarmadan)
  peek(): WaitlistRequest | undefined {
    return this.queue.peek();
  }

  // Liste boyutu
  size(): number {
    return this.queue.size();
  }

  // Boş mu?
  isEmpty(): boolean {
    return this.queue.isEmpty();
  }

  // Belirli bir istek için uygun oda bul ve rezervasyon oluştur
  tryMatch(request: WaitlistRequest): WaitlistMatchResult {
    // Uygun odaları bul
    const rooms = this.roomService.filterRooms(request.minCapacity, request.features);

    // Belirli oda istenmişse sadece o odayı kontrol et
    const targetRooms = request.roomId 
      ? rooms.filter(r => r.id === request.roomId)
      : rooms;

    for (const room of targetRooms) {
      // Bu oda uygun mu?
      if (!this.reservationService.hasConflict(room.id, request.desiredStart, request.desiredEnd)) {
        // Rezervasyon oluştur
        const reservation: Reservation = {
          id: `res-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          roomId: room.id,
          title: `Waitlist: ${request.owner}`,
          owner: request.owner,
          start: request.desiredStart,
          end: request.desiredEnd,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        const result = this.reservationService.create(reservation);
        
        if (result.success) {
          // Bekleme listesinden çıkar
          this.remove(request.id);
          
          return {
            request,
            reservation,
            matched: true,
          };
        }
      }
    }

    return {
      request,
      matched: false,
    };
  }

  // Bir iptal sonrası queue'daki tüm istekleri dene
  processQueue(): WaitlistMatchResult[] {
    const results: WaitlistMatchResult[] = [];
    const processedIds = new Set<string>();
    
    // Queue'daki tüm istekleri dene
    const allRequests = this.queue.toArray();
    
    for (const request of allRequests) {
      if (processedIds.has(request.id)) continue;
      processedIds.add(request.id);
      
      const result = this.tryMatch(request);
      if (result.matched) {
        results.push(result);
      }
    }

    return results;
  }

  // Belirli bir zaman aralığı için bekleyen istekleri dene
  processForTimeSlot(roomId: string, start: string, end: string): WaitlistMatchResult[] {
    const results: WaitlistMatchResult[] = [];
    
    // Bu zaman aralığı ile eşleşebilecek istekleri bul
    const candidates = this.queue.toArray().filter(request => {
      // Zaman uyuşuyor mu?
      const reqStart = new Date(request.desiredStart).getTime();
      const reqEnd = new Date(request.desiredEnd).getTime();
      const slotStart = new Date(start).getTime();
      const slotEnd = new Date(end).getTime();

      // İstek bu slot içine sığıyor mu?
      if (reqStart >= slotStart && reqEnd <= slotEnd) {
        // Oda uygun mu?
        if (!request.roomId || request.roomId === roomId) {
          return true;
        }
      }
      return false;
    });

    for (const request of candidates) {
      const result = this.tryMatch(request);
      if (result.matched) {
        results.push(result);
      }
    }

    return results;
  }

  // Temizle
  clear(): void {
    this.queue.clear();
    this.requests.clear();
  }

  // JSON'dan yükle
  loadFromJson(requests: WaitlistRequest[]): void {
    this.clear();
    for (const request of requests) {
      this.add(request);
    }
  }

  // JSON'a dönüştür
  toJson(): WaitlistRequest[] {
    return this.getAll();
  }
}
