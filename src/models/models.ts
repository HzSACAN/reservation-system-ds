// Veri Modelleri
// Room, Reservation, WaitlistRequest

export interface Room {
  id: string;
  name: string;
  capacity: number;
  features: string[];      // ["projeksiyon", "whiteboard", "video-konferans"]
  locationNodeId: string;  // Graf node ID (konum için)
}

export interface Reservation {
  id: string;
  roomId: string;
  title: string;
  owner: string;
  start: string;  // ISO string: 2026-01-08T14:00:00+03:00
  end: string;
  createdAt: string;
  updatedAt: string;
}

export interface WaitlistRequest {
  id: string;
  roomId?: string;         // Belirli oda istenmiyorsa undefined
  minCapacity: number;
  features: string[];
  desiredStart: string;
  desiredEnd: string;
  owner: string;
  createdAt: string;
}

// Undo/Redo için işlem türleri
export type OperationType = 'CREATE' | 'UPDATE' | 'DELETE';

export interface Operation {
  type: OperationType;
  reservation: Reservation;
  previousState?: Reservation;  // UPDATE ve DELETE için önceki durum
}

// API Response tipleri
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface ConflictInfo {
  conflictingReservations: Reservation[];
  alternativeRooms: AlternativeRoom[];
  alternativeTimeSlots: TimeSlot[];
}

export interface AlternativeRoom {
  room: Room;
  distance: number;
  path: string[];
}

export interface TimeSlot {
  start: string;
  end: string;
}

// Availability query
export interface AvailabilityQuery {
  roomId?: string;
  start: string;
  end: string;
  minCapacity?: number;
  features?: string[];
}

export interface AvailabilityResult {
  isAvailable: boolean;
  room?: Room;
  conflicts?: Reservation[];
}
