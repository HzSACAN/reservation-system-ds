// Undo/Redo Service
// 2 Stack ile işlemleri geri alma ve yeniden uygulama

import { Stack } from '../core/stack.js';
import type { Reservation, Operation } from '../models/models.js';
import type { ReservationService } from './reservation-service.js';

export class UndoRedoService {
  private undoStack: Stack<Operation> = new Stack();
  private redoStack: Stack<Operation> = new Stack();

  constructor(private reservationService: ReservationService) {}

  // İşlem kaydet
  recordOperation(operation: Operation): void {
    this.undoStack.push(operation);
    // Yeni işlem yapıldığında redo stack temizlenir
    this.redoStack.clear();
  }

  // CREATE işlemi kaydet
  recordCreate(reservation: Reservation): void {
    this.recordOperation({
      type: 'CREATE',
      reservation,
    });
  }

  // UPDATE işlemi kaydet
  recordUpdate(previousState: Reservation, newState: Reservation): void {
    this.recordOperation({
      type: 'UPDATE',
      reservation: newState,
      previousState,
    });
  }

  // DELETE işlemi kaydet
  recordDelete(reservation: Reservation): void {
    this.recordOperation({
      type: 'DELETE',
      reservation,
      previousState: reservation,
    });
  }

  // Undo - O(1) stack + O(log n) reservation
  undo(): { success: boolean; operation?: Operation; message?: string } {
    const operation = this.undoStack.pop();
    if (!operation) {
      return { success: false, message: 'Geri alınacak işlem yok' };
    }

    try {
      switch (operation.type) {
        case 'CREATE':
          // CREATE'ı geri al = DELETE
          this.reservationService.delete(operation.reservation.id);
          break;

        case 'UPDATE':
          // UPDATE'i geri al = önceki duruma dön
          if (operation.previousState) {
            this.reservationService.delete(operation.reservation.id);
            this.reservationService.create(operation.previousState);
          }
          break;

        case 'DELETE':
          // DELETE'i geri al = yeniden oluştur
          if (operation.previousState) {
            this.reservationService.create(operation.previousState);
          }
          break;
      }

      // Redo stack'e ekle
      this.redoStack.push(operation);

      return { success: true, operation };
    } catch (error) {
      return { success: false, message: `Undo hatası: ${error}` };
    }
  }

  // Redo - O(1) stack + O(log n) reservation
  redo(): { success: boolean; operation?: Operation; message?: string } {
    const operation = this.redoStack.pop();
    if (!operation) {
      return { success: false, message: 'Yeniden yapılacak işlem yok' };
    }

    try {
      switch (operation.type) {
        case 'CREATE':
          // CREATE'ı yeniden yap
          this.reservationService.create(operation.reservation);
          break;

        case 'UPDATE':
          // UPDATE'i yeniden yap
          this.reservationService.delete(operation.previousState!.id);
          this.reservationService.create(operation.reservation);
          break;

        case 'DELETE':
          // DELETE'i yeniden yap
          this.reservationService.delete(operation.previousState!.id);
          break;
      }

      // Undo stack'e geri ekle
      this.undoStack.push(operation);

      return { success: true, operation };
    } catch (error) {
      return { success: false, message: `Redo hatası: ${error}` };
    }
  }

  // Undo yapılabilir mi?
  canUndo(): boolean {
    return !this.undoStack.isEmpty();
  }

  // Redo yapılabilir mi?
  canRedo(): boolean {
    return !this.redoStack.isEmpty();
  }

  // Undo stack boyutu
  undoCount(): number {
    return this.undoStack.size();
  }

  // Redo stack boyutu
  redoCount(): number {
    return this.redoStack.size();
  }

  // Son işlemi göster
  peekUndo(): Operation | undefined {
    return this.undoStack.peek();
  }

  // Sonraki redo işlemini göster
  peekRedo(): Operation | undefined {
    return this.redoStack.peek();
  }

  // Tüm geçmişi temizle
  clear(): void {
    this.undoStack.clear();
    this.redoStack.clear();
  }

  // İşlem geçmişini getir
  getHistory(): Operation[] {
    return this.undoStack.toArray();
  }
}
