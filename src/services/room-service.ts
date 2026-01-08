// Room Service
// Oda CRUD işlemleri ve filtreleme

import type { Room } from '../models/models.js';

export class RoomService {
  private rooms: Map<string, Room> = new Map();

  // Oda ekle
  addRoom(room: Room): void {
    this.rooms.set(room.id, room);
  }

  // Oda getir
  getRoom(id: string): Room | undefined {
    return this.rooms.get(id);
  }

  // Tüm odaları getir
  getAllRooms(): Room[] {
    return Array.from(this.rooms.values());
  }

  // Oda güncelle
  updateRoom(id: string, updates: Partial<Room>): Room | undefined {
    const room = this.rooms.get(id);
    if (!room) return undefined;

    const updated = { ...room, ...updates };
    this.rooms.set(id, updated);
    return updated;
  }

  // Oda sil
  deleteRoom(id: string): boolean {
    return this.rooms.delete(id);
  }

  // Kapasite ve özellik filtreleme
  filterRooms(minCapacity?: number, requiredFeatures?: string[]): Room[] {
    return this.getAllRooms().filter(room => {
      // Kapasite kontrolü
      if (minCapacity !== undefined && room.capacity < minCapacity) {
        return false;
      }

      // Özellik kontrolü (tüm istenen özellikler olmalı)
      if (requiredFeatures && requiredFeatures.length > 0) {
        const hasAllFeatures = requiredFeatures.every(feature =>
          room.features.includes(feature)
        );
        if (!hasAllFeatures) return false;
      }

      return true;
    });
  }

  // Oda var mı?
  hasRoom(id: string): boolean {
    return this.rooms.has(id);
  }

  // Oda sayısı
  count(): number {
    return this.rooms.size;
  }

  // Tüm odaları temizle
  clear(): void {
    this.rooms.clear();
  }

  // JSON'dan yükle
  loadFromJson(rooms: Room[]): void {
    this.clear();
    for (const room of rooms) {
      this.addRoom(room);
    }
  }

  // JSON'a dönüştür
  toJson(): Room[] {
    return this.getAllRooms();
  }
}
