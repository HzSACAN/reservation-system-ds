// Create Reservation Page
// Rezervasyon oluşturma formu ve alternatif öneriler

import { getRooms, createReservation, getSuggestions, addToWaitlist, type Room, type AlternativeRoom, type TimeSlot, type ConflictResponse } from '../api.js';
import { showToast } from '../main.js';

let rooms: Room[] = [];
let selectedRoomId: string = '';
let conflictData: { alternativeRooms: AlternativeRoom[]; alternativeTimeSlots: TimeSlot[] } | null = null;

export async function renderCreateReservation(container: HTMLElement): Promise<void> {
  container.innerHTML = '<div class="loading"><div class="spinner"></div></div>';

  try {
    rooms = await getRooms();

    const today = new Date().toISOString().split('T')[0];

    container.innerHTML = `
      <div class="grid grid-2">
        <!-- Form -->
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">➕ Yeni Rezervasyon</h2>
          </div>
          <form id="reservation-form">
            <div class="form-group">
              <label class="form-label">Oda *</label>
              <select class="form-select" id="form-room" required>
                <option value="">Oda seçin...</option>
                ${rooms.map(r => `
                  <option value="${r.id}">${r.name} (${r.capacity} kişi)</option>
                `).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Başlık *</label>
              <input type="text" class="form-input" id="form-title" placeholder="Toplantı başlığı" required />
            </div>
            <div class="form-group">
              <label class="form-label">Organizatör *</label>
              <input type="text" class="form-input" id="form-owner" placeholder="Adınız" required />
            </div>
            <div class="form-group">
              <label class="form-label">Başlangıç *</label>
              <input type="datetime-local" class="form-input" id="form-start" value="${today}T09:00" required />
            </div>
            <div class="form-group">
              <label class="form-label">Bitiş *</label>
              <input type="datetime-local" class="form-input" id="form-end" value="${today}T10:00" required />
            </div>
            <button type="submit" class="btn btn-primary" style="width: 100%;">
              📅 Rezervasyon Oluştur
            </button>
          </form>
          <div id="error-container" style="margin-top: 20px;"></div>
        </div>

        <!-- Room Info & Suggestions -->
        <div>
          <div class="card" id="room-info-card" style="margin-bottom: 24px;">
            <div class="card-header">
              <h3 class="card-title">🏢 Oda Bilgisi</h3>
            </div>
            <div id="room-info">
              <div class="empty-state">
                <div class="empty-icon">🏢</div>
                <div class="empty-text">Bir oda seçin</div>
              </div>
            </div>
          </div>

          <div class="card" id="suggestions-card" style="display: none;">
            <div class="card-header">
              <h3 class="card-title">💡 Alternatif Öneriler</h3>
            </div>
            <div id="suggestions-container"></div>
          </div>
        </div>
      </div>
    `;

    // Room selection
    document.getElementById('form-room')?.addEventListener('change', (e) => {
      selectedRoomId = (e.target as HTMLSelectElement).value;
      updateRoomInfo();
    });

    // Form submission
    document.getElementById('reservation-form')?.addEventListener('submit', handleSubmit);

  } catch (error) {
    container.innerHTML = '<div class="alert alert-error">Veriler yüklenemedi</div>';
  }
}

