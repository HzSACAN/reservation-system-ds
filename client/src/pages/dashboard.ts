// Dashboard Page
// Takvim görünümü ve günlük özet

import { getRooms, getReservations, getDailySummary, getStats, deleteReservation, undo, redo, getUndoRedoStatus, type Room, type Reservation } from '../api.js';
import { showToast } from '../main.js';

let selectedDate: string = new Date().toISOString().split('T')[0];
let selectedRoomId: string = '';
let rooms: Room[] = [];

export async function renderDashboard(container: HTMLElement): Promise<void> {
  container.innerHTML = `
    <div class="loading"><div class="spinner"></div></div>
  `;

  try {
    rooms = await getRooms();
    const stats = await getStats();
    const undoRedoStatus = await getUndoRedoStatus();

    container.innerHTML = `
      <!-- Stats -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-value">${stats.roomCount}</div>
          <div class="stat-label">Toplam Oda</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${stats.reservationCount}</div>
          <div class="stat-label">Aktif Rezervasyon</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${stats.waitlistCount}</div>
          <div class="stat-label">Bekleyen Talep</div>
        </div>
        <div class="stat-card" style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px;">
          <div style="display: flex; gap: 8px;">
            <button class="btn btn-secondary btn-sm" id="undo-btn" ${!undoRedoStatus.canUndo ? 'disabled' : ''}>
              ↩️ Geri Al
            </button>
            <button class="btn btn-secondary btn-sm" id="redo-btn" ${!undoRedoStatus.canRedo ? 'disabled' : ''}>
              ↪️ Yinele
            </button>
          </div>
          <div class="stat-label">Undo: ${undoRedoStatus.undoCount} | Redo: ${undoRedoStatus.redoCount}</div>
        </div>
      </div>

      <!-- Filters -->
      <div class="card" style="margin-bottom: 24px;">
        <div class="card-header">
          <h2 class="card-title">📅 Günlük Görünüm</h2>
        </div>
        <div style="display: flex; gap: 16px; flex-wrap: wrap;">
          <div class="form-group" style="margin-bottom: 0; flex: 1; min-width: 200px;">
            <label class="form-label">Tarih</label>
            <input type="date" class="form-input" id="date-picker" value="${selectedDate}" />
          </div>
          <div class="form-group" style="margin-bottom: 0; flex: 1; min-width: 200px;">
            <label class="form-label">Oda</label>
            <select class="form-select" id="room-picker">
              <option value="">Tüm Odalar</option>
              ${rooms.map(r => `<option value="${r.id}" ${r.id === selectedRoomId ? 'selected' : ''}>${r.name}</option>`).join('')}
            </select>
          </div>
          <div class="form-group" style="margin-bottom: 0; display: flex; align-items: flex-end;">
            <button class="btn btn-primary" id="check-btn">
              🔍 Uygunluk Kontrol
            </button>
          </div>
        </div>
      </div>

      <!-- Schedule -->
      <div class="grid grid-2">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">📋 Rezervasyonlar</h3>
          </div>
          <div id="schedule-container">
            <div class="loading"><div class="spinner"></div></div>
          </div>
        </div>
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">🏢 Oda Durumu</h3>
          </div>
          <div id="summary-container">
            <div class="loading"><div class="spinner"></div></div>
          </div>
        </div>
      </div>
    `;

    // Event listeners
    document.getElementById('date-picker')?.addEventListener('change', (e) => {
      selectedDate = (e.target as HTMLInputElement).value;
      loadSchedule();
    });

    document.getElementById('room-picker')?.addEventListener('change', (e) => {
      selectedRoomId = (e.target as HTMLSelectElement).value;
      loadSchedule();
    });

    document.getElementById('check-btn')?.addEventListener('click', () => {
      showAvailabilityModal();
    });

    document.getElementById('undo-btn')?.addEventListener('click', handleUndo);
    document.getElementById('redo-btn')?.addEventListener('click', handleRedo);

    // Load initial data
    loadSchedule();
    loadSummary();

  } catch (error) {
    container.innerHTML = `
      <div class="alert alert-error">
        <span>❌</span>
        <span>Veriler yüklenirken hata oluştu. Sunucunun çalıştığından emin olun.</span>
      </div>
    `;
  }
}

