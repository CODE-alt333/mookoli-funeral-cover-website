import { t, onLanguageChange } from './i18n.js';
import { escapeHtml, sanitizeUrl, sanitizeTel, escapeSelectorValue } from './sanitize.js';

let branches = [];
let selectedBranchId = null;
let nearestBranchInfo = null;
let leafletMap = null;
const markersById = new Map();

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

function createPinIcon(isSelected) {
  const fill = isSelected ? '#92508A' : '#0A72B8';
  const size = isSelected ? 36 : 30;
  return window.L.divIcon({
    className: `mookoli-map-pin${isSelected ? ' is-selected' : ''}`,
    html: `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 2C10.48 2 6 6.48 6 12c0 7.5 10 18 10 18s10-10.5 10-18c0-5.52-4.48-10-10-10z" fill="${fill}" stroke="#FFFFFF" stroke-width="2"/>
      <circle cx="16" cy="12" r="4.2" fill="#FFFFFF"/>
    </svg>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size + 4],
  });
}

function buildPopupHtml(branch) {
  const safeTel = sanitizeTel(branch.tel);
  const safeMapsUrl = sanitizeUrl(branch.mapsUrl);
  const phoneMarkup = safeTel
    ? `<a href="tel:${escapeHtml(safeTel)}">${escapeHtml(branch.phone)}</a>`
    : escapeHtml(branch.phone);
  const dirMarkup = safeMapsUrl
    ? `<p class="map-popup-dir"><a href="${escapeHtml(safeMapsUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t('branches_directions'))}</a></p>`
    : '';

  return `
    <div class="map-popup">
      <strong class="map-popup-title">${escapeHtml(branch.name)}</strong>
      <p class="map-popup-line">${escapeHtml(branch.address)}</p>
      <p class="map-popup-line">${phoneMarkup}</p>
      <p class="map-popup-line">${escapeHtml(t(branch.hoursKey))}</p>
      ${dirMarkup}
    </div>
  `;
}

function refreshMarkerIcons() {
  markersById.forEach((marker, id) => {
    marker.setIcon(createPinIcon(id === selectedBranchId));
    marker.setZIndexOffset(id === selectedBranchId ? 500 : 0);
  });
}

function refreshPopupContents() {
  branches.forEach((branch) => {
    const marker = markersById.get(branch.id);
    if (marker) {
      marker.setPopupContent(buildPopupHtml(branch));
    }
  });
}

function fitMapToBranches(list) {
  if (!leafletMap || !window.L) return;
  const coords = list
    .filter((b) => typeof b.lat === 'number' && typeof b.lng === 'number')
    .map((b) => [b.lat, b.lng]);

  if (coords.length === 0) return;
  if (coords.length === 1) {
    leafletMap.flyTo(coords[0], 15, { duration: 0.6 });
  } else {
    const bounds = window.L.latLngBounds(coords);
    leafletMap.fitBounds(bounds, { padding: [48, 48], maxZoom: 13 });
  }
}

function focusBranchOnMap(branchId) {
  if (!leafletMap) return;
  const branch = branches.find((b) => b.id === branchId);
  const marker = markersById.get(branchId);
  if (!branch || typeof branch.lat !== 'number' || typeof branch.lng !== 'number') return;

  leafletMap.flyTo([branch.lat, branch.lng], 16, { duration: 0.65 });
  if (marker) {
    marker.openPopup();
  }
}

function syncSelection(branchId, { panMap = false } = {}) {
  selectedBranchId = branchId;

  document.querySelectorAll('.branch-card[data-branch-id]').forEach((card) => {
    card.classList.toggle('is-highlighted', card.getAttribute('data-branch-id') === branchId);
  });

  document.querySelectorAll('.map-pin[data-branch-pin]').forEach((pin) => {
    pin.classList.toggle('is-selected', pin.getAttribute('data-branch-pin') === branchId);
  });

  refreshMarkerIcons();

  if (panMap && branchId) {
    focusBranchOnMap(branchId);
  }
}

function initLeafletMap() {
  const panel = document.getElementById('branch-map-panel');
  const canvas = document.getElementById('branch-map-canvas');
  if (!panel || !canvas || !window.L) return;

  const geocoded = branches.filter((b) => typeof b.lat === 'number' && typeof b.lng === 'number');
  if (geocoded.length === 0) return;

  leafletMap = window.L.map(canvas, {
    scrollWheelZoom: false,
    zoomControl: true,
  });

  window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  }).addTo(leafletMap);

  geocoded.forEach((branch) => {
    const marker = window.L.marker([branch.lat, branch.lng], {
      icon: createPinIcon(branch.id === selectedBranchId),
      title: branch.name,
    }).addTo(leafletMap);

    marker.bindPopup(buildPopupHtml(branch));
    marker.on('click', () => {
      syncSelection(branch.id, { panMap: false });
      const card = document.querySelector(
        `.branch-card[data-branch-id="${escapeSelectorValue(branch.id)}"]`
      );
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });

    markersById.set(branch.id, marker);
  });

  fitMapToBranches(geocoded);

  const resetBtn = document.getElementById('map-reset-btn');
  if (resetBtn) {
    resetBtn.hidden = false;
    resetBtn.addEventListener('click', () => {
      syncSelection(null, { panMap: false });
      leafletMap.closePopup();
      fitMapToBranches(getFilteredBranches());
    });
  }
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
      const safeTel = sanitizeTel(branch.tel);
      const safeMapsUrl = sanitizeUrl(branch.mapsUrl);
      const phoneMarkup = safeTel
        ? `<a class="branch-phone" href="tel:${escapeHtml(safeTel)}">${escapeHtml(branch.phone)}</a>`
        : escapeHtml(branch.phone);
      const dirMarkup = safeMapsUrl
        ? `<p class="branch-dir-wrap">
            <a class="branch-dir" href="${escapeHtml(safeMapsUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t('branches_directions'))}</a>
          </p>`
        : '';
      return `
        <article class="branch-card${highlighted}" data-branch-id="${escapeHtml(branch.id)}">
          <h3>${escapeHtml(branch.name)}</h3>
          <p>${escapeHtml(branch.address)}</p>
          <p>${phoneMarkup}</p>
          <p>${escapeHtml(t(branch.hoursKey))}</p>
          ${dirMarkup}
        </article>
      `;
    })
    .join('');

  container.querySelectorAll('.branch-card[data-branch-id]').forEach((card) => {
    card.addEventListener('click', (event) => {
      if (event.target.closest('a')) return;
      syncSelection(card.getAttribute('data-branch-id'), { panMap: true });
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

  if (leafletMap) {
    branches.forEach((branch) => {
      const marker = markersById.get(branch.id);
      if (!marker) return;
      if (visibleIds.has(branch.id)) {
        if (!leafletMap.hasLayer(marker)) {
          marker.addTo(leafletMap);
        }
      } else if (leafletMap.hasLayer(marker)) {
        leafletMap.removeLayer(marker);
      }
    });
    fitMapToBranches(visibleBranches);
  }
}

function applyFilters() {
  const filtered = getFilteredBranches();
  renderBranchCards(filtered);
  updatePinVisibility(filtered);
}

function renderNearestStatus(statusEl) {
  if (!statusEl || !nearestBranchInfo) return;
  if (nearestBranchInfo.type === 'found') {
    const template = t('branches_nearest_found');
    statusEl.textContent = template
      .replace('{name}', nearestBranchInfo.name)
      .replace('{km}', nearestBranchInfo.km.toFixed(1));
    statusEl.hidden = false;
  } else if (nearestBranchInfo.type === 'denied') {
    statusEl.textContent = t('branches_nearest_denied');
    statusEl.hidden = false;
  } else {
    statusEl.textContent = t('branches_nearest_pending');
    statusEl.hidden = false;
  }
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

  initLeafletMap();
  if (branches.length > 0) {
    renderBranchCards(branches);
  }

  const districtSelect = document.getElementById('district-filter');
  const searchInput = document.getElementById('branch-search');
  const nearestBtn = document.getElementById('find-nearest-btn');
  const statusEl = document.getElementById('branch-status');

  if (districtSelect) {
    districtSelect.addEventListener('change', () => {
      nearestBranchInfo = null;
      if (statusEl) statusEl.hidden = true;
      applyFilters();
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      nearestBranchInfo = null;
      if (statusEl) statusEl.hidden = true;
      applyFilters();
    });
  }

  if (nearestBtn) {
    nearestBtn.addEventListener('click', () => {
      const geocoded = branches.filter(
        (b) => typeof b.lat === 'number' && typeof b.lng === 'number'
      );

      if (geocoded.length === 0) {
        nearestBranchInfo = { type: 'pending' };
        renderNearestStatus(statusEl);
        return;
      }

      if (!('geolocation' in navigator)) {
        nearestBranchInfo = { type: 'denied' };
        renderNearestStatus(statusEl);
        return;
      }

      nearestBtn.disabled = true;
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          nearestBtn.disabled = false;
          const { latitude, longitude } = pos.coords;
          const sorted = [...geocoded].sort(
            (a, b) =>
              haversineKm(latitude, longitude, a.lat, a.lng) -
              haversineKm(latitude, longitude, b.lat, b.lng)
          );
          if (sorted[0]) {
            const distKm = haversineKm(latitude, longitude, sorted[0].lat, sorted[0].lng);
            nearestBranchInfo = { type: 'found', name: sorted[0].name, km: distKm };
            renderNearestStatus(statusEl);
            syncSelection(sorted[0].id, { panMap: true });
            renderBranchCards(sorted);
            updatePinVisibility(sorted);
            focusBranchOnMap(sorted[0].id);
          }
        },
        () => {
          nearestBtn.disabled = false;
          nearestBranchInfo = { type: 'denied' };
          renderNearestStatus(statusEl);
        },
        { timeout: 8000 }
      );
    });
  }

  onLanguageChange(() => {
    if (branches.length > 0) {
      applyFilters();
      refreshPopupContents();
    }
    if (statusEl && !statusEl.hidden) {
      renderNearestStatus(statusEl);
    }
  });
}
