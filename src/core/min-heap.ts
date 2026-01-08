// Generic Min-Heap
// O(log n) insert, O(log n) extractMin, O(1) peek
// "En erken biten rezervasyon" sorguları için kullanılır

export class MinHeap<T> {
  private heap: T[] = [];
  private compare: (a: T, b: T) => number;

  constructor(compareFn: (a: T, b: T) => number) {
    this.compare = compareFn;
  }

  // Parent, left, right indeksleri
  private parent(i: number): number {
    return Math.floor((i - 1) / 2);
  }

  private left(i: number): number {
    return 2 * i + 1;
  }

  private right(i: number): number {
    return 2 * i + 2;
  }

  // Swap
  private swap(i: number, j: number): void {
    [this.heap[i], this.heap[j]] = [this.heap[j], this.heap[i]];
  }

  // Heapify up (insert sonrası)
  private heapifyUp(i: number): void {
    while (i > 0 && this.compare(this.heap[i], this.heap[this.parent(i)]) < 0) {
      this.swap(i, this.parent(i));
      i = this.parent(i);
    }
  }

  // Heapify down (extract sonrası)
  private heapifyDown(i: number): void {
    const size = this.heap.length;
    let smallest = i;

    const l = this.left(i);
    const r = this.right(i);

    if (l < size && this.compare(this.heap[l], this.heap[smallest]) < 0) {
      smallest = l;
    }

    if (r < size && this.compare(this.heap[r], this.heap[smallest]) < 0) {
      smallest = r;
    }

    if (smallest !== i) {
      this.swap(i, smallest);
      this.heapifyDown(smallest);
    }
  }

  // Insert - O(log n)
  insert(item: T): void {
    this.heap.push(item);
    this.heapifyUp(this.heap.length - 1);
  }

  // Extract minimum - O(log n)
  extractMin(): T | undefined {
    if (this.heap.length === 0) return undefined;

    const min = this.heap[0];
    const last = this.heap.pop()!;

    if (this.heap.length > 0) {
      this.heap[0] = last;
      this.heapifyDown(0);
    }

    return min;
  }

  // Peek minimum - O(1)
  peek(): T | undefined {
    return this.heap[0];
  }

  // Size
  size(): number {
    return this.heap.length;
  }

  // Empty check
  isEmpty(): boolean {
    return this.heap.length === 0;
  }

  // Belirli bir elemanı sil (ID ile) - O(n)
  remove(predicate: (item: T) => boolean): boolean {
    const index = this.heap.findIndex(predicate);
    if (index === -1) return false;

    const last = this.heap.pop()!;
    if (index < this.heap.length) {
      this.heap[index] = last;
      this.heapifyDown(index);
      this.heapifyUp(index);
    }

    return true;
  }

  // Tüm elemanları döndür (heap sırasıyla)
  toArray(): T[] {
    return [...this.heap];
  }

  // Heap'i yeniden oluştur (bulk insert için)
  buildHeap(items: T[]): void {
    this.heap = [...items];
    for (let i = Math.floor(this.heap.length / 2) - 1; i >= 0; i--) {
      this.heapifyDown(i);
    }
  }

  // Clear
  clear(): void {
    this.heap = [];
  }
}
