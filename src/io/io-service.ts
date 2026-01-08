// IO Service
// JSON/CSV import/export ve validasyon

import * as fs from 'fs';
import * as path from 'path';
import type { Room, Reservation, WaitlistRequest } from '../models/models.js';
import type { GraphNode, GraphEdge } from '../core/graph.js';

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface ValidationError {
  field: string;
  message: string;
  value?: any;
}

export interface ImportResult<T> {
  success: boolean;
  data?: T[];
  errors?: ValidationError[];
}

export class IOService {
  private dataDir: string;
  private exportDir: string;

  constructor(baseDir: string = process.cwd()) {
    this.dataDir = path.join(baseDir, 'data');
    this.exportDir = path.join(baseDir, 'export');
    this.ensureDirectories();
  }

  private ensureDirectories(): void {
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
    if (!fs.existsSync(this.exportDir)) {
      fs.mkdirSync(this.exportDir, { recursive: true });
    }
  }

  // === ROOMS ===

  loadRooms(): ImportResult<Room> {
    const filePath = path.join(this.dataDir, 'rooms.json');
    try {
      if (!fs.existsSync(filePath)) {
        return { success: true, data: [] };
      }
      const content = fs.readFileSync(filePath, 'utf-8');
      const data = JSON.parse(content) as Room[];
      
      const errors = this.validateRooms(data);
      if (errors.length > 0) {
        return { success: false, errors };
      }
      
      return { success: true, data };
    } catch (error) {
      return { 
        success: false, 
        errors: [{ field: 'file', message: `Dosya okuma hatası: ${error}` }] 
      };
    }
  }

  saveRooms(rooms: Room[]): void {
    const filePath = path.join(this.dataDir, 'rooms.json');
    fs.writeFileSync(filePath, JSON.stringify(rooms, null, 2), 'utf-8');
  }

  private validateRooms(rooms: Room[]): ValidationError[] {
    const errors: ValidationError[] = [];
    const ids = new Set<string>();

    rooms.forEach((room, index) => {
      if (!room.id) {
        errors.push({ field: `rooms[${index}].id`, message: 'ID gerekli' });
      } else if (ids.has(room.id)) {
        errors.push({ field: `rooms[${index}].id`, message: 'Tekrarlayan ID', value: room.id });
      } else {
        ids.add(room.id);
      }

      if (!room.name) {
        errors.push({ field: `rooms[${index}].name`, message: 'İsim gerekli' });
      }

      if (typeof room.capacity !== 'number' || room.capacity < 1) {
        errors.push({ field: `rooms[${index}].capacity`, message: 'Kapasite pozitif sayı olmalı', value: room.capacity });
      }

      if (!Array.isArray(room.features)) {
        errors.push({ field: `rooms[${index}].features`, message: 'Features dizi olmalı' });
      }
    });

    return errors;
  }

  // === RESERVATIONS ===

  loadReservations(): ImportResult<Reservation> {
    const filePath = path.join(this.dataDir, 'reservations.json');
    try {
      if (!fs.existsSync(filePath)) {
        return { success: true, data: [] };
      }
      const content = fs.readFileSync(filePath, 'utf-8');
      const data = JSON.parse(content) as Reservation[];
      
      const errors = this.validateReservations(data);
      if (errors.length > 0) {
        return { success: false, errors };
      }
      
      return { success: true, data };
    } catch (error) {
      return { 
        success: false, 
        errors: [{ field: 'file', message: `Dosya okuma hatası: ${error}` }] 
      };
    }
  }

  saveReservations(reservations: Reservation[]): void {
    const filePath = path.join(this.dataDir, 'reservations.json');
    fs.writeFileSync(filePath, JSON.stringify(reservations, null, 2), 'utf-8');
  }

  private validateReservations(reservations: Reservation[]): ValidationError[] {
    const errors: ValidationError[] = [];
    const ids = new Set<string>();

    reservations.forEach((res, index) => {
      if (!res.id) {
        errors.push({ field: `reservations[${index}].id`, message: 'ID gerekli' });
      } else if (ids.has(res.id)) {
        errors.push({ field: `reservations[${index}].id`, message: 'Tekrarlayan ID', value: res.id });
      } else {
        ids.add(res.id);
      }

      if (!res.roomId) {
        errors.push({ field: `reservations[${index}].roomId`, message: 'Room ID gerekli' });
      }

      if (!res.start || !this.isValidISODate(res.start)) {
        errors.push({ field: `reservations[${index}].start`, message: 'Geçerli ISO tarih formatı gerekli', value: res.start });
      }

      if (!res.end || !this.isValidISODate(res.end)) {
        errors.push({ field: `reservations[${index}].end`, message: 'Geçerli ISO tarih formatı gerekli', value: res.end });
      }

      if (res.start && res.end && new Date(res.start) >= new Date(res.end)) {
        errors.push({ field: `reservations[${index}]`, message: 'Bitiş zamanı başlangıçtan sonra olmalı' });
      }
    });

    return errors;
  }