async function loadSchedule(): Promise<void> {
  const container = document.getElementById('schedule-container');
  if (!container) return;

  container.innerHTML = '<div class="loading"><div class="spinner"></div></div>';

  try {
    const reservations = await getReservations(selectedDate, selectedRoomId || undefined);
    
    if (reservations.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📭</div>
          <div class="empty-text">Bu tarih için rezervasyon yok</div>
        </div>
      `;
      return;
    }

    // Sort by start time
    reservations.sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

    container.innerHTML = `
      <div class="schedule">
        ${reservations.map(r => {
          const startTime = new Date(r.start).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
          const endTime = new Date(r.end).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
          const room = rooms.find(room => room.id === r.roomId);
          
          return `
            <div class="schedule-item" data-id="${r.id}">
              <div class="schedule-time">${startTime} - ${endTime}</div>
              <div class="schedule-info">
                <div class="schedule-title">${r.title}</div>
                <div class="schedule-meta">
                  ${room?.name || r.roomId} • ${r.owner}
                </div>
              </div>
              <button class="btn btn-danger btn-sm delete-btn" data-id="${r.id}">
                🗑️
              </button>
            </div>
          `;
        }).join('')}
      </div>
    `;

    // Delete buttons
    container.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const id = (btn as HTMLElement).dataset.id;
        if (id && confirm('Rezervasyonu iptal etmek istediğinize emin misiniz?')) {
          try {
            const result = await deleteReservation(id);
            showToast('Rezervasyon iptal edildi', 'success');
            
            if (result.waitlistMatches?.length > 0) {
              showToast(`🎉 Bekleme listesinden ${result.waitlistMatches.length} eşleşme yapıldı!`, 'info');
            }
            
            loadSchedule();
            loadSummary();
          } catch (error) {
            showToast('Silme işlemi başarısız', 'error');
          }
        }
      });
    });

  } catch (error) {
    container.innerHTML = '<div class="alert alert-error">Yüklenemedi</div>';
  }
}

async function loadSummary(): Promise<void> {
  const container = document.getElementById('summary-container');
  if (!container) return;

  try {
    const summary = await getDailySummary(selectedDate);

    container.innerHTML = `
      <div class="room-grid" style="grid-template-columns: 1fr;">
        ${summary.map(s => `
          <div class="room-card">
            <div class="room-name">${s.room.name}</div>
            <div style="display: flex; gap: 16px; margin-bottom: 12px;">
              <div>
                <span class="badge badge-info">${s.reservationCount} rezervasyon</span>
              </div>
            </div>
            <div style="display: flex; gap: 16px; font-size: 0.9rem;">
              <div>
                <span style="color: var(--error);">●</span> Dolu: ${s.busyHours}s
              </div>
              <div>
                <span style="color: var(--success);">●</span> Boş: ${s.freeHours}s
              </div>
            </div>
            <div style="margin-top: 12px; background: var(--bg-tertiary); border-radius: 4px; height: 8px; overflow: hidden;">
              <div style="width: ${(s.busyHours / 14) * 100}%; height: 100%; background: var(--accent-gradient);"></div>
            </div>
          </div>
        `).join('')}
      </div>
    `;

  } catch (error) {
    container.innerHTML = '<div class="alert alert-error">Özet yüklenemedi</div>';
  }
}

async function handleUndo(): Promise<void> {
  try {
    await undo();
    showToast('İşlem geri alındı', 'success');
    loadSchedule();
    loadSummary();
    // Refresh undo/redo buttons
    const status = await getUndoRedoStatus();
    updateUndoRedoButtons(status);
  } catch (error: any) {
    showToast(error.error || 'Geri alınamadı', 'error');
  }
}

async function handleRedo(): Promise<void> {
  try {
    await redo();
    showToast('İşlem yeniden yapıldı', 'success');
    loadSchedule();
    loadSummary();
    const status = await getUndoRedoStatus();
    updateUndoRedoButtons(status);
  } catch (error: any) {
    showToast(error.error || 'Yinelenemedi', 'error');
  }
}

function updateUndoRedoButtons(status: { canUndo: boolean; canRedo: boolean }): void {
  const undoBtn = document.getElementById('undo-btn') as HTMLButtonElement;
  const redoBtn = document.getElementById('redo-btn') as HTMLButtonElement;
  if (undoBtn) undoBtn.disabled = !status.canUndo;
  if (redoBtn) redoBtn.disabled = !status.canRedo;
}

function showAvailabilityModal(): void {
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <h2 class="modal-title">🔍 Uygunluk Kontrolü</h2>
        <button class="modal-close">&times;</button>
      </div>
      <div class="form-group">
        <label class="form-label">Başlangıç</label>
        <input type="datetime-local" class="form-input" id="avail-start" value="${selectedDate}T09:00" />
      </div>
      <div class="form-group">
        <label class="form-label">Bitiş</label>
        <input type="datetime-local" class="form-input" id="avail-end" value="${selectedDate}T10:00" />
      </div>
      <button class="btn btn-primary" id="check-avail-btn" style="width: 100%;">
        Kontrol Et
      </button>
      <div id="avail-results" style="margin-top: 20px;"></div>
    </div>
  `;

  document.body.appendChild(modal);

  modal.querySelector('.modal-close')?.addEventListener('click', () => modal.remove());
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.remove();
  });

  document.getElementById('check-avail-btn')?.addEventListener('click', async () => {
    const start = (document.getElementById('avail-start') as HTMLInputElement).value;
    const end = (document.getElementById('avail-end') as HTMLInputElement).value;
    const resultsContainer = document.getElementById('avail-results');

    if (!resultsContainer) return;

    resultsContainer.innerHTML = '<div class="loading"><div class="spinner"></div></div>';

    try {
      const { getAvailableRooms } = await import('../api.js');
      const availableRooms = await getAvailableRooms(start + ':00+03:00', end + ':00+03:00');

      if (availableRooms.length === 0) {
        resultsContainer.innerHTML = `
          <div class="alert alert-warning">
            <span>⚠</span>
            <span>Bu zaman aralığında uygun oda yok</span>
          </div>
        `;
      } else {
        resultsContainer.innerHTML = `
          <div class="alert alert-success">
            <span>✓</span>
            <span>${availableRooms.length} uygun oda bulundu</span>
          </div>
          <div style="display: flex; flex-direction: column; gap: 8px;">
            ${availableRooms.map(room => `
              <div class="suggestion-item">
                <div class="suggestion-info">
                  <div class="suggestion-main">${room.name}</div>
                  <div class="suggestion-sub">Kapasite: ${room.capacity} • ${room.features.join(', ') || 'Özellik yok'}</div>
                </div>
              </div>
            `).join('')}
          </div>
        `;
      }
    } catch (error) {
      resultsContainer.innerHTML = '<div class="alert alert-error">Kontrol başarısız</div>';
    }
  });
}
