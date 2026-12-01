import { CONFIG } from './config.js';
import { t, onLanguageChange } from './i18n.js';

let plansData = [];
let servicesData = [];

function populateSelectOptions() {
  document.querySelectorAll('[data-plan-select]').forEach((select) => {
    const previousValue = select.value;
    const placeholderText = t('form_plan_placeholder');
    select.innerHTML = `<option value="">${placeholderText}</option>`;

    plansData.forEach((plan) => {
      const option = document.createElement('option');
      option.value = plan.id;
      option.textContent = `${t(plan.nameKey)} (${plan.price})`;
      select.appendChild(option);
    });

    if (previousValue) {
      select.value = previousValue;
    }
  });

  document.querySelectorAll('[data-service-select]').forEach((select) => {
    const previousValue = select.value;
    const placeholderText = t('form_service_placeholder');
    select.innerHTML = `<option value="">${placeholderText}</option>`;

    servicesData.forEach((svc) => {
      const option = document.createElement('option');
      option.value = svc.id;
      option.textContent = t(svc.titleKey);
      select.appendChild(option);
    });

    if (previousValue) {
      select.value = previousValue;
    }
  });
}

function buildWhatsAppUrl(form) {
  const formData = new FormData(form);
  const name = (formData.get('name') || '').toString().trim();
  const phone = (formData.get('phone') || '').toString().trim();
  const planSelect = form.querySelector('[name="plan"]');
  const serviceSelect = form.querySelector('[name="service"]');
  const message = (formData.get('message') || '').toString().trim();

  const planLabel =
    planSelect && planSelect.value
      ? planSelect.options[planSelect.selectedIndex]?.textContent
      : '';
  const serviceLabel =
    serviceSelect && serviceSelect.value
      ? serviceSelect.options[serviceSelect.selectedIndex]?.textContent
      : '';

  const lines = [
    t('whatsapp_prefill'),
    name ? `${t('form_name_label')}: ${name}` : '',
    phone ? `${t('form_phone_label')}: ${phone}` : '',
    planLabel ? `${t('form_plan_label')}: ${planLabel}` : '',
    serviceLabel ? `${t('form_service_label')}: ${serviceLabel}` : '',
    message ? `${t('form_message_label')}: ${message}` : '',
  ].filter(Boolean);

  return `${CONFIG.whatsappBaseUrl}?text=${encodeURIComponent(lines.join('\n'))}`;
}

function setFeedback(form, type, message, { showWhatsAppFallback = false } = {}) {
  const feedback = form.querySelector('.form-feedback');
  const waBtn = form.querySelector('[data-form-wa-fallback]');

  if (feedback) {
    feedback.className = `form-feedback is-${type}`;
    feedback.textContent = message;
    feedback.hidden = false;
  }

  if (waBtn) {
    if (showWhatsAppFallback) {
      waBtn.setAttribute('href', buildWhatsAppUrl(form));
      waBtn.hidden = false;
    } else {
      waBtn.hidden = true;
    }
  }
}

function clearFeedback(form) {
  const feedback = form.querySelector('.form-feedback');
  const waBtn = form.querySelector('[data-form-wa-fallback]');
  if (feedback) {
    feedback.hidden = true;
    feedback.textContent = '';
  }
  if (waBtn) {
    waBtn.hidden = true;
  }
}

function validateForm(form) {
  const nameInput = form.querySelector('[name="name"]');
  const phoneInput = form.querySelector('[name="phone"]');
  const name = nameInput ? nameInput.value.trim() : '';
  const phone = phoneInput ? phoneInput.value.trim() : '';

  if (!name) {
    setFeedback(form, 'error', t('form_err_name'));
    nameInput?.focus();
    return false;
  }

  const digitsCount = phone.replace(/[^\d]/g, '').length;
  if (!phone.startsWith('+') || digitsCount < 8) {
    setFeedback(form, 'error', t('form_err_phone'));
    phoneInput?.focus();
    return false;
  }

  return true;
}

function attachFormHandler(form) {
  if (!form) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFeedback(form);

    // Honeypot check: silently succeed for bots
    const honeypot = form.querySelector('[name="website"]');
    if (honeypot && honeypot.value.trim() !== '') {
      setFeedback(form, 'success', t('form_success'));
      form.reset();
      return;
    }

    if (!validateForm(form)) {
      return;
    }

    // If online endpoint is not yet configured, guide the visitor to WhatsApp with pre-filled details
    if (!CONFIG.formEndpoint) {
      setFeedback(form, 'info', t('form_pending_endpoint'), { showWhatsAppFallback: true });
      return;
    }

    const submitBtn = form.querySelector('[data-submit-btn]');
    const originalLabel = submitBtn ? submitBtn.textContent : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = t('form_sending');
    }

    try {
      const payload = Object.fromEntries(new FormData(form).entries());
      const response = await fetch(CONFIG.formEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      setFeedback(form, 'success', t('form_success'));
      form.reset();
      const phoneInput = form.querySelector('[name="phone"]');
      if (phoneInput) phoneInput.value = '+266 ';
    } catch {
      setFeedback(form, 'error', t('form_error'), { showWhatsAppFallback: true });
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalLabel || t('form_submit');
      }
    }
  });
}

export async function initForms() {
  try {
    const [plansRes, servicesRes] = await Promise.all([
      fetch('assets/data/plans.json'),
      fetch('assets/data/services.json'),
    ]);
    if (plansRes.ok) plansData = await plansRes.json();
    if (servicesRes.ok) servicesData = await servicesRes.json();
  } catch {
    // Keep empty arrays if data files fail to load
  }

  populateSelectOptions();
  onLanguageChange(() => populateSelectOptions());

  attachFormHandler(document.getElementById('contact-form'));
  attachFormHandler(document.getElementById('modal-quote-form'));
}
