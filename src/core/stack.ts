// Generic Stack
// O(1) push, pop, peek
// Undo/Redo işlemleri için kullanılır

export class Stack<T> {
  private items: T[] = [];

  // Push - O(1)
  push(item: T): void {
    this.items.push(item);
  }

  // Pop - O(1)
  pop(): T | undefined {
    return this.items.pop();
  }

  // Peek - O(1)
  peek(): T | undefined {
    return this.items[this.items.length - 1];
  }

  // Size
  size(): number {
    return this.items.length;
  }

  // Empty check
  isEmpty(): boolean {
    return this.items.length === 0;
  }

  // Clear
  clear(): void {
    this.items = [];
  }

  // Tüm elemanları döndür
  toArray(): T[] {
    return [...this.items];
  }
}
