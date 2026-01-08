// Generic FIFO Queue
// O(1) enqueue (amortized), O(1) dequeue
// Waitlist için kullanılır

export class Queue<T> {
  private items: T[] = [];
  private head: number = 0;

  // Enqueue - O(1) amortized
  enqueue(item: T): void {
    this.items.push(item);
  }

  // Dequeue - O(1)
  dequeue(): T | undefined {
    if (this.isEmpty()) return undefined;

    const item = this.items[this.head];
    this.head++;

    // Bellek optimizasyonu: yarıdan fazlası kullanıldıysa temizle
    if (this.head > this.items.length / 2) {
      this.items = this.items.slice(this.head);
      this.head = 0;
    }

    return item;
  }

  // Peek (front) - O(1)
  peek(): T | undefined {
    return this.isEmpty() ? undefined : this.items[this.head];
  }

  // Size
  size(): number {
    return this.items.length - this.head;
  }

  // Empty check
  isEmpty(): boolean {
    return this.size() === 0;
  }

  // Clear
  clear(): void {
    this.items = [];
    this.head = 0;
  }

  // Tüm elemanları döndür
  toArray(): T[] {
    return this.items.slice(this.head);
  }

  // Belirli bir elemanı sil (ID ile)
  remove(predicate: (item: T) => boolean): boolean {
    const actualItems = this.items.slice(this.head);
    const index = actualItems.findIndex(predicate);
    
    if (index === -1) return false;
    
    actualItems.splice(index, 1);
    this.items = actualItems;
    this.head = 0;
    
    return true;
  }
}
