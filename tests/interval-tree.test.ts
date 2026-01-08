// Interval Tree Tests
// AVL tabanlı interval tree çakışma testleri

import { describe, it, expect, beforeEach } from 'vitest';
import { IntervalTree } from '../src/core/interval-tree.js';

describe('IntervalTree', () => {
  let tree: IntervalTree;

  beforeEach(() => {
    tree = new IntervalTree();
  });

  describe('insert', () => {
    it('boş ağaca ekleme yapabilmeli', () => {
      tree.insert({ start: 100, end: 200 });
      expect(tree.size()).toBe(1);
      expect(tree.isEmpty()).toBe(false);
    });

    it('çoklu ekleme yapabilmeli', () => {
      tree.insert({ start: 100, end: 200 });
      tree.insert({ start: 50, end: 150 });
      tree.insert({ start: 300, end: 400 });
      expect(tree.size()).toBe(3);
    });

    it('AVL dengesini korumalı', () => {
      // Sıralı ekleme - dengesiz olabilir
      tree.insert({ start: 100, end: 200 });
      tree.insert({ start: 200, end: 300 });
      tree.insert({ start: 300, end: 400 });
      tree.insert({ start: 400, end: 500 });
      tree.insert({ start: 500, end: 600 });

      // Ağaç hala düzgün çalışmalı
      expect(tree.size()).toBe(5);
      expect(tree.hasOverlap(250, 350)).toBe(true);
    });
  });

  describe('hasOverlap', () => {
    beforeEach(() => {
      // [100,200], [300,400], [500,600]
      tree.insert({ start: 100, end: 200, data: { id: '1' } });
      tree.insert({ start: 300, end: 400, data: { id: '2' } });
      tree.insert({ start: 500, end: 600, data: { id: '3' } });
    });

    it('çakışma varsa true dönmeli', () => {
      expect(tree.hasOverlap(150, 250)).toBe(true); // [100,200] ile çakışıyor
      expect(tree.hasOverlap(350, 450)).toBe(true); // [300,400] ile çakışıyor
      expect(tree.hasOverlap(550, 650)).toBe(true); // [500,600] ile çakışıyor
    });

    it('çakışma yoksa false dönmeli', () => {
      expect(tree.hasOverlap(200, 300)).toBe(false); // Arada boşluk
      expect(tree.hasOverlap(400, 500)).toBe(false); // Arada boşluk
      expect(tree.hasOverlap(700, 800)).toBe(false); // Tamamen dışarıda
      expect(tree.hasOverlap(0, 50)).toBe(false);    // Öncesinde
    });

    it('sınır değerlerde doğru çalışmalı', () => {
      // Aralıklar açık-kapalı: [start, end)
      expect(tree.hasOverlap(200, 250)).toBe(false); // Tam bitişten sonra
      expect(tree.hasOverlap(50, 100)).toBe(false);  // Tam başlangıçtan önce
    });

    it('tam örtüşme tespit etmeli', () => {
      expect(tree.hasOverlap(100, 200)).toBe(true); // Tam aynı
      expect(tree.hasOverlap(50, 250)).toBe(true);  // Tamamen kapsıyor
      expect(tree.hasOverlap(120, 180)).toBe(true); // İçinde
    });
  });

  describe('findOverlaps', () => {
    beforeEach(() => {
      tree.insert({ start: 100, end: 200, data: { id: '1' } });
      tree.insert({ start: 150, end: 250, data: { id: '2' } });
      tree.insert({ start: 300, end: 400, data: { id: '3' } });
    });

    it('çakışan tüm aralıkları dönmeli', () => {
      const overlaps = tree.findOverlaps(175, 225);
      expect(overlaps.length).toBe(2);
      expect(overlaps.some(o => o.data?.id === '1')).toBe(true);
      expect(overlaps.some(o => o.data?.id === '2')).toBe(true);
    });

    it('çakışma yoksa boş dizi dönmeli', () => {
      const overlaps = tree.findOverlaps(250, 300);
      expect(overlaps.length).toBe(0);
    });
  });

  describe('delete', () => {
    it('tek eleman silebilmeli', () => {
      tree.insert({ start: 100, end: 200, data: { id: '1' } });
      tree.delete({ start: 100, end: 200, data: { id: '1' } });
      expect(tree.size()).toBe(0);
      expect(tree.isEmpty()).toBe(true);
    });

    it('silme sonrası diğer elemanlar korunmalı', () => {
      tree.insert({ start: 100, end: 200, data: { id: '1' } });
      tree.insert({ start: 300, end: 400, data: { id: '2' } });
      tree.delete({ start: 100, end: 200, data: { id: '1' } });
      
      expect(tree.size()).toBe(1);
      expect(tree.hasOverlap(100, 200)).toBe(false);
      expect(tree.hasOverlap(300, 400)).toBe(true);
    });

    it('ardışık silmeler doğru çalışmalı', () => {
      tree.insert({ start: 100, end: 200, data: { id: '1' } });
      tree.insert({ start: 300, end: 400, data: { id: '2' } });
      tree.insert({ start: 500, end: 600, data: { id: '3' } });

      tree.delete({ start: 300, end: 400, data: { id: '2' } });
      expect(tree.size()).toBe(2);
      expect(tree.hasOverlap(300, 400)).toBe(false);

      tree.delete({ start: 100, end: 200, data: { id: '1' } });
      expect(tree.size()).toBe(1);

      tree.delete({ start: 500, end: 600, data: { id: '3' } });
      expect(tree.isEmpty()).toBe(true);
    });
  });

  describe('getIntervalsInRange', () => {
    beforeEach(() => {
      // Bir günün farklı saatlerinde rezervasyonlar
      tree.insert({ start: 9 * 60, end: 10 * 60, data: { title: 'Sabah' } });
      tree.insert({ start: 14 * 60, end: 16 * 60, data: { title: 'Öğleden sonra' } });
      tree.insert({ start: 18 * 60, end: 19 * 60, data: { title: 'Akşam' } });
    });

    it('belirli aralıktaki rezervasyonları getirmeli', () => {
      // 08:00 - 12:00 arası
      const morning = tree.getIntervalsInRange(8 * 60, 12 * 60);
      expect(morning.length).toBe(1);
      expect(morning[0].data?.title).toBe('Sabah');
    });

    it('tüm gün aralığını getirmeli', () => {
      const all = tree.getIntervalsInRange(0, 24 * 60);
      expect(all.length).toBe(3);
    });
  });

  describe('getAllIntervals', () => {
    it('tüm aralıkları sıralı dönmeli', () => {
      tree.insert({ start: 300, end: 400 });
      tree.insert({ start: 100, end: 200 });
      tree.insert({ start: 500, end: 600 });

      const all = tree.getAllIntervals();
      expect(all.length).toBe(3);
      // Inorder - sıralı
      expect(all[0].start).toBe(100);
      expect(all[1].start).toBe(300);
      expect(all[2].start).toBe(500);
    });
  });
});
