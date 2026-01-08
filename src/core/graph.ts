// Weighted Graph + Dijkstra
// Oda konumları için kullanılır
// Alternatif oda önerirken en yakın oda bulma

export interface GraphNode {
  id: string;
  name: string;
}

export interface GraphEdge {
  from: string;
  to: string;
  weight: number;  // mesafe/ağırlık
}

export interface DijkstraResult {
  nodeId: string;
  distance: number;
  path: string[];
}

export class Graph {
  private adjacencyList: Map<string, Map<string, number>> = new Map();
  private nodes: Map<string, GraphNode> = new Map();

  // Node ekle
  addNode(node: GraphNode): void {
    if (!this.adjacencyList.has(node.id)) {
      this.adjacencyList.set(node.id, new Map());
      this.nodes.set(node.id, node);
    }
  }

  // Edge ekle (undirected)
  addEdge(from: string, to: string, weight: number): void {
    if (!this.adjacencyList.has(from)) {
      this.addNode({ id: from, name: from });
    }
    if (!this.adjacencyList.has(to)) {
      this.addNode({ id: to, name: to });
    }

    this.adjacencyList.get(from)!.set(to, weight);
    this.adjacencyList.get(to)!.set(from, weight);
  }

  // Node getir
  getNode(id: string): GraphNode | undefined {
    return this.nodes.get(id);
  }

  // Tüm node'ları getir
  getAllNodes(): GraphNode[] {
    return Array.from(this.nodes.values());
  }

  // Dijkstra algoritması - O((V + E) log V) with min-heap
  dijkstra(startNodeId: string): Map<string, DijkstraResult> {
    const distances = new Map<string, number>();
    const previous = new Map<string, string | null>();
    const visited = new Set<string>();
    const results = new Map<string, DijkstraResult>();

    // Initialize distances
    for (const nodeId of this.adjacencyList.keys()) {
      distances.set(nodeId, nodeId === startNodeId ? 0 : Infinity);
      previous.set(nodeId, null);
    }

    // Priority queue yerine basit implementasyon (küçük graf için yeterli)
    // Gerçek uygulamada MinHeap kullanılabilir
    while (visited.size < this.adjacencyList.size) {
      // En küçük mesafeli ziyaret edilmemiş node'u bul
      let minDistance = Infinity;
      let minNode: string | null = null;

      for (const [nodeId, distance] of distances) {
        if (!visited.has(nodeId) && distance < minDistance) {
          minDistance = distance;
          minNode = nodeId;
        }
      }

      if (minNode === null) break;

      visited.add(minNode);

      // Komşuları güncelle
      const neighbors = this.adjacencyList.get(minNode);
      if (neighbors) {
        for (const [neighbor, weight] of neighbors) {
          if (!visited.has(neighbor)) {
            const newDistance = distances.get(minNode)! + weight;
            if (newDistance < distances.get(neighbor)!) {
              distances.set(neighbor, newDistance);
              previous.set(neighbor, minNode);
            }
          }
        }
      }
    }

    // Sonuçları oluştur
    for (const nodeId of this.adjacencyList.keys()) {
      const path = this.buildPath(previous, startNodeId, nodeId);
      results.set(nodeId, {
        nodeId,
        distance: distances.get(nodeId) ?? Infinity,
        path,
      });
    }

    return results;
  }

  // Path oluştur
  private buildPath(previous: Map<string, string | null>, start: string, end: string): string[] {
    const path: string[] = [];
    let current: string | null = end;

    while (current !== null) {
      path.unshift(current);
      if (current === start) break;
      current = previous.get(current) ?? null;
    }

    return path[0] === start ? path : [];
  }

  // En yakın N node'u bul
  findNearestNodes(startNodeId: string, n: number): DijkstraResult[] {
    const dijkstraResults = this.dijkstra(startNodeId);
    
    return Array.from(dijkstraResults.values())
      .filter(r => r.nodeId !== startNodeId && r.distance !== Infinity)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, n);
  }

  // İki node arası mesafe
  getDistance(from: string, to: string): number {
    const results = this.dijkstra(from);
    return results.get(to)?.distance ?? Infinity;
  }

  // Graf'ı JSON'dan yükle
  loadFromJson(data: { nodes: GraphNode[]; edges: GraphEdge[] }): void {
    this.clear();
    
    for (const node of data.nodes) {
      this.addNode(node);
    }
    
    for (const edge of data.edges) {
      this.addEdge(edge.from, edge.to, edge.weight);
    }
  }

  // Graf'ı JSON'a dönüştür
  toJson(): { nodes: GraphNode[]; edges: GraphEdge[] } {
    const nodes = Array.from(this.nodes.values());
    const edges: GraphEdge[] = [];
    const addedEdges = new Set<string>();

    for (const [from, neighbors] of this.adjacencyList) {
      for (const [to, weight] of neighbors) {
        const edgeKey = [from, to].sort().join('-');
        if (!addedEdges.has(edgeKey)) {
          edges.push({ from, to, weight });
          addedEdges.add(edgeKey);
        }
      }
    }

    return { nodes, edges };
  }

  // Temizle
  clear(): void {
    this.adjacencyList.clear();
    this.nodes.clear();
  }

  // Node var mı?
  hasNode(id: string): boolean {
    return this.nodes.has(id);
  }

  // Node sayısı
  nodeCount(): number {
    return this.nodes.size;
  }
}
