// Waitlist Tests
// FIFO Queue tabanlı bekleme listesi testleri

import { describe, it, expect, beforeEach } from 'vitest';
import { Queue } from '../src/core/queue.js';
import { RoomService } from '../src/services/room-service.js';
import { ReservationService } from '../src/services/reservation-service.js';
import { WaitlistService } from '../src/services/waitlist-service.js';
import type { Room, Reservation, WaitlistRequest } from '../src/models/models.js';

describe('Queue', () => {
  let queue: Queue<number>;

  beforeEach(() => {
    queue = new Queue();
  });

  it('enqueue ve dequeue doğru çalışmalı (FIFO)', () => {
    queue.enqueue(1);
    queue.enqueue(2);
    queue.enqueue(3);

    expect(queue.dequeue()).toBe(1);
    expect(queue.dequeue()).toBe(2);
    expect(queue.dequeue()).toBe(3);
    expect(queue.dequeue()).toBeUndefined();
  });

  it('peek en öndeki elemanı göstermeli', () => {
    queue.enqueue(1);
    queue.enqueue(2);
    
    expect(queue.peek()).toBe(1);
    expect(queue.size()).toBe(2); // peek silmemeli
  });

  it('isEmpty doğru çalışmalı', () => {
    expect(queue.isEmpty()).toBe(true);
    queue.enqueue(1);
    expect(queue.isEmpty()).toBe(false);
    queue.dequeue();
    expect(queue.isEmpty()).toBe(true);
  });

  it('remove belirli elemanı silmeli', () => {
    queue.enqueue(1);
    queue.enqueue(2);
    queue.enqueue(3);

    const removed = queue.remove(item => item === 2);
    expect(removed).toBe(true);
    expect(queue.size()).toBe(2);
    expect(queue.toArray()).toEqual([1, 3]);
  });
});

describe('WaitlistService', () => {
  let roomService: RoomService;
  let reservationService: ReservationService;
  let waitlistService: WaitlistService;

  const testRoom: Room = {
    id: 'room-1',
    name: 'Test Room',
    capacity: 10,
    features: ['projector'],
    locationNodeId: 'loc-1',
  };

  const createWaitRequest = (id: string, owner: string): WaitlistRequest => ({
    id,
    roomId: 'room-1',
    minCapacity: 5,
    features: [],
    desiredStart: '2026-01-10T10:00:00+03:00',
    desiredEnd: '2026-01-10T11:00:00+03:00',
    owner,
    createdAt: new Date().toISOString(),
  });

  const createReservation = (id: string): Reservation => ({
    id,
    roomId: 'room-1',
    title: 'Blocking Reservation',
    owner: 'Blocker',
    start: '2026-01-10T10:00:00+03:00',
    end: '2026-01-10T11:00:00+03:00',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  beforeEach(() => {
    roomService = new RoomService();
    reservationService = new ReservationService();
    waitlistService = new WaitlistService(reservationService, roomService);
    
    roomService.addRoom(testRoom);
  });

  describe('add ve getAll', () => {
    it('bekleme listesine ekleme yapabilmeli', () => {
      const req = createWaitRequest('wait-1', 'User 1');
      waitlistService.add(req);

      expect(waitlistService.size()).toBe(1);
      expect(waitlistService.getAll()).toHaveLength(1);
    });

    it('FIFO sırası korunmalı', () => {
      waitlistService.add(createWaitRequest('wait-1', 'User 1'));
      waitlistService.add(createWaitRequest('wait-2', 'User 2'));
      waitlistService.add(createWaitRequest('wait-3', 'User 3'));

      const all = waitlistService.getAll();
      expect(all[0].owner).toBe('User 1');
      expect(all[1].owner).toBe('User 2');
      expect(all[2].owner).toBe('User 3');
    });
  });

  describe('remove', () => {
    it('belirli isteği silebilmeli', () => {
      waitlistService.add(createWaitRequest('wait-1', 'User 1'));
      waitlistService.add(createWaitRequest('wait-2', 'User 2'));

      const removed = waitlistService.remove('wait-1');
      expect(removed).toBe(true);
      expect(waitlistService.size()).toBe(1);
      expect(waitlistService.get('wait-1')).toBeUndefined();
    });
  });

  describe('tryMatch', () => {
    it('oda uygunsa rezervasyon oluşturmalı', () => {
      const req = createWaitRequest('wait-1', 'User 1');
      waitlistService.add(req);

      const result = waitlistService.tryMatch(req);
      
      expect(result.matched).toBe(true);
      expect(result.reservation).toBeDefined();
      expect(result.reservation?.owner).toBe('User 1');
      expect(waitlistService.size()).toBe(0); // Listeden çıkmalı
    });

    it('çakışma varsa eşleşme olmamalı', () => {
      // Önce rezervasyon oluştur
      reservationService.create(createReservation('res-1'));

      // Aynı zaman için bekleme talebi
      const req = createWaitRequest('wait-1', 'User 1');
      waitlistService.add(req);

      const result = waitlistService.tryMatch(req);
      
      expect(result.matched).toBe(false);
      expect(result.reservation).toBeUndefined();
      expect(waitlistService.size()).toBe(1); // Hala listede
    });
  });

  describe('processQueue', () => {
    it('iptal sonrası otomatik atama yapmalı', () => {
      // 1. Rezervasyon oluştur
      reservationService.create(createReservation('res-1'));
      
      // 2. Bekleme listesine ekle
      waitlistService.add(createWaitRequest('wait-1', 'Waiting User'));

      // 3. İlk rezervasyonu iptal et
      reservationService.delete('res-1');

      // 4. Queue'yu işle
      const matches = waitlistService.processQueue();

      expect(matches).toHaveLength(1);
      expect(matches[0].matched).toBe(true);
      expect(matches[0].reservation?.owner).toBe('Waiting User');
    });

    it('FIFO sırasına göre atama yapmalı', () => {
      // İlk bekleme
      const req1 = createWaitRequest('wait-1', 'First User');
      waitlistService.add(req1);

      // İkinci bekleme - aynı zaman
      const req2 = { ...createWaitRequest('wait-2', 'Second User') };
      waitlistService.add(req2);

      // Queue'yu işle - ilk gelen almalı
      const matches = waitlistService.processQueue();

      expect(matches).toHaveLength(1);
      expect(matches[0].request.owner).toBe('First User');
      expect(waitlistService.size()).toBe(1); // İkinci hala bekliyor
    });
  });

  describe('peek ve isEmpty', () => {
    it('peek ilk elemanı göstermeli', () => {
      waitlistService.add(createWaitRequest('wait-1', 'User 1'));
      waitlistService.add(createWaitRequest('wait-2', 'User 2'));

      expect(waitlistService.peek()?.owner).toBe('User 1');
      expect(waitlistService.size()).toBe(2); // Değişmemeli
    });

    it('isEmpty doğru çalışmalı', () => {
      expect(waitlistService.isEmpty()).toBe(true);
      waitlistService.add(createWaitRequest('wait-1', 'User 1'));
      expect(waitlistService.isEmpty()).toBe(false);
    });
  });
});
