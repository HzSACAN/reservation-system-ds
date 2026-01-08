// Main Entry Point
// Application initialization and routing

import './style.css';
import { renderDashboard } from './pages/dashboard.js';
import { renderCreateReservation } from './pages/create-reservation.js';
import { renderWaitlist } from './pages/waitlist.js';

type Page = 'dashboard' | 'create' | 'waitlist';

let currentPage: Page = 'dashboard';

// Toast notifications
export function showToast(message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info'): void {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span>${getToastIcon(type)}</span>
    <span>${message}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'slideIn 0.3s ease reverse';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

function getToastIcon(type: string): string {
  const icons: Record<string, string> = {
    success: '✓',
    error: '✕',
    warning: '⚠',
    info: 'ℹ',
  };
  return icons[type] || 'ℹ';
}

// Navigation
function navigate(page: Page): void {
  currentPage = page;
  renderPage();
  updateNavigation();
}

function updateNavigation(): void {
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-page') === currentPage);
  });
}

// Render current page
function renderPage(): void {
  const main = document.getElementById('main-content');
  if (!main) return;

  switch (currentPage) {
    case 'dashboard':
      renderDashboard(main);
      break;
    case 'create':
      renderCreateReservation(main);
      break;
    case 'waitlist':
      renderWaitlist(main);
      break;
  }
}

// Initialize app
function init(): void {
  const app = document.getElementById('app');
  if (!app) return;

  app.innerHTML = `
    <header class="header">
      <div class="container header-content">
        <div class="logo">
          <span class="logo-icon">🏢</span>
          <span>Rezervasyon Sistemi</span>
        </div>
        <nav class="nav">
          <button class="nav-btn active" data-page="dashboard">
            📊 Dashboard
          </button>
          <button class="nav-btn" data-page="create">
            ➕ Rezervasyon
          </button>
          <button class="nav-btn" data-page="waitlist">
            ⏳ Bekleme Listesi
          </button>
        </nav>
      </div>
    </header>
    <main class="main">
      <div class="container" id="main-content">
        <div class="loading"><div class="spinner"></div></div>
      </div>
    </main>
    <div class="toast-container" id="toast-container"></div>
  `;

  // Navigation event listeners
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const page = btn.getAttribute('data-page') as Page;
      if (page) navigate(page);
    });
  });

  // Initial render
  renderPage();
}

// Start app when DOM is ready
document.addEventListener('DOMContentLoaded', init);
