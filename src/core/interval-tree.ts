// AVL-based Interval Tree
// Her node: [start, end] aralığı, maxEnd (subtree'deki max end), height (AVL dengesi)
// O(log n) insert, delete, overlap search

export interface Interval {
  start: number;  // timestamp (ms)
  end: number;
  data?: any;     // rezervasyon verisi
}

export interface IntervalNode {
  interval: Interval;
  maxEnd: number;
  height: number;
  left: IntervalNode | null;
  right: IntervalNode | null;
}

export class IntervalTree {
  root: IntervalNode | null = null;

  // AVL height hesaplama
  private getHeight(node: IntervalNode | null): number {
    return node ? node.height : 0;
  }

  // Balance factor
  private getBalance(node: IntervalNode | null): number {
    return node ? this.getHeight(node.left) - this.getHeight(node.right) : 0;
  }

  // MaxEnd güncelle
  private updateMaxEnd(node: IntervalNode): void {
    node.maxEnd = node.interval.end;
    if (node.left) node.maxEnd = Math.max(node.maxEnd, node.left.maxEnd);
    if (node.right) node.maxEnd = Math.max(node.maxEnd, node.right.maxEnd);
  }

  // Height güncelle
  private updateHeight(node: IntervalNode): void {
    node.height = 1 + Math.max(this.getHeight(node.left), this.getHeight(node.right));
  }

  // Sağa döndür (LL case)
  private rotateRight(y: IntervalNode): IntervalNode {
    const x = y.left!;
    const T2 = x.right;

    x.right = y;
    y.left = T2;

    this.updateHeight(y);
    this.updateMaxEnd(y);
    this.updateHeight(x);
    this.updateMaxEnd(x);

    return x;
  }

  // Sola döndür (RR case)
  private rotateLeft(x: IntervalNode): IntervalNode {
    const y = x.right!;
    const T2 = y.left;

    y.left = x;
    x.right = T2;

    this.updateHeight(x);
    this.updateMaxEnd(x);
    this.updateHeight(y);
    this.updateMaxEnd(y);

    return y;
  }

  // Node oluştur
  private createNode(interval: Interval): IntervalNode {
    return {
      interval,
      maxEnd: interval.end,
      height: 1,
      left: null,
      right: null,
    };
  }

  // Insert - O(log n)
  insert(interval: Interval): void {
    this.root = this.insertNode(this.root, interval);
  }

  private insertNode(node: IntervalNode | null, interval: Interval): IntervalNode {
    if (!node) return this.createNode(interval);

    // BST insert (start'a göre sırala)
    if (interval.start < node.interval.start) {
      node.left = this.insertNode(node.left, interval);
    } else {
      node.right = this.insertNode(node.right, interval);
    }

    // Height ve maxEnd güncelle
    this.updateHeight(node);
    this.updateMaxEnd(node);

    // AVL dengele
    return this.balance(node, interval);
  }

  private balance(node: IntervalNode, interval: Interval): IntervalNode {
    const balance = this.getBalance(node);

    // LL Case
    if (balance > 1 && node.left && interval.start < node.left.interval.start) {
      return this.rotateRight(node);
    }

    // RR Case
    if (balance < -1 && node.right && interval.start >= node.right.interval.start) {
      return this.rotateLeft(node);
    }

    // LR Case
    if (balance > 1 && node.left && interval.start >= node.left.interval.start) {
      node.left = this.rotateLeft(node.left);
      return this.rotateRight(node);
    }

    // RL Case
    if (balance < -1 && node.right && interval.start < node.right.interval.start) {
      node.right = this.rotateRight(node.right);
      return this.rotateLeft(node);
    }

    return node;
  }

  // Delete - O(log n)
  delete(interval: Interval): void {
    this.root = this.deleteNode(this.root, interval);
  }

  private deleteNode(node: IntervalNode | null, interval: Interval): IntervalNode | null {
    if (!node) return null;

    if (interval.start < node.interval.start) {
      node.left = this.deleteNode(node.left, interval);
    } else if (interval.start > node.interval.start) {
      node.right = this.deleteNode(node.right, interval);
    } else if (interval.end === node.interval.end && interval.data?.id === node.interval.data?.id) {
      // Node bulundu, sil
      if (!node.left || !node.right) {
        node = node.left || node.right;
      } else {
        // İki çocuk var, successor bul
        const successor = this.getMinNode(node.right);
        node.interval = successor.interval;
        node.right = this.deleteNode(node.right, successor.interval);
      }
    } else {
      // Aynı start'a sahip başka node olabilir
      node.right = this.deleteNode(node.right, interval);
    }

    if (!node) return null;

    this.updateHeight(node);
    this.updateMaxEnd(node);

    return this.rebalance(node);
  }

