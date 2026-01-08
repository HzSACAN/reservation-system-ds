// API Routes
// REST endpoints for GUI

import { Router, type Request, type Response } from 'express';
import {
  roomService,
  reservationService,
  waitlistService,
  undoRedoService,
  suggestionService,
  availabilityService,
  saveAllData,
} from './services-init.js';
import type { Reservation, WaitlistRequest } from '../src/models/index.js';

export const router = Router();

// ===== ROOMS =====

// GET /api/rooms - Tüm odaları getir
router.get('/rooms', (req: Request, res: Response) => {
  const rooms = roomService.getAllRooms();
  res.json({ success: true, data: rooms });
});

// GET /api/rooms/:id - Belirli odayı getir
router.get('/rooms/:id', (req: Request, res: Response) => {
  const room = roomService.getRoom(req.params.id);
  if (room) {
    res.json({ success: true, data: room });
  } else {
    res.status(404).json({ success: false, error: 'Oda bulunamadı' });
  }
});

// ===== RESERVATIONS =====

// GET /api/reservations - Rezervasyonları getir (query params ile filtreleme)
router.get('/reservations', (req: Request, res: Response) => {
  const { date, roomId } = req.query;

  let reservations: Reservation[];

  if (date) {
    reservations = reservationService.getByDate(date as string, roomId as string | undefined);
  } else if (roomId) {
    reservations = reservationService.getByRoom(roomId as string);
  } else {
    reservations = reservationService.getAll();
  }

  res.json({ success: true, data: reservations });
});

// GET /api/reservations/:id - Belirli rezervasyonu getir
router.get('/reservations/:id', (req: Request, res: Response) => {
  const reservation = reservationService.get(req.params.id);
  if (reservation) {
    res.json({ success: true, data: reservation });
  } else {
    res.status(404).json({ success: false, error: 'Rezervasyon bulunamadı' });
  }
});

// POST /api/reservations - Yeni rezervasyon oluştur
router.post('/reservations', (req: Request, res: Response) => {
  const { roomId, title, owner, start, end } = req.body;

  if (!roomId || !title || !owner || !start || !end) {
    res.status(400).json({ success: false, error: 'Eksik alanlar: roomId, title, owner, start, end' });
    return;
  }

  const room = roomService.getRoom(roomId);
  if (!room) {
    res.status(404).json({ success: false, error: 'Oda bulunamadı' });
    return;
  }

  const reservation: Reservation = {
    id: `res-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    roomId,
    title,
    owner,
    start,
    end,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const result = reservationService.create(reservation);

  if (result.success) {
    undoRedoService.recordCreate(reservation);
    saveAllData();
    res.status(201).json({ success: true, data: reservation });
  } else {
    // Çakışma var - alternatifler öner
    const suggestions = suggestionService.suggestAll(roomId, start, end, room.capacity);
    res.status(409).json({
      success: false,
      error: 'Çakışma tespit edildi',
      conflicts: result.conflicts,
      suggestions: {
        alternativeRooms: suggestions.alternativeRooms.map(ar => ({
          room: ar.room,
          distance: ar.distance,
          path: ar.path,
        })),
        alternativeTimeSlots: suggestions.alternativeTimeSlots,
      },
    });
  }
});

// PUT /api/reservations/:id - Rezervasyon güncelle
router.put('/reservations/:id', (req: Request, res: Response) => {
  const existing = reservationService.get(req.params.id);
  if (!existing) {
    res.status(404).json({ success: false, error: 'Rezervasyon bulunamadı' });
    return;
  }

  const result = reservationService.update(req.params.id, req.body);

  if (result.success && result.updated) {
    undoRedoService.recordUpdate(existing, result.updated);
    saveAllData();
    res.json({ success: true, data: result.updated });
  } else {
    res.status(409).json({
      success: false,
      error: 'Güncelleme başarısız - çakışma var',
      conflicts: result.conflicts,
    });
  }
});

// DELETE /api/reservations/:id - Rezervasyon sil
router.delete('/reservations/:id', (req: Request, res: Response) => {
  const deleted = reservationService.delete(req.params.id);

  if (deleted) {
    undoRedoService.recordDelete(deleted);

    // Bekleme listesini kontrol et
    const matches = waitlistService.processQueue();
    
    saveAllData();
    
    res.json({
      success: true,
      data: deleted,
      waitlistMatches: matches.map(m => ({
        request: m.request,
        reservation: m.reservation,
      })),
    });
  } else {
    res.status(404).json({ success: false, error: 'Rezervasyon bulunamadı' });
  }
});

// ===== AVAILABILITY =====

// POST /api/availability - Uygunluk kontrolü
router.post('/availability', (req: Request, res: Response) => {
  const { roomId, start, end, minCapacity, features } = req.body;

  if (!start || !end) {
    res.status(400).json({ success: false, error: 'start ve end gerekli' });
    return;
  }

  if (roomId) {
    const result = availabilityService.checkRoomAvailability(roomId, start, end);
    res.json({ success: true, data: result });
  } else {
    const availableRooms = availabilityService.findAvailableRooms(start, end, minCapacity, features);
    res.json({ success: true, data: { availableRooms } });
  }
});

// GET /api/availability/free-slots - Boş slotları getir
router.get('/availability/free-slots', (req: Request, res: Response) => {
  const { roomId, date } = req.query;

  if (!roomId || !date) {
    res.status(400).json({ success: false, error: 'roomId ve date gerekli' });
    return;
  }

  const freeSlots = availabilityService.getFreeTimeSlots(roomId as string, date as string);
  res.json({ success: true, data: freeSlots });
});

// GET /api/availability/summary - Günlük özet
router.get('/availability/summary', (req: Request, res: Response) => {
  const { date } = req.query;

  if (!date) {
    res.status(400).json({ success: false, error: 'date gerekli' });
    return;
  }

  const summary = availabilityService.getDailySummary(date as string);
  res.json({ success: true, data: summary });
});

// ===== SUGGESTIONS =====

// POST /api/suggest - Alternatif öner
router.post('/suggest', (req: Request, res: Response) => {
  const { roomId, start, end, minCapacity, features } = req.body;

  if (!roomId || !start || !end) {
    res.status(400).json({ success: false, error: 'roomId, start ve end gerekli' });
    return;
  }

  const suggestions = suggestionService.suggestAll(roomId, start, end, minCapacity, features);
  res.json({
    success: true,
    data: {
      alternativeRooms: suggestions.alternativeRooms.map(ar => ({
        room: ar.room,
        distance: ar.distance,
        path: ar.path,
      })),
      alternativeTimeSlots: suggestions.alternativeTimeSlots,
    },
  });
});

// ===== WAITLIST =====

// GET /api/waitlist - Bekleme listesini getir
router.get('/waitlist', (req: Request, res: Response) => {
  const requests = waitlistService.getAll();
  res.json({ success: true, data: requests });
});

// POST /api/waitlist - Bekleme listesine ekle
router.post('/waitlist', (req: Request, res: Response) => {
  const { roomId, minCapacity, features, desiredStart, desiredEnd, owner } = req.body;

  if (!desiredStart || !desiredEnd || !owner) {
    res.status(400).json({ success: false, error: 'desiredStart, desiredEnd ve owner gerekli' });
    return;
  }

  const request: WaitlistRequest = {
    id: `wait-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    roomId: roomId || undefined,
    minCapacity: minCapacity || 1,
    features: features || [],
    desiredStart,
    desiredEnd,
    owner,
    createdAt: new Date().toISOString(),
  };

  waitlistService.add(request);
  saveAllData();

  res.status(201).json({ success: true, data: request });
});