function updateRoomInfo(): void {
  const container = document.getElementById('room-info');
  if (!container) return;

  const room = rooms.find(r => r.id === selectedRoomId);

  if (!room) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🏢</div>
        <div class="empty-text">Bir oda seçin</div>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="room-card" style="background: transparent; border: none; padding: 0;">
      <div class="room-name" style="font-size: 1.3rem; margin-bottom: 16px;">${room.name}</div>
      <div style="display: grid; gap: 12px;">
        <div style="display: flex; align-items: center; gap: 10px;">
          <span style="font-size: 1.2rem;">👥</span>
          <span>Kapasite: <strong>${room.capacity}</strong> kişi</span>
        </div>
        <div style="display: flex; align-items: center; gap: 10px;">
          <span style="font-size: 1.2rem;">📍</span>
          <span>Konum: <strong>${room.locationNodeId}</strong></span>
        </div>
        <div>
          <div style="margin-bottom: 8px; display: flex; align-items: center; gap: 10px;">
            <span style="font-size: 1.2rem;">✨</span>
            <span>Özellikler:</span>
          </div>
          <div class="room-info" style="margin-left: 30px;">
            ${room.features.length > 0 
              ? room.features.map(f => `<span class="room-tag">${f}</span>`).join('')
              : '<span class="room-tag">Özellik yok</span>'
            }
          </div>
        </div>
      </div>
    </div>
  `;
}

async function handleSubmit(e: Event): Promise<void> {
  e.preventDefault();

  const roomId = (document.getElementById('form-room') as HTMLSelectElement).value;
  const title = (document.getElementById('form-title') as HTMLInputElement).value;
  const owner = (document.getElementById('form-owner') as HTMLInputElement).value;
  const start = (document.getElementById('form-start') as HTMLInputElement).value + ':00+03:00';
  const end = (document.getElementById('form-end') as HTMLInputElement).value + ':00+03:00';

  const errorContainer = document.getElementById('error-container');
  if (errorContainer) errorContainer.innerHTML = '';

  try {
    await createReservation({ roomId, title, owner, start, end });
    showToast('Rezervasyon başarıyla oluşturuldu! 🎉', 'success');
    
    // Reset form
    (document.getElementById('reservation-form') as HTMLFormElement).reset();
    selectedRoomId = '';
    updateRoomInfo();
    hideSuggestions();

  } catch (error: any) {
    if (error.conflicts) {
      // Çakışma var - alternatifler göster
      showConflictError(error);
      showSuggestions(error.suggestions);
    } else {
      showToast(error.error || 'Bir hata oluştu', 'error');
    }
  }
}

function showConflictError(error: ConflictResponse): void {
  const container = document.getElementById('error-container');
  if (!container) return;

  container.innerHTML = `
    <div class="alert alert-error">
      <div>
        <strong>❌ Çakışma Tespit Edildi!</strong>
        <p style="margin-top: 8px; font-size: 0.9rem;">
          Bu zaman aralığında başka bir rezervasyon var:
        </p>
        <ul style="margin-top: 8px; padding-left: 20px; font-size: 0.9rem;">
          ${error.conflicts.map(c => `
            <li><strong>${c.title}</strong> - ${c.owner}</li>
          `).join('')}
        </ul>
      </div>
    </div>
    <div style="display: flex; gap: 10px; margin-top: 16px;">
      <button class="btn btn-secondary" id="add-waitlist-btn" style="flex: 1;">
        ⏳ Bekleme Listesine Ekle
      </button>
    </div>
  `;

  document.getElementById('add-waitlist-btn')?.addEventListener('click', handleAddToWaitlist);
}

function showSuggestions(suggestions: { alternativeRooms: AlternativeRoom[]; alternativeTimeSlots: TimeSlot[] }): void {
  conflictData = suggestions;
  const card = document.getElementById('suggestions-card');
  const container = document.getElementById('suggestions-container');
  
  if (!card || !container) return;

  card.style.display = 'block';

  container.innerHTML = `
    <!-- Alternatif Odalar -->
    <div class="suggestion-section">
      <h4 class="suggestion-title">🏢 Alternatif Odalar (Dijkstra ile en yakın)</h4>
      ${suggestions.alternativeRooms.length > 0 ? `
        <div class="suggestion-list">
          ${suggestions.alternativeRooms.map(alt => `
            <div class="suggestion-item" data-room-id="${alt.room.id}">
              <div class="suggestion-info">
                <div class="suggestion-main">${alt.room.name}</div>
                <div class="suggestion-sub">
                  📍 Mesafe: ${alt.distance}m | 👥 Kapasite: ${alt.room.capacity}
                </div>
                <div class="suggestion-sub">
                  🛤️ Yol: ${alt.path.join(' → ')}
                </div>
              </div>
              <button class="btn btn-sm btn-primary select-room-btn" data-room-id="${alt.room.id}">
                Seç
              </button>
            </div>
          `).join('')}
        </div>
      ` : '<p style="color: var(--text-secondary);">Uygun alternatif oda bulunamadı</p>'}
    </div>

    <!-- Alternatif Zaman -->
    <div class="suggestion-section" style="margin-top: 24px;">
      <h4 class="suggestion-title">⏰ Alternatif Zaman Aralıkları</h4>
      ${suggestions.alternativeTimeSlots.length > 0 ? `
        <div class="suggestion-list">
          ${suggestions.alternativeTimeSlots.map((slot, i) => {
            const startTime = new Date(slot.start).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
            const endTime = new Date(slot.end).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
            return `
              <div class="suggestion-item" data-slot-index="${i}">
                <div class="suggestion-info">
                  <div class="suggestion-main">${startTime} - ${endTime}</div>
                  <div class="suggestion-sub">Aynı odada uygun slot</div>
                </div>
                <button class="btn btn-sm btn-primary select-time-btn" data-start="${slot.start}" data-end="${slot.end}">
                  Seç
                </button>
              </div>
            `;
          }).join('')}
        </div>
      ` : '<p style="color: var(--text-secondary);">Uygun zaman aralığı bulunamadı</p>'}
    </div>
  `;

  // Alternative room selection
  container.querySelectorAll('.select-room-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const roomId = (btn as HTMLElement).dataset.roomId;
      if (roomId) {
        (document.getElementById('form-room') as HTMLSelectElement).value = roomId;
        selectedRoomId = roomId;
        updateRoomInfo();
        showToast('Alternatif oda seçildi', 'info');
      }
    });
  });

  // Alternative time selection
  container.querySelectorAll('.select-time-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const start = (btn as HTMLElement).dataset.start;
      const end = (btn as HTMLElement).dataset.end;
      if (start && end) {
        (document.getElementById('form-start') as HTMLInputElement).value = start.slice(0, 16);
        (document.getElementById('form-end') as HTMLInputElement).value = end.slice(0, 16);
        showToast('Alternatif zaman seçildi', 'info');
      }
    });
  });
}

function hideSuggestions(): void {
  const card = document.getElementById('suggestions-card');
  if (card) card.style.display = 'none';
  conflictData = null;
}

async function handleAddToWaitlist(): Promise<void> {
  const roomId = (document.getElementById('form-room') as HTMLSelectElement).value;
  const owner = (document.getElementById('form-owner') as HTMLInputElement).value;
  const start = (document.getElementById('form-start') as HTMLInputElement).value + ':00+03:00';
  const end = (document.getElementById('form-end') as HTMLInputElement).value + ':00+03:00';
  const room = rooms.find(r => r.id === roomId);

  try {
    await addToWaitlist({
      roomId,
      minCapacity: room?.capacity || 1,
      features: room?.features || [],
      desiredStart: start,
      desiredEnd: end,
      owner,
    });

    showToast('Bekleme listesine eklendi! ⏳', 'success');
    
    // Reset form
    (document.getElementById('reservation-form') as HTMLFormElement).reset();
    selectedRoomId = '';
    updateRoomInfo();
    hideSuggestions();
    
    const errorContainer = document.getElementById('error-container');
    if (errorContainer) errorContainer.innerHTML = '';

  } catch (error) {
    showToast('Bekleme listesine eklenemedi', 'error');
  }
}
