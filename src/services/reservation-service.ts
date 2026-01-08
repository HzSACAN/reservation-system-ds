// Reservation Service
// IntervalTree ile çakışma kontrolü
// Ekleme, silme, güncelleme işlemleri

import { IntervalTree, type Interval } from '../core/interval-tree.js';
import { MinHeap } from '../core/min-heap.js';
import type { Reservation, Operation } from '../models/models.js';
import { mergesortByStartTime, quicksortByRoomAndTime } from '../algorithms/sorting.js';
import { findReservationsInDay } from '../algorithms/search.js';

export class ReservationService {
  // Her oda için ayrı IntervalTree
  private roomTrees: Map<string, IntervalTree> = new Map();
  
  // Tüm rezervasyonlar (ID -> Reservation)
  private reservations: Map<string, Reservation> = new Map();
  
  // En erken biten rezervasyonlar için MinHeap
  private endTimeHeap: MinHeap<Reservation>;
  
  // Sıralı liste (binary search için)
  private sortedByStart: Reservation[] = [];
  private sortedByRoomAndTime: Reservation[] = [];
  private needsResort: boolean = false;

  constructor() {
    // MinHeap: end time'a göre sırala
    this.endTimeHeap = new MinHeap<Reservation>((a, b) => 
      new Date(a.end).getTime() - new Date(b.end).getTime()
    );
  }

  // Oda için IntervalTree getir veya oluştur
  private getTree(roomId: string): IntervalTree {
    if (!this.roomTrees.has(roomId)) {
      this.roomTrees.set(roomId, new IntervalTree());
    }
    return this.roomTrees.get(roomId)!;
  }

  // Çakışma kontrolü - O(log n)
  hasConflict(roomId: string, start: string, end: string, excludeId?: string): boolean {
    const tree = this.getTree(roomId);
    const startMs = new Date(start).getTime();
    const endMs = new Date(end).getTime();
    
    const overlaps = tree.findOverlaps(startMs, endMs);
    
    // Kendi kendisiyle çakışma kontrolü (güncelleme için)
    if (excludeId) {
      return overlaps.some(interval => interval.data?.id !== excludeId);
    }
    
    return overlaps.length > 0;
  }

  // Çakışan rezervasyonları getir
  getConflicts(roomId: string, start: string, end: string, excludeId?: string): Reservation[] {
    const tree = this.getTree(roomId);
    const startMs = new Date(start).getTime();
    const endMs = new Date(end).getTime();
    
    const overlaps = tree.findOverlaps(startMs, endMs);
    
    return overlaps
      .filter(interval => !excludeId || interval.data?.id !== excludeId)
      .map(interval => interval.data as Reservation);
  }

  // Rezervasyon oluştur - O(log n)
  create(reservation: Reservation): { success: boolean; conflicts?: Reservation[] } {
    // Çakışma kontrolü
    if (this.hasConflict(reservation.roomId, reservation.start, reservation.end)) {
      const conflicts = this.getConflicts(reservation.roomId, reservation.start, reservation.end);
      return { success: false, conflicts };
    }

    // IntervalTree'ye ekle
    const tree = this.getTree(reservation.roomId);
    tree.insert({
      start: new Date(reservation.start).getTime(),
      end: new Date(reservation.end).getTime(),
      data: reservation,
    });

    // Map'e ekle
    this.reservations.set(reservation.id, reservation);

    // Heap'e ekle
    this.endTimeHeap.insert(reservation);

    // Sıralama gerekiyor
    this.needsResort = true;

    return { success: true };
  }

