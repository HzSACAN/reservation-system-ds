// Waitlist Page
// Bekleme listesi yönetimi

import { getWaitlist, removeFromWaitlist, retryWaitlist, getRooms, type WaitlistRequest, type Room } from '../api.js';
import { showToast } from '../main.js';

let waitlist: WaitlistRequest[] = [];
let rooms: Room[] = [];

export async function renderWaitlist(container: HTMLElement): Promise<void> {
  container.innerHTML = '<div class="loading"><div class="spinner"></div></div>';

  try {
    [waitlist, rooms] = await Promise.all([
      getWaitlist(),
      getRooms(),
    ]);

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">⏳ Bekleme Listesi</h2>
          <button class="btn btn-primary" id="retry-all-btn">
            🔄 Tümünü Dene
          </button>
        </div>
        
        <div id="waitlist-container">
          ${renderWaitlistContent()}
        </div>
      </div>

      <!-- Info Card -->
      <div class="card" style="margin-top: 24px;">
        <div class="card-header">
          <h3 class="card-title">ℹ️ Bekleme Listesi Hakkında</h3>
        </div>
        <div style="color: var(--text-secondary);">
          <p style="margin-bottom: 12px;">
            Bekleme listesi <strong>FIFO (First In, First Out)</strong> Queue veri yapısı ile çalışır.
          </p>
          <ul style="padding-left: 20px; line-height: 1.8;">
            <li>Bir rezervasyon iptal edildiğinde, bekleme listesindeki talepler sırayla kontrol edilir.</li>
            <li>İlk uygun talep için otomatik olarak rezervasyon oluşturulur.</li>
            <li>"Tümünü Dene" butonu ile tüm talepleri manuel olarak değerlendirebilirsiniz.</li>
          </ul>
        </div>
      </div>
    `;

    // Event listeners
    document.getElementById('retry-all-btn')?.addEventListener('click', handleRetryAll);
    attachItemListeners();

  } catch (error) {
    container.innerHTML = '<div class="alert alert-error">Bekleme listesi yüklenemedi</div>';
  }
}

function renderWaitlistContent(): string {
  if (waitlist.length === 0) {
    return `
      <div class="empty-state">
        <div class="empty-icon">📭</div>
        <div class="empty-text">Bekleme listesi boş</div>
      </div>
    `;
  }

  return `
    <div class="table-container">
      <table class="table">
        <thead>
          <tr>
            <th>Talep Sahibi</th>
            <th>Oda</th>
            <th>Zaman</th>
            <th>Min. Kapasite</th>
            <th>Oluşturulma</th>
            <th>İşlemler</th>
          </tr>
        </thead>
        <tbody>
          ${waitlist.map((req, index) => {
            const room = req.roomId ? rooms.find(r => r.id === req.roomId) : null;
            const startTime = new Date(req.desiredStart).toLocaleString('tr-TR', {
              dateStyle: 'short',
              timeStyle: 'short',
            });
            const endTime = new Date(req.desiredEnd).toLocaleTimeString('tr-TR', {
              hour: '2-digit',
              minute: '2-digit',
            });
            const createdAt = new Date(req.createdAt).toLocaleString('tr-TR', {
              dateStyle: 'short',
              timeStyle: 'short',
            });

            return `
              <tr>
                <td>
                  <div style="display: flex; align-items: center; gap: 10px;">
                    <span class="badge badge-info">#${index + 1}</span>
                    <strong>${req.owner}</strong>
                  </div>
                </td>
                <td>${room?.name || req.roomId || 'Herhangi'}</td>
                <td>
                  <div>${startTime}</div>
                  <div style="color: var(--text-secondary); font-size: 0.85rem;">→ ${endTime}</div>
                </td>
                <td>${req.minCapacity}+ kişi</td>
                <td style="color: var(--text-secondary); font-size: 0.9rem;">${createdAt}</td>
                <td>
                  <div style="display: flex; gap: 8px;">
                    <button class="btn btn-secondary btn-sm retry-btn" data-id="${req.id}">
                      🔄 Dene
                    </button>
                    <button class="btn btn-danger btn-sm remove-btn" data-id="${req.id}">
                      🗑️
                    </button>
                  </div>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function attachItemListeners(): void {
  // Retry buttons
  document.querySelectorAll('.retry-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = (btn as HTMLElement).dataset.id;
      if (!id) return;

      try {
        const result = await retryWaitlist();
        
        if (result.matched > 0) {
          showToast(`🎉 ${result.matched} eşleşme yapıldı!`, 'success');
          await refreshList();
        } else {
          showToast('Uygun oda bulunamadı', 'warning');
        }
      } catch (error) {
        showToast('Deneme başarısız', 'error');
      }
    });
  });

  // Remove buttons
  document.querySelectorAll('.remove-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = (btn as HTMLElement).dataset.id;
      if (!id) return;

      if (confirm('Bu talebi silmek istediğinize emin misiniz?')) {
        try {
          await removeFromWaitlist(id);
          showToast('Talep silindi', 'success');
          await refreshList();
        } catch (error) {
          showToast('Silme başarısız', 'error');
        }
      }
    });
  });
}

async function handleRetryAll(): Promise<void> {
  try {
    const result = await retryWaitlist();
    
    if (result.matched > 0) {
      showToast(`🎉 ${result.matched} eşleşme yapıldı!`, 'success');
      
      // Show matched results
      result.results.forEach((match: any) => {
        if (match.reservation) {
          showToast(`${match.request.owner} → ${match.reservation.roomId}`, 'info');
        }
      });
      
      await refreshList();
    } else {
      showToast('Hiçbir talep için uygun oda bulunamadı', 'warning');
    }
  } catch (error) {
    showToast('Deneme başarısız', 'error');
  }
}

async function refreshList(): Promise<void> {
  waitlist = await getWaitlist();
  const container = document.getElementById('waitlist-container');
  if (container) {
    container.innerHTML = renderWaitlistContent();
    attachItemListeners();
  }
}