  private rebalance(node: IntervalNode): IntervalNode {
    const balance = this.getBalance(node);

    // LL
    if (balance > 1 && this.getBalance(node.left) >= 0) {
      return this.rotateRight(node);
    }

    // LR
    if (balance > 1 && this.getBalance(node.left) < 0) {
      node.left = this.rotateLeft(node.left!);
      return this.rotateRight(node);
    }

    // RR
    if (balance < -1 && this.getBalance(node.right) <= 0) {
      return this.rotateLeft(node);
    }

    // RL
    if (balance < -1 && this.getBalance(node.right) > 0) {
      node.right = this.rotateRight(node.right!);
      return this.rotateLeft(node);
    }

    return node;
  }

  private getMinNode(node: IntervalNode): IntervalNode {
    while (node.left) node = node.left;
    return node;
  }

  // Overlap kontrolü - aralık çakışıyor mu? O(log n)
  hasOverlap(start: number, end: number): boolean {
    return this.searchOverlap(this.root, start, end) !== null;
  }

  // Çakışan tüm aralıkları bul - O(k log n) k = sonuç sayısı
  findOverlaps(start: number, end: number): Interval[] {
    const results: Interval[] = [];
    this.findOverlapsHelper(this.root, start, end, results);
    return results;
  }

  private findOverlapsHelper(
    node: IntervalNode | null,
    start: number,
    end: number,
    results: Interval[]
  ): void {
    if (!node) return;

    // Bu node çakışıyor mu?
    if (this.intervalsOverlap(node.interval.start, node.interval.end, start, end)) {
      results.push(node.interval);
    }

    // Sol subtree'de potansiyel çakışma var mı?
    if (node.left && node.left.maxEnd > start) {
      this.findOverlapsHelper(node.left, start, end, results);
    }

    // Sağ subtree'de potansiyel çakışma var mı?
    if (node.right && node.interval.start < end) {
      this.findOverlapsHelper(node.right, start, end, results);
    }
  }

  private searchOverlap(node: IntervalNode | null, start: number, end: number): Interval | null {
    if (!node) return null;

    if (this.intervalsOverlap(node.interval.start, node.interval.end, start, end)) {
      return node.interval;
    }

    if (node.left && node.left.maxEnd > start) {
      const found = this.searchOverlap(node.left, start, end);
      if (found) return found;
    }

    return this.searchOverlap(node.right, start, end);
  }

  // İki aralık çakışıyor mu?
  private intervalsOverlap(s1: number, e1: number, s2: number, e2: number): boolean {
    return s1 < e2 && s2 < e1;
  }

  // Belirli gün için tüm rezervasyonları getir
  getIntervalsInRange(dayStart: number, dayEnd: number): Interval[] {
    const results: Interval[] = [];
    this.collectInRange(this.root, dayStart, dayEnd, results);
    return results;
  }

  private collectInRange(
    node: IntervalNode | null,
    dayStart: number,
    dayEnd: number,
    results: Interval[]
  ): void {
    if (!node) return;

    // Node bu gün içinde mi?
    if (node.interval.start < dayEnd && node.interval.end > dayStart) {
      results.push(node.interval);
    }

    if (node.left && node.left.maxEnd > dayStart) {
      this.collectInRange(node.left, dayStart, dayEnd, results);
    }

    if (node.right && node.interval.start < dayEnd) {
      this.collectInRange(node.right, dayStart, dayEnd, results);
    }
  }

  // Tüm intervalleri döndür (inorder)
  getAllIntervals(): Interval[] {
    const results: Interval[] = [];
    this.inorder(this.root, results);
    return results;
  }

  private inorder(node: IntervalNode | null, results: Interval[]): void {
    if (!node) return;
    this.inorder(node.left, results);
    results.push(node.interval);
    this.inorder(node.right, results);
  }

  // Ağaç boş mu?
  isEmpty(): boolean {
    return this.root === null;
  }

  // Node sayısı
  size(): number {
    return this.countNodes(this.root);
  }

  private countNodes(node: IntervalNode | null): number {
    if (!node) return 0;
    return 1 + this.countNodes(node.left) + this.countNodes(node.right);
  }
}
