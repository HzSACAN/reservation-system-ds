// API Client
// REST API çağrıları

const API_BASE = '/api';

export interface Room {
  id: string;
  name: string;
  capacity: number;
  features: string[];
  locationNodeId: string;
}

export interface Reservation {
  id: string;
  roomId: string;
  title: string;
  owner: string;
  start: string;
  end: string;
  createdAt: string;
  updatedAt: string;
}

export interface WaitlistRequest {
  id: string;
  roomId?: string;
  minCapacity: number;
  features: string[];
  desiredStart: string;
  desiredEnd: string;
  owner: string;
  createdAt: string;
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

export interface ConflictResponse {
  success: false;
  error: string;
  conflicts: Reservation[];
  suggestions: {
    alternativeRooms: AlternativeRoom[];
    alternativeTimeSlots: TimeSlot[];
  };
}

async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw data;
  }

  return data;
}

// Rooms
export async function getRooms(): Promise<Room[]> {
  const result = await fetchApi<{ success: boolean; data: Room[] }>('/rooms');
  return result.data;
}

export async function getRoom(id: string): Promise<Room> {
  const result = await fetchApi<{ success: boolean; data: Room }>(`/rooms/${id}`);
  return result.data;
}

// Reservations
export async function getReservations(date?: string, roomId?: string): Promise<Reservation[]> {
  const params = new URLSearchParams();
  if (date) params.append('date', date);
  if (roomId) params.append('roomId', roomId);
  
  const query = params.toString() ? `?${params.toString()}` : '';
  const result = await fetchApi<{ success: boolean; data: Reservation[] }>(`/reservations${query}`);
  return result.data;
}

export async function createReservation(data: {
  roomId: string;
  title: string;
  owner: string;
  start: string;
  end: string;
}): Promise<Reservation> {
  const result = await fetchApi<{ success: boolean; data: Reservation }>('/reservations', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return result.data;
}

export async function updateReservation(id: string, data: Partial<Reservation>): Promise<Reservation> {
  const result = await fetchApi<{ success: boolean; data: Reservation }>(`/reservations/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
  return result.data;
}

export async function deleteReservation(id: string): Promise<{ reservation: Reservation; waitlistMatches: any[] }> {
  const result = await fetchApi<{ success: boolean; data: Reservation; waitlistMatches: any[] }>(`/reservations/${id}`, {
    method: 'DELETE',
  });
  return { reservation: result.data, waitlistMatches: result.waitlistMatches || [] };
}

// Availability
export async function checkAvailability(roomId: string, start: string, end: string): Promise<{ isAvailable: boolean; conflicts?: Reservation[] }> {
  const result = await fetchApi<{ success: boolean; data: { isAvailable: boolean; conflicts?: Reservation[] } }>('/availability', {
    method: 'POST',
    body: JSON.stringify({ roomId, start, end }),
  });
  return result.data;
}

export async function getAvailableRooms(start: string, end: string, minCapacity?: number): Promise<Room[]> {
  const result = await fetchApi<{ success: boolean; data: { availableRooms: Room[] } }>('/availability', {
    method: 'POST',
    body: JSON.stringify({ start, end, minCapacity }),
  });
  return result.data.availableRooms;
}

export async function getDailySummary(date: string): Promise<{ room: Room; reservationCount: number; busyHours: number; freeHours: number }[]> {
  const result = await fetchApi<{ success: boolean; data: any[] }>(`/availability/summary?date=${date}`);
  return result.data;
}

// Suggestions
export async function getSuggestions(roomId: string, start: string, end: string): Promise<{ alternativeRooms: AlternativeRoom[]; alternativeTimeSlots: TimeSlot[] }> {
  const result = await fetchApi<{ success: boolean; data: { alternativeRooms: AlternativeRoom[]; alternativeTimeSlots: TimeSlot[] } }>('/suggest', {
    method: 'POST',
    body: JSON.stringify({ roomId, start, end }),
  });
  return result.data;
}

// Waitlist
export async function getWaitlist(): Promise<WaitlistRequest[]> {
  const result = await fetchApi<{ success: boolean; data: WaitlistRequest[] }>('/waitlist');
  return result.data;
}

export async function addToWaitlist(data: {
  roomId?: string;
  minCapacity: number;
  features: string[];
  desiredStart: string;
  desiredEnd: string;
  owner: string;
}): Promise<WaitlistRequest> {
  const result = await fetchApi<{ success: boolean; data: WaitlistRequest }>('/waitlist', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return result.data;
}

export async function removeFromWaitlist(id: string): Promise<void> {
  await fetchApi(`/waitlist/${id}`, { method: 'DELETE' });
}

export async function retryWaitlist(): Promise<{ matched: number; results: any[] }> {
  const result = await fetchApi<{ success: boolean; data: { matched: number; results: any[] } }>('/waitlist/retry', {
    method: 'POST',
  });
  return result.data;
}

// Undo/Redo
export async function undo(): Promise<{ canUndo: boolean; canRedo: boolean }> {
  const result = await fetchApi<{ success: boolean; data: { canUndo: boolean; canRedo: boolean } }>('/undo', {
    method: 'POST',
  });
  return result.data;
}

export async function redo(): Promise<{ canUndo: boolean; canRedo: boolean }> {
  const result = await fetchApi<{ success: boolean; data: { canUndo: boolean; canRedo: boolean } }>('/redo', {
    method: 'POST',
  });
  return result.data;
}

export async function getUndoRedoStatus(): Promise<{ canUndo: boolean; canRedo: boolean; undoCount: number; redoCount: number }> {
  const result = await fetchApi<{ success: boolean; data: { canUndo: boolean; canRedo: boolean; undoCount: number; redoCount: number } }>('/undo-redo/status');
  return result.data;
}

// Stats
export async function getStats(): Promise<{ roomCount: number; reservationCount: number; waitlistCount: number }> {
  const result = await fetchApi<{ success: boolean; data: any }>('/stats');
  return result.data;
}
