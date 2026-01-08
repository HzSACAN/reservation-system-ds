// Binary Search implementasyonu
// O(log n) arama
// Sıralı listede rezervasyon aralığı bulma

// Belirli bir timestamp'ten büyük veya eşit ilk elemanın indeksini bul
export function binarySearchLowerBound<T>(
  arr: T[],
  target: number,
  getTime: (item: T) => number
): number {
  let low = 0;
  let high = arr.length;

  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (getTime(arr[mid]) < target) {
      low = mid + 1;
    } else {
      high = mid;
    }
  }

  return low;
}

// Belirli bir timestamp'ten büyük ilk elemanın indeksini bul
export function binarySearchUpperBound<T>(
  arr: T[],
  target: number,
  getTime: (item: T) => number
): number {
  let low = 0;
  let high = arr.length;

  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (getTime(arr[mid]) <= target) {
      low = mid + 1;
    } else {
      high = mid;
    }
  }

  return low;
}

// Belirli bir gün için rezervasyon aralığını bul
// Sıralı listede [dayStart, dayEnd] aralığındaki elemanları döndür
export function findReservationsInDay<T extends { start: string; end: string }>(
  sortedArr: T[],
  dayStart: number,
  dayEnd: number
): T[] {
  if (sortedArr.length === 0) return [];

  // start >= dayStart olan ilk eleman
  const startIdx = binarySearchLowerBound(
    sortedArr,
    dayStart,
    (item) => new Date(item.start).getTime()
  );

  // O günde başlayan veya o güne sarkan rezervasyonları bul
  const results: T[] = [];

  for (let i = startIdx; i < sortedArr.length; i++) {
    const itemStart = new Date(sortedArr[i].start).getTime();
    if (itemStart >= dayEnd) break;
    results.push(sortedArr[i]);
  }

  // O günden önce başlayıp o güne sarkan rezervasyonlar
  for (let i = 0; i < startIdx; i++) {
    const itemEnd = new Date(sortedArr[i].end).getTime();
    if (itemEnd > dayStart) {
      results.push(sortedArr[i]);
    }
  }

  return results;
}

// Exact match binary search
export function binarySearchExact<T>(
  arr: T[],
  target: number,
  getTime: (item: T) => number
): number {
  let low = 0;
  let high = arr.length - 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const midTime = getTime(arr[mid]);

    if (midTime === target) {
      return mid;
    } else if (midTime < target) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  return -1;
}

// Belirli ID'li elemanı binary search ile bul (ID sıralı liste için)
export function binarySearchById<T extends { id: string }>(
  sortedArr: T[],
  targetId: string
): T | undefined {
  let low = 0;
  let high = sortedArr.length - 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const compare = sortedArr[mid].id.localeCompare(targetId);

    if (compare === 0) {
      return sortedArr[mid];
    } else if (compare < 0) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  return undefined;
}
