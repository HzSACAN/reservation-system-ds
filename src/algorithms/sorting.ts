// Mergesort - startTime sıralama için
// O(n log n) time, O(n) space
// Stable sort

import type { Reservation } from '../models/models.js';

export function mergesortByStartTime<T extends { start: string }>(arr: T[]): T[] {
  if (arr.length <= 1) return arr;

  const mid = Math.floor(arr.length / 2);
  const left = mergesortByStartTime(arr.slice(0, mid));
  const right = mergesortByStartTime(arr.slice(mid));

  return merge(left, right);
}

function merge<T extends { start: string }>(left: T[], right: T[]): T[] {
  const result: T[] = [];
  let i = 0, j = 0;

  while (i < left.length && j < right.length) {
    const leftTime = new Date(left[i].start).getTime();
    const rightTime = new Date(right[j].start).getTime();

    if (leftTime <= rightTime) {
      result.push(left[i++]);
    } else {
      result.push(right[j++]);
    }
  }

  return [...result, ...left.slice(i), ...right.slice(j)];
}

// Quicksort - roomId + startTime sıralama için
// O(n log n) average, O(n²) worst case
// In-place variant

export function quicksortByRoomAndTime<T extends { roomId: string; start: string }>(arr: T[]): T[] {
  const result = [...arr];
  quicksortHelper(result, 0, result.length - 1);
  return result;
}

function quicksortHelper<T extends { roomId: string; start: string }>(
  arr: T[],
  low: number,
  high: number
): void {
  if (low < high) {
    const pivotIndex = partition(arr, low, high);
    quicksortHelper(arr, low, pivotIndex - 1);
    quicksortHelper(arr, pivotIndex + 1, high);
  }
}

function partition<T extends { roomId: string; start: string }>(
  arr: T[],
  low: number,
  high: number
): number {
  const pivot = arr[high];
  let i = low - 1;

  for (let j = low; j < high; j++) {
    if (compareRoomAndTime(arr[j], pivot) <= 0) {
      i++;
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  }

  [arr[i + 1], arr[high]] = [arr[high], arr[i + 1]];
  return i + 1;
}

function compareRoomAndTime<T extends { roomId: string; start: string }>(a: T, b: T): number {
  // Önce roomId'ye göre
  const roomCompare = a.roomId.localeCompare(b.roomId);
  if (roomCompare !== 0) return roomCompare;

  // Sonra startTime'a göre
  return new Date(a.start).getTime() - new Date(b.start).getTime();
}

// Heapsort alternatif implementasyonu
export function heapsortByEndTime<T extends { end: string }>(arr: T[]): T[] {
  const result = [...arr];
  const n = result.length;

  // Max-heap oluştur
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    heapify(result, n, i);
  }

  // Heap'ten çıkar
  for (let i = n - 1; i > 0; i--) {
    [result[0], result[i]] = [result[i], result[0]];
    heapify(result, i, 0);
  }

  return result;
}

function heapify<T extends { end: string }>(arr: T[], n: number, i: number): void {
  let largest = i;
  const left = 2 * i + 1;
  const right = 2 * i + 2;

  if (left < n && new Date(arr[left].end).getTime() > new Date(arr[largest].end).getTime()) {
    largest = left;
  }

  if (right < n && new Date(arr[right].end).getTime() > new Date(arr[largest].end).getTime()) {
    largest = right;
  }

  if (largest !== i) {
    [arr[i], arr[largest]] = [arr[largest], arr[i]];
    heapify(arr, n, largest);
  }
}