  // Rezervasyon güncelle - O(log n)
  update(id: string, updates: Partial<Reservation>): { success: boolean; conflicts?: Reservation[]; updated?: Reservation } {
    const existing = this.reservations.get(id);
    if (!existing) {
      return { success: false };
    }

    const newStart = updates.start ?? existing.start;
    const newEnd = updates.end ?? existing.end;
    const newRoomId = updates.roomId ?? existing.roomId;

    // Zaman veya oda değişiyorsa çakışma kontrolü
    if (newStart !== existing.start || newEnd !== existing.end || newRoomId !== existing.roomId) {
      if (this.hasConflict(newRoomId, newStart, newEnd, id)) {
        const conflicts = this.getConflicts(newRoomId, newStart, newEnd, id);
        return { success: false, conflicts };
      }
    }

    // Eski kaydı sil
    this.deleteInternal(existing);

    // Güncellenmiş rezervasyon
    const updated: Reservation = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    // Yeni kaydı ekle
    const tree = this.getTree(updated.roomId);
    tree.insert({
      start: new Date(updated.start).getTime(),
      end: new Date(updated.end).getTime(),
      data: updated,
    });

    this.reservations.set(id, updated);
    this.endTimeHeap.insert(updated);
    this.needsResort = true;

    return { success: true, updated };
  }

  // Rezervasyon sil - O(log n)
  delete(id: string): Reservation | undefined {
    const existing = this.reservations.get(id);
    if (!existing) return undefined;

    this.deleteInternal(existing);
    return existing;
  }

  private deleteInternal(reservation: Reservation): void {
    // IntervalTree'den sil
    const tree = this.getTree(reservation.roomId);
    tree.delete({
      start: new Date(reservation.start).getTime(),
      end: new Date(reservation.end).getTime(),
      data: reservation,
    });

    // Map'ten sil
    this.reservations.delete(reservation.id);

    // Heap'ten sil
    this.endTimeHeap.remove(r => r.id === reservation.id);

    this.needsResort = true;
  }

  // ID ile getir
  get(id: string): Reservation | undefined {
    return this.reservations.get(id);
  }

  // Tüm rezervasyonları getir
  getAll(): Reservation[] {
    return Array.from(this.reservations.values());
  }

  // Oda için rezervasyonları getir
  getByRoom(roomId: string): Reservation[] {
    return this.getAll().filter(r => r.roomId === roomId);
  }

  // Belirli gün için rezervasyonları getir (binary search ile)
  getByDate(date: string, roomId?: string): Reservation[] {
    this.ensureSorted();
    
    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);

    let results = findReservationsInDay(
      this.sortedByStart,
      dayStart.getTime(),
      dayEnd.getTime()
    );

    if (roomId) {
      results = results.filter(r => r.roomId === roomId);
    }

    return mergesortByStartTime(results);
  }

  // Oda için belirli gün rezervasyonlarını getir (IntervalTree ile)
  getRoomReservationsForDay(roomId: string, date: string): Reservation[] {
    const tree = this.getTree(roomId);
    
    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);

    const intervals = tree.getIntervalsInRange(dayStart.getTime(), dayEnd.getTime());
    const reservations = intervals.map(i => i.data as Reservation);
    
    return mergesortByStartTime(reservations);
  }

  // En erken biten rezervasyon - O(1)
  getEarliestEnding(): Reservation | undefined {
    return this.endTimeHeap.peek();
  }

  // Sıralı liste güncelle
  private ensureSorted(): void {
    if (!this.needsResort) return;

    const all = this.getAll();
    this.sortedByStart = mergesortByStartTime(all);
    this.sortedByRoomAndTime = quicksortByRoomAndTime(all);
    this.needsResort = false;
  }

  // RoomId + StartTime sıralı liste
  getSortedByRoomAndTime(): Reservation[] {
    this.ensureSorted();
    return this.sortedByRoomAndTime;
  }

  // StartTime sıralı liste
  getSortedByStartTime(): Reservation[] {
    this.ensureSorted();
    return this.sortedByStart;
  }

  // Toplam rezervasyon sayısı
  count(): number {
    return this.reservations.size;
  }

  // Temizle
  clear(): void {
    this.roomTrees.clear();
    this.reservations.clear();
    this.endTimeHeap.clear();
    this.sortedByStart = [];
    this.sortedByRoomAndTime = [];
    this.needsResort = false;
  }

  // JSON'dan yükle
  loadFromJson(reservations: Reservation[]): void {
    this.clear();
    for (const reservation of reservations) {
      this.create(reservation);
    }
  }

  // JSON'a dönüştür
  toJson(): Reservation[] {
    return this.getAll();
  }
}