// DELETE /api/waitlist/:id - Bekleme listesinden sil
router.delete('/waitlist/:id', (req: Request, res: Response) => {
  const removed = waitlistService.remove(req.params.id);

  if (removed) {
    saveAllData();
    res.json({ success: true });
  } else {
    res.status(404).json({ success: false, error: 'İstek bulunamadı' });
  }
});

// POST /api/waitlist/retry - Bekleme listesini tekrar dene
router.post('/waitlist/retry', (req: Request, res: Response) => {
  const matches = waitlistService.processQueue();
  saveAllData();

  res.json({
    success: true,
    data: {
      matched: matches.length,
      results: matches.map(m => ({
        request: m.request,
        reservation: m.reservation,
      })),
    },
  });
});

// ===== UNDO/REDO =====

// POST /api/undo - Geri al
router.post('/undo', (req: Request, res: Response) => {
  const result = undoRedoService.undo();

  if (result.success) {
    saveAllData();
    res.json({
      success: true,
      data: {
        operation: result.operation,
        canUndo: undoRedoService.canUndo(),
        canRedo: undoRedoService.canRedo(),
      },
    });
  } else {
    res.status(400).json({ success: false, error: result.message });
  }
});

// POST /api/redo - Yeniden yap
router.post('/redo', (req: Request, res: Response) => {
  const result = undoRedoService.redo();

  if (result.success) {
    saveAllData();
    res.json({
      success: true,
      data: {
        operation: result.operation,
        canUndo: undoRedoService.canUndo(),
        canRedo: undoRedoService.canRedo(),
      },
    });
  } else {
    res.status(400).json({ success: false, error: result.message });
  }
});

// GET /api/undo-redo/status - Undo/Redo durumu
router.get('/undo-redo/status', (req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      canUndo: undoRedoService.canUndo(),
      canRedo: undoRedoService.canRedo(),
      undoCount: undoRedoService.undoCount(),
      redoCount: undoRedoService.redoCount(),
    },
  });
});

// ===== STATS =====

// GET /api/stats - İstatistikler
router.get('/stats', (req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      roomCount: roomService.count(),
      reservationCount: reservationService.count(),
      waitlistCount: waitlistService.size(),
      earliestEnding: reservationService.getEarliestEnding(),
    },
  });
});
