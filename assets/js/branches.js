import { t, onLanguageChange } from './i18n.js';

let branches = [];
let selectedBranchId = null;

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function syncSelection(branchId) {
  selectedBranchId = branchId;

  document.querySelectorAll('.branch-card[data-branch-id]').forEach((card) => {
    card.classList.toggle('is-highlighted', card.getAttribute('data-branch-id') === branchId);
  });

  document.querySelectorAll('.map-pin[data-branch-pin]').forEach((pin) => {
    pin.classList.toggle('is-selected', pin.getAttribute('data-branch-pin') === branchId);
  });
}

function renderBranchCards(list) {
  const container = document.getElementById('branch-list');
  if (!container) return;

  if (list.length === 0) {
    container.innerHTML = `<div class="branch-card"><p>${escapeHtml(t('branches_empty'))}</p></div>`;
    return;
  }

  container.innerHTML = list
    .map((branch) => {
      const highlighted = branch.id === selectedBranchId ? ' is-highlighted' : '';
      return `
        <article class="branch-card${highlighted}" data-branch-id="${escapeHtml(branch.id)}">
          <h3>${escapeHtml(branch.name)}</h3>
          <p>${escapeHtml(branch.address)}</p>
          <p><a class="branch-phone" href="tel:${escapeHtml(branch.tel)}">${escapeHtml(branch.phone)}</a></p>
          <p>${escapeHtml(t(branch.hoursKey))}</p>
          <p class="branch-dir-wrap">
            <a class="branch-dir" href="${escapeHtml(branch.mapsUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t('branches_directions'))}</a>
          </p>
        </article>
      `;
    })
    .join('');

  container.querySelectorAll('.branch-card[data-branch-id]').forEach((card) => {
    card.addEventListener('click', (event) => {
      if (event.target.closest('a')) return;
      syncSelection(card.getAttribute('data-branch-id'));
    });
  });
}

function getFilteredBranches() {
  const districtSelect = document.getElementById('district-filter');
  const searchInput = document.getElementById('branch-search');
  const district = districtSelect ? districtSelect.value : 'all';
  const query = searchInput ? searchInput.value.trim().toLowerCase() : '';

  return branches.filter((branch) => {
    const matchesDistrict = district === 'all' || branch.district === district;
    const haystack = `${branch.name} ${branch.address} ${branch.district}`.toLowerCase();
    const matchesQuery = !query || haystack.includes(query);
    return matchesDistrict && matchesQuery;
  });
}

function updatePinVisibility(visibleBranches) {
  const visibleIds = new Set(visibleBranches.map((b) => b.id));
  document.querySelectorAll('.map-pin[data-branch-pin]').forEach((pin) => {
    const id = pin.getAttribute('data-branch-pin');
    pin.style.opacity = visibleIds.has(id) ? '1' : '0.28';
  });
}

function applyFilters() {
  const filtered = getFilteredBranches();
  renderBranchCards(filtered);
  updatePinVisibility(filtered);
}

export async function initBranches() {
  try {
    const response = await fetch('assets/data/branches.json');
    if (response.ok) {
      branches = await response.json();
    }
  } catch {
    // Fallback to static markup if fetch fails
  }

  const districtSelect = document.getElementById('district-filter');
  const searchInput = document.getElementById('branch-search');
  const nearestBtn = document.getElementById('find-nearest-btn');
  const statusEl = document.getElementById('branch-status');

  if (districtSelect) {
    districtSelect.addEventListener('change', () => {
      if (statusEl) statusEl.hidden = true;
      applyFilters();
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      if (statusEl) statusEl.hidden = true;
      applyFilters();
    });
  }

  document.querySelectorAll('.map-pin[data-branch-pin]').forEach((pin) => {
    const handleSelect = () => {
      const id = pin.getAttribute('data-branch-pin');
      syncSelection(id);
      const card = document.querySelector(`.branch-card[data-branch-id="${id}"]`);
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    };

    pin.addEventListener('click', handleSelect);
    pin.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handleSelect();
      }
    });
  });

  if (nearestBtn) {
    nearestBtn.addEventListener('click', () => {
      const geocoded = branches.filter(
        (b) => typeof b.lat === 'number' && typeof b.lng === 'number'
      );

      if (geocoded.length === 0) {
        if (statusEl) {
          statusEl.textContent = t('branches_nearest_pending');
          statusEl.hidden = false;
        }
        return;
      }

      if (!('geolocation' in navigator)) {
        if (statusEl) {
          statusEl.textContent = t('branches_nearest_pending');
          statusEl.hidden = false;
        }
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          const sorted = [...geocoded].sort(
            (a, b) =>
              haversineKm(latitude, longitude, a.lat, a.lng) -
              haversineKm(latitude, longitude, b.lat, b.lng)
          );
          if (sorted[0]) {
            syncSelection(sorted[0].id);
            renderBranchCards(sorted);
            updatePinVisibility(sorted);
          }
        },
        () => {
          if (statusEl) {
            statusEl.textContent = t('branches_nearest_pending');
            statusEl.hidden = false;
          }
        },
        { timeout: 8000 }
      );
    });
  }

  onLanguageChange(() => {
    if (branches.length > 0) {
      applyFilters();
    }
    if (statusEl && !statusEl.hidden) {
      statusEl.textContent = t('branches_nearest_pending');
    }
  });
}
