// Undo/Redo Tests
// Stack tabanlı işlem geri alma testleri

import { describe, it, expect, beforeEach } from 'vitest';
import { Stack } from '../src/core/stack.js';
import { ReservationService } from '../src/services/reservation-service.js';
import { UndoRedoService } from '../src/services/undo-redo-service.js';
import type { Reservation } from '../src/models/models.js';

describe('Stack', () => {
  let stack: Stack<number>;

  beforeEach(() => {
    stack = new Stack();
  });

  it('push ve pop doğru çalışmalı (LIFO)', () => {
    stack.push(1);
    stack.push(2);
    stack.push(3);

    expect(stack.pop()).toBe(3);
    expect(stack.pop()).toBe(2);
    expect(stack.pop()).toBe(1);
    expect(stack.pop()).toBeUndefined();
  });

  it('peek en üstteki elemanı göstermeli', () => {
    stack.push(1);
    stack.push(2);
    
    expect(stack.peek()).toBe(2);
    expect(stack.size()).toBe(2); // peek silmemeli
  });

  it('isEmpty doğru çalışmalı', () => {
    expect(stack.isEmpty()).toBe(true);
    stack.push(1);
    expect(stack.isEmpty()).toBe(false);
    stack.pop();
    expect(stack.isEmpty()).toBe(true);
  });

  it('clear tüm elemanları silmeli', () => {
    stack.push(1);
    stack.push(2);
    stack.clear();
    expect(stack.isEmpty()).toBe(true);
    expect(stack.size()).toBe(0);
  });
});

describe('UndoRedoService', () => {
  let reservationService: ReservationService;
  let undoRedoService: UndoRedoService;

  const createTestReservation = (id: string): Reservation => ({
    id,
    roomId: 'room-1',
    title: `Test Reservation ${id}`,
    owner: 'Test User',
    start: '2026-01-10T10:00:00+03:00',
    end: '2026-01-10T11:00:00+03:00',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  beforeEach(() => {
    reservationService = new ReservationService();
    undoRedoService = new UndoRedoService(reservationService);
  });

  describe('recordCreate ve undo', () => {
    it('oluşturma işlemi geri alınabilmeli', () => {
      const res = createTestReservation('res-1');
      reservationService.create(res);
      undoRedoService.recordCreate(res);

      expect(reservationService.count()).toBe(1);
      
      const result = undoRedoService.undo();
      expect(result.success).toBe(true);
      expect(reservationService.count()).toBe(0);
    });
  });

  describe('recordDelete ve undo', () => {
    it('silme işlemi geri alınabilmeli', () => {
      const res = createTestReservation('res-1');
      reservationService.create(res);
      
      reservationService.delete('res-1');
      undoRedoService.recordDelete(res);

      expect(reservationService.count()).toBe(0);
      
      const result = undoRedoService.undo();
      expect(result.success).toBe(true);
      expect(reservationService.count()).toBe(1);
      expect(reservationService.get('res-1')).toBeDefined();
    });
  });

  describe('redo', () => {
    it('geri alınan işlem yeniden yapılabilmeli', () => {
      const res = createTestReservation('res-1');
      reservationService.create(res);
      undoRedoService.recordCreate(res);

      undoRedoService.undo();
      expect(reservationService.count()).toBe(0);

      const result = undoRedoService.redo();
      expect(result.success).toBe(true);
      expect(reservationService.count()).toBe(1);
    });
  });

  describe('çoklu işlem', () => {
    it('birden fazla işlem sırayla geri alınabilmeli', () => {
      const res1 = createTestReservation('res-1');
      const res2 = { ...createTestReservation('res-2'), start: '2026-01-10T12:00:00+03:00', end: '2026-01-10T13:00:00+03:00' };

      reservationService.create(res1);
      undoRedoService.recordCreate(res1);
      
      reservationService.create(res2);
      undoRedoService.recordCreate(res2);

      expect(reservationService.count()).toBe(2);

      undoRedoService.undo(); // res2'yi geri al
      expect(reservationService.count()).toBe(1);
      expect(reservationService.get('res-2')).toBeUndefined();

      undoRedoService.undo(); // res1'i geri al
      expect(reservationService.count()).toBe(0);
    });

    it('yeni işlem yapılınca redo stack temizlenmeli', () => {
      const res1 = createTestReservation('res-1');
      const res2 = { ...createTestReservation('res-2'), start: '2026-01-10T12:00:00+03:00', end: '2026-01-10T13:00:00+03:00' };

      reservationService.create(res1);
      undoRedoService.recordCreate(res1);
      
      undoRedoService.undo();
      expect(undoRedoService.canRedo()).toBe(true);

      // Yeni işlem
      reservationService.create(res2);
      undoRedoService.recordCreate(res2);
      
      expect(undoRedoService.canRedo()).toBe(false);
    });
  });

  describe('canUndo ve canRedo', () => {
    it('başlangıçta ikisi de false olmalı', () => {
      expect(undoRedoService.canUndo()).toBe(false);
      expect(undoRedoService.canRedo()).toBe(false);
    });

    it('işlem sonrası canUndo true olmalı', () => {
      const res = createTestReservation('res-1');
      reservationService.create(res);
      undoRedoService.recordCreate(res);

      expect(undoRedoService.canUndo()).toBe(true);
    });

    it('undo sonrası canRedo true olmalı', () => {
      const res = createTestReservation('res-1');
      reservationService.create(res);
      undoRedoService.recordCreate(res);

      undoRedoService.undo();
      
      expect(undoRedoService.canRedo()).toBe(true);
    });
  });

  describe('hata durumları', () => {
    it('boş stack\'te undo hata dönmeli', () => {
      const result = undoRedoService.undo();
      expect(result.success).toBe(false);
      expect(result.message).toBeDefined();
    });

    it('boş redo stack\'te redo hata dönmeli', () => {
      const result = undoRedoService.redo();
      expect(result.success).toBe(false);
      expect(result.message).toBeDefined();
    });
  });
});
