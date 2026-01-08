// Dijkstra Tests
// Graph ve en yakın oda önerisi testleri

import { describe, it, expect, beforeEach } from 'vitest';
import { Graph } from '../src/core/graph.js';
import { RoomService } from '../src/services/room-service.js';
import { ReservationService } from '../src/services/reservation-service.js';
import { SuggestionService } from '../src/services/suggestion-service.js';
import type { Room } from '../src/models/models.js';

describe('Graph', () => {
  let graph: Graph;

  beforeEach(() => {
    graph = new Graph();
  });

  describe('node ve edge ekleme', () => {
    it('node ekleyebilmeli', () => {
      graph.addNode({ id: 'A', name: 'Node A' });
      expect(graph.hasNode('A')).toBe(true);
      expect(graph.nodeCount()).toBe(1);
    });

    it('edge ekleyebilmeli', () => {
      graph.addEdge('A', 'B', 10);
      expect(graph.hasNode('A')).toBe(true);
      expect(graph.hasNode('B')).toBe(true);
    });
  });

  describe('dijkstra', () => {
    beforeEach(() => {
      // Basit graf:
      //     10      5
      // A -----> B -----> D
      // |        |
      // |3       |2
      // v        v
      // C -----> D
      //     1
      graph.addEdge('A', 'B', 10);
      graph.addEdge('A', 'C', 3);
      graph.addEdge('B', 'D', 5);
      graph.addEdge('C', 'D', 1);
      graph.addEdge('B', 'C', 2);
    });

    it('en kısa mesafeleri bulmalı', () => {
      const results = graph.dijkstra('A');

      expect(results.get('A')?.distance).toBe(0);
      expect(results.get('C')?.distance).toBe(3);  // A -> C
      expect(results.get('D')?.distance).toBe(4);  // A -> C -> D
      expect(results.get('B')?.distance).toBe(5);  // A -> C -> B (3+2)
    });

    it('path\'leri doğru oluşturmalı', () => {
      const results = graph.dijkstra('A');

      expect(results.get('D')?.path).toEqual(['A', 'C', 'D']);
    });

    it('ulaşılamayan node için Infinity dönmeli', () => {
      graph.addNode({ id: 'E', name: 'Isolated' });
      const results = graph.dijkstra('A');

      expect(results.get('E')?.distance).toBe(Infinity);
    });
  });

  describe('findNearestNodes', () => {
    beforeEach(() => {
      graph.addEdge('A', 'B', 10);
      graph.addEdge('A', 'C', 5);
      graph.addEdge('A', 'D', 20);
      graph.addEdge('C', 'E', 3);
    });

    it('en yakın N node\'u sıralı dönmeli', () => {
      const nearest = graph.findNearestNodes('A', 3);

      expect(nearest).toHaveLength(3);
      expect(nearest[0].nodeId).toBe('C');  // 5
      expect(nearest[1].nodeId).toBe('E');  // 8 (5+3)
      expect(nearest[2].nodeId).toBe('B');  // 10
    });

    it('limit\'ten az node varsa tümünü dönmeli', () => {
      const nearest = graph.findNearestNodes('A', 10);
      expect(nearest.length).toBeLessThanOrEqual(4);
    });
  });

  describe('getDistance', () => {
    it('iki node arası mesafeyi dönmeli', () => {
      graph.addEdge('A', 'B', 10);
      graph.addEdge('B', 'C', 5);

      expect(graph.getDistance('A', 'C')).toBe(15);
    });
  });

  describe('toJson ve loadFromJson', () => {
    it('graf\'ı JSON\'a dönüştürüp geri yükleyebilmeli', () => {
      graph.addNode({ id: 'A', name: 'Node A' });
      graph.addNode({ id: 'B', name: 'Node B' });
      graph.addEdge('A', 'B', 10);

      const json = graph.toJson();
      expect(json.nodes).toHaveLength(2);
      expect(json.edges).toHaveLength(1);

      const newGraph = new Graph();
      newGraph.loadFromJson(json);

      expect(newGraph.hasNode('A')).toBe(true);
      expect(newGraph.getDistance('A', 'B')).toBe(10);
    });
  });
});