  private isValidISODate(dateStr: string): boolean {
    const date = new Date(dateStr);
    return !isNaN(date.getTime());
  }

  // === GRAPH ===

  loadGraph(): ImportResult<GraphData> {
    const filePath = path.join(this.dataDir, 'graph.json');
    try {
      if (!fs.existsSync(filePath)) {
        return { success: true, data: [] };
      }
      const content = fs.readFileSync(filePath, 'utf-8');
      const data = JSON.parse(content) as GraphData;
      
      return { success: true, data: [data] };
    } catch (error) {
      return { 
        success: false, 
        errors: [{ field: 'file', message: `Dosya okuma hatası: ${error}` }] 
      };
    }
  }

  saveGraph(graphData: GraphData): void {
    const filePath = path.join(this.dataDir, 'graph.json');
    fs.writeFileSync(filePath, JSON.stringify(graphData, null, 2), 'utf-8');
  }

  // === WAITLIST ===

  loadWaitlist(): ImportResult<WaitlistRequest> {
    const filePath = path.join(this.dataDir, 'waitlist.json');
    try {
      if (!fs.existsSync(filePath)) {
        return { success: true, data: [] };
      }
      const content = fs.readFileSync(filePath, 'utf-8');
      const data = JSON.parse(content) as WaitlistRequest[];
      
      return { success: true, data };
    } catch (error) {
      return { 
        success: false, 
        errors: [{ field: 'file', message: `Dosya okuma hatası: ${error}` }] 
      };
    }
  }

  saveWaitlist(requests: WaitlistRequest[]): void {
    const filePath = path.join(this.dataDir, 'waitlist.json');
    fs.writeFileSync(filePath, JSON.stringify(requests, null, 2), 'utf-8');
  }

  // === EXPORT ===

  exportToJSON(data: any, filename: string): string {
    const filePath = path.join(this.exportDir, `${filename}.json`);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
    return filePath;
  }

  exportReservationsToCSV(reservations: Reservation[]): string {
    const filePath = path.join(this.exportDir, 'reservations.csv');
    
    const headers = ['id', 'roomId', 'title', 'owner', 'start', 'end', 'createdAt', 'updatedAt'];
    const rows = reservations.map(res => 
      headers.map(h => `"${(res as any)[h] ?? ''}"`.replace(/"/g, '""')).join(',')
    );
    
    const csv = [headers.join(','), ...rows].join('\n');
    fs.writeFileSync(filePath, csv, 'utf-8');
    
    return filePath;
  }

  exportRoomsToCSV(rooms: Room[]): string {
    const filePath = path.join(this.exportDir, 'rooms.csv');
    
    const headers = ['id', 'name', 'capacity', 'features', 'locationNodeId'];
    const rows = rooms.map(room => [
      `"${room.id}"`,
      `"${room.name}"`,
      room.capacity.toString(),
      `"${room.features.join(';')}"`,
      `"${room.locationNodeId}"`,
    ].join(','));
    
    const csv = [headers.join(','), ...rows].join('\n');
    fs.writeFileSync(filePath, csv, 'utf-8');
    
    return filePath;
  }

  // Tüm verileri dışa aktar
  exportAll(rooms: Room[], reservations: Reservation[], waitlist: WaitlistRequest[], graphData: GraphData): { roomsPath: string; reservationsPath: string; waitlistPath: string; graphPath: string; csvRoomsPath: string; csvReservationsPath: string } {
    return {
      roomsPath: this.exportToJSON(rooms, 'rooms'),
      reservationsPath: this.exportToJSON(reservations, 'reservations'),
      waitlistPath: this.exportToJSON(waitlist, 'waitlist'),
      graphPath: this.exportToJSON(graphData, 'graph'),
      csvRoomsPath: this.exportRoomsToCSV(rooms),
      csvReservationsPath: this.exportReservationsToCSV(reservations),
    };
  }
}
