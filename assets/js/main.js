import { initI18n, t, onLanguageChange } from './i18n.js';
import { initNavigation } from './nav.js';
import { initBranches } from './branches.js';
import { initCareers } from './careers.js';
import { initForms } from './forms.js';
import { escapeHtml, sanitizeAssetSlug, sanitizeObjectPosition } from './sanitize.js';

function initDynamicYear() {
  const yearEl = document.getElementById('current-year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
}

function initScrollReveals() {
  const items = Array.from(document.querySelectorAll('.reveal'));
  if (items.length === 0) return;

  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReduced || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.01,
      rootMargin: '0px 0px 80px 0px',
    }
  );

  items.forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight + 80) {
      el.classList.add('is-visible');
    } else {
      observer.observe(el);
    }
  });
}

function initQuoteModal() {
  const modal = document.getElementById('quote-modal');
  const closeBtn = document.getElementById('modal-close-btn');
  const openButtons = document.querySelectorAll('[data-open-quote]');
  if (!modal) return;

  let lastTrigger = null;

  function getFocusableElements() {
    return Array.from(
      modal.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => el.offsetParent !== null);
  }

  function applyPreselection(trigger) {
    if (!trigger) return;
    const planId = trigger.getAttribute('data-quote-plan');
    const serviceId = trigger.getAttribute('data-quote-service');
    const tierNote = trigger.getAttribute('data-quote-tier');
    const planSelect = modal.querySelector('#modal-plan');
    const serviceSelect = modal.querySelector('#modal-service');
    const messageInput = modal.querySelector('#modal-message');

    if (planSelect && planId) {
      planSelect.value = planId;
    }

    if (serviceSelect && serviceId) {
      serviceSelect.value = serviceId;
    }

    if (messageInput && tierNote) {
      const currentVal = messageInput.value.trim();
      if (!currentVal || messageInput.dataset.autoTier === 'true') {
        messageInput.value = tierNote;
        messageInput.dataset.autoTier = 'true';
      }
    }
  }

  const messageEl = modal.querySelector('#modal-message');
  if (messageEl) {
    messageEl.addEventListener('input', () => {
      messageEl.dataset.autoTier = 'false';
    });
  }

  function openModal(trigger) {
    lastTrigger = trigger || document.activeElement;
    applyPreselection(trigger);
    modal.hidden = false;
    document.body.style.overflow = 'hidden';

    const firstInput = modal.querySelector('#modal-name') || closeBtn;
    if (firstInput) {
      window.requestAnimationFrame(() => firstInput.focus());
    }
  }

  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
  }

  openButtons.forEach((btn) => {
    btn.addEventListener('click', () => openModal(btn));
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', closeModal);
  }

  modal.addEventListener('click', (event) => {
    if (event.target === modal) {
      closeModal();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (modal.hidden) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      closeModal();
      return;
    }

    if (event.key === 'Tab') {
      const focusables = getFocusableElements();
      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
}

function initPamphletModal() {
  const modal = document.getElementById('pamphlet-modal');
  const closeBtn = document.getElementById('pamphlet-close-btn');
  const openButtons = document.querySelectorAll('[data-open-pamphlet]');
  if (!modal) return;

  let lastTrigger = null;

  function openModal(trigger) {
    lastTrigger = trigger || document.activeElement;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    if (closeBtn) {
      window.requestAnimationFrame(() => closeBtn.focus());
    }
  }

  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
  }

  openButtons.forEach((btn) => {
    btn.addEventListener('click', () => openModal(btn));
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', closeModal);
  }

  modal.addEventListener('click', (event) => {
    if (event.target === modal) {
      closeModal();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (!modal.hidden && event.key === 'Escape') {
      event.preventDefault();
      closeModal();
    }
  });
}



async function renderPlansFromData() {
  const grid = document.getElementById('plans-grid');
  if (!grid) return;

  let plans = [];
  try {
    const res = await fetch('assets/data/plans.json');
    if (res.ok) {
      plans = await res.json();
    }
  } catch {
    return;
  }

  if (!Array.isArray(plans) || plans.length === 0) return;

  const render = () => {
    grid.innerHTML = plans
      .map(
        (plan) => `
          <article class="card plan-card reveal is-visible">
            <h3>${escapeHtml(t(plan.nameKey))}</h3>
            <div class="plan-price">${escapeHtml(plan.price)}</div>
            <small>${escapeHtml(t('plan_starting_from'))}</small>
            <ul>
              ${plan.featuresKeys.map((key) => `<li>${escapeHtml(t(key))}</li>`).join('')}
            </ul>
          </article>
        `
      )
      .join('');
  };

  render();
  onLanguageChange(render);
}

async function renderServicesFromData() {
  const grid = document.getElementById('services-grid');
  if (!grid) return;

  let services = [];
  try {
    const res = await fetch('assets/data/services.json');
    if (res.ok) {
      services = await res.json();
    }
  } catch {
    return;
  }

  if (!Array.isArray(services) || services.length === 0) return;

  const render = () => {
    grid.innerHTML = services
      .map((svc) => {
        const safeImage = sanitizeAssetSlug(svc.image);
        if (!safeImage) {
          return `
            <article class="card svc-card svc-gradient reveal is-visible">
              <div class="svc-body">
                <div class="svc-num">${escapeHtml(svc.number)}</div>
                <h3>${escapeHtml(t(svc.titleKey))}</h3>
                <p>${escapeHtml(t(svc.descKey))}</p>
              </div>
            </article>
          `;
        }
        const safePos = sanitizeObjectPosition(svc.position);
        return `
          <article class="card svc-card svc-photo reveal is-visible">
            <img class="svc-bg" src="assets/img/${escapeHtml(safeImage)}.jpg" alt="" loading="lazy" decoding="async" style="object-position: ${escapeHtml(safePos)}">
            <div class="svc-overlay" aria-hidden="true"></div>
            <div class="svc-body">
              <div class="svc-num">${escapeHtml(svc.number)}</div>
              <h3>${escapeHtml(t(svc.titleKey))}</h3>
              <p>${escapeHtml(t(svc.descKey))}</p>
            </div>
          </article>
        `;
      })
      .join('');
  };

  render();
  onLanguageChange(render);
}

async function bootstrap() {
  document.documentElement.classList.add('js-enabled');
  initDynamicYear();
  initNavigation();
  initQuoteModal();
  initPamphletModal();
  initScrollReveals();

  await initI18n();
  await Promise.all([
    renderPlansFromData(),
    renderServicesFromData(),
    initBranches(),
    initCareers(),
    initForms(),
  ]);
}

bootstrap();