describe('SuggestionService', () => {
  let roomService: RoomService;
  let reservationService: ReservationService;
  let suggestionService: SuggestionService;

  const rooms: Room[] = [
    { id: 'room-1', name: 'Toplantı A', capacity: 10, features: ['projector'], locationNodeId: 'loc-1' },
    { id: 'room-2', name: 'Toplantı B', capacity: 8, features: ['projector'], locationNodeId: 'loc-2' },
    { id: 'room-3', name: 'Toplantı C', capacity: 15, features: ['projector', 'video'], locationNodeId: 'loc-3' },
  ];

  const graphData = {
    nodes: [
      { id: 'loc-1', name: 'Kat 1 Batı' },
      { id: 'loc-2', name: 'Kat 1 Doğu' },
      { id: 'loc-3', name: 'Kat 2' },
    ],
    edges: [
      { from: 'loc-1', to: 'loc-2', weight: 20 },
      { from: 'loc-1', to: 'loc-3', weight: 50 },
      { from: 'loc-2', to: 'loc-3', weight: 30 },
    ],
  };

  beforeEach(() => {
    roomService = new RoomService();
    reservationService = new ReservationService();
    suggestionService = new SuggestionService(roomService, reservationService);

    rooms.forEach(r => roomService.addRoom(r));
    suggestionService.loadGraph(graphData);
  });

  describe('suggestAlternativeRooms', () => {
    it('uygun odaları mesafeye göre sıralamalı', () => {
      // room-1 için alternatif oda öner (minCapacity=1 ile tüm odalar uygun)
      const suggestions = suggestionService.suggestAlternativeRooms(
        'room-1',
        '2026-01-10T10:00:00+03:00',
        '2026-01-10T11:00:00+03:00',
        1  // minCapacity - tüm odalar uygun olsun
      );

      expect(suggestions.length).toBeGreaterThan(0);
      // room-2 daha yakın (20m), room-3 daha uzak (50m)
      expect(suggestions[0].room.id).toBe('room-2');
      expect(suggestions[0].distance).toBe(20);
    });

    it('dolu odaları önermemeli', () => {
      // room-2'yi dolu yap
      reservationService.create({
        id: 'res-1',
        roomId: 'room-2',
        title: 'Blocking',
        owner: 'Someone',
        start: '2026-01-10T10:00:00+03:00',
        end: '2026-01-10T11:00:00+03:00',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      const suggestions = suggestionService.suggestAlternativeRooms(
        'room-1',
        '2026-01-10T10:00:00+03:00',
        '2026-01-10T11:00:00+03:00'
      );

      // room-2 önerilmemeli
      expect(suggestions.every(s => s.room.id !== 'room-2')).toBe(true);
    });

    it('path bilgisi içermeli', () => {
      const suggestions = suggestionService.suggestAlternativeRooms(
        'room-1',
        '2026-01-10T10:00:00+03:00',
        '2026-01-10T11:00:00+03:00'
      );

      expect(suggestions[0].path).toBeDefined();
      expect(suggestions[0].path.length).toBeGreaterThan(0);
    });
  });

  describe('suggestAlternativeTimeSlots', () => {
    it('boş zaman dilimlerini önermeli', () => {
      // Sabah 10-11 arası dolu yap
      reservationService.create({
        id: 'res-1',
        roomId: 'room-1',
        title: 'Morning Meeting',
        owner: 'Someone',
        start: '2026-01-10T10:00:00+03:00',
        end: '2026-01-10T11:00:00+03:00',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      const slots = suggestionService.suggestAlternativeTimeSlots(
        'room-1',
        '2026-01-10T10:00:00+03:00',
        '2026-01-10T11:00:00+03:00',
        '2026-01-10'
      );

      expect(slots.length).toBeGreaterThan(0);
      // 08:00-10:00 veya 11:00+ olmalı
    });
  });

  describe('suggestAll', () => {
    it('hem oda hem zaman önerisi dönmeli', () => {
      const all = suggestionService.suggestAll(
        'room-1',
        '2026-01-10T10:00:00+03:00',
        '2026-01-10T11:00:00+03:00'
      );

      expect(all.alternativeRooms).toBeDefined();
      expect(all.alternativeTimeSlots).toBeDefined();
    });
  });
});
