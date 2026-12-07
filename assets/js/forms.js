import { CONFIG } from './config.js';
import { t, getCurrentLanguage, onLanguageChange } from './i18n.js';

let plansData = [];
let servicesData = [];

function cleanSingleLine(value, maxLength) {
  return String(value ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

function populateSelectOptions() {
  document.querySelectorAll('[data-plan-select]').forEach((select) => {
    const previousValue = select.value;
    const placeholderText = t('form_plan_placeholder');
    select.innerHTML = '';
    const placeholderOpt = document.createElement('option');
    placeholderOpt.value = '';
    placeholderOpt.textContent = placeholderText;
    select.appendChild(placeholderOpt);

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
    select.innerHTML = '';
    const placeholderOpt = document.createElement('option');
    placeholderOpt.value = '';
    placeholderOpt.textContent = placeholderText;
    select.appendChild(placeholderOpt);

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

function collectFormValues(form) {
  const formData = new FormData(form);
  const name = cleanSingleLine(formData.get('name') || '', 120);
  const phone = cleanSingleLine(formData.get('phone') || '', 32);
  const email = cleanSingleLine(formData.get('email') || '', 160);
  const planSelect = form.querySelector('[name="plan"]');
  const serviceSelect = form.querySelector('[name="service"]');
  const message = (formData.get('message') || '').toString().trim().slice(0, 2000);
  const website = (formData.get('website') || '').toString();

  const plan = planSelect ? planSelect.value : '';
  const planLabel =
    planSelect && plan
      ? cleanSingleLine(planSelect.options[planSelect.selectedIndex]?.textContent || plan, 160)
      : '';
  const service = serviceSelect ? serviceSelect.value : '';
  const serviceLabel =
    serviceSelect && service
      ? cleanSingleLine(serviceSelect.options[serviceSelect.selectedIndex]?.textContent || service, 160)
      : '';

  const source = form.id === 'modal-quote-form' ? 'Quote modal' : 'Contact form';

  return {
    name,
    phone,
    email,
    plan,
    planLabel,
    service,
    serviceLabel,
    message,
    website,
    source,
    page: window.location.pathname || '/',
    lang: getCurrentLanguage(),
  };
}

function buildSubmissionPayload(values) {
  const topic = values.planLabel || values.serviceLabel || 'General enquiry';
  const payload = {
    _subject: cleanSingleLine(`New Quote Request: ${values.name} — ${topic}`, 180),
    _gotcha: values.website,
    'Full Name': values.name,
    Phone: values.phone,
  };

  if (values.email) {
    payload.email = values.email;
    payload._replyto = values.email;
  }
  if (values.planLabel) payload['Plan of Interest'] = values.planLabel;
  if (values.serviceLabel) payload['Service Needed'] = values.serviceLabel;

  payload.Message = values.message || '(No additional message provided)';
  payload['Submitted From'] = `${values.source} (${values.page})`;
  payload.Language = values.lang === 'st' ? 'Sesotho (st)' : 'English (en)';

  return payload;
}

function buildSummaryLines(values) {
  return [
    t('whatsapp_prefill'),
    values.name ? `${t('form_name_label')}: ${values.name}` : '',
    values.phone ? `${t('form_phone_label')}: ${values.phone}` : '',
    values.email ? `Email: ${values.email}` : '',
    values.planLabel ? `${t('form_plan_label')}: ${values.planLabel}` : '',
    values.serviceLabel ? `${t('form_service_label')}: ${values.serviceLabel}` : '',
    values.message ? `${t('form_message_label')}: ${values.message}` : '',
  ].filter(Boolean);
}

function buildWhatsAppUrl(form) {
  const values = collectFormValues(form);
  const lines = buildSummaryLines(values);
  return `${CONFIG.whatsappBaseUrl}?text=${encodeURIComponent(lines.join('\n'))}`;
}

function buildMailtoUrl(form) {
  const values = collectFormValues(form);
  const subjectTemplate = t('form_email_subject');
  const subject = subjectTemplate.replace('{name}', values.name || 'Website visitor');
  const body = buildSummaryLines(values).join('\n');
  return `mailto:${CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function ensureEmailFallbackButton(form) {
  let emailBtn = form.querySelector('[data-form-email-fallback]');
  if (emailBtn) return emailBtn;

  const actions = form.querySelector('.form-actions');
  if (!actions) return null;

  emailBtn = document.createElement('a');
  emailBtn.className = 'btn btn-secondary';
  emailBtn.setAttribute('data-form-email-fallback', '');
  emailBtn.setAttribute('href', `mailto:${CONFIG.email}`);
  emailBtn.setAttribute('data-i18n', 'form_email_fallback');
  emailBtn.textContent = t('form_email_fallback');
  emailBtn.hidden = true;

  const waBtn = actions.querySelector('[data-form-wa-fallback]');
  if (waBtn) {
    actions.insertBefore(emailBtn, waBtn);
  } else {
    actions.appendChild(emailBtn);
  }
  return emailBtn;
}

function setFeedback(
  form,
  type,
  message,
  { showWhatsAppFallback = false, showEmailFallback = false } = {}
) {
  const feedback = form.querySelector('.form-feedback');
  const waBtn = form.querySelector('[data-form-wa-fallback]');
  const emailBtn = ensureEmailFallbackButton(form);

  if (feedback) {
    feedback.className = `form-feedback is-${type}`;
    feedback.textContent = message;
    feedback.hidden = false;
  }

  if (emailBtn) {
    if (showEmailFallback && CONFIG.email) {
      emailBtn.setAttribute('href', buildMailtoUrl(form));
      emailBtn.textContent = t('form_email_fallback');
      emailBtn.hidden = false;
    } else {
      emailBtn.hidden = true;
    }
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
  const emailBtn = form.querySelector('[data-form-email-fallback]');
  if (feedback) {
    feedback.hidden = true;
    feedback.textContent = '';
  }
  if (emailBtn) {
    emailBtn.hidden = true;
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
  if (!phone.startsWith('+') || digitsCount < 8 || digitsCount > 20) {
    setFeedback(form, 'error', t('form_err_phone'));
    phoneInput?.focus();
    return false;
  }

  const emailInput = form.querySelector('[name="email"]');
  const email = emailInput ? emailInput.value.trim() : '';
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    setFeedback(form, 'error', t('form_err_email'));
    emailInput?.focus();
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

    if (!CONFIG.formEndpoint) {
      setFeedback(form, 'info', t('form_pending_endpoint'), {
        showEmailFallback: true,
        showWhatsAppFallback: true,
      });
      return;
    }

    const submitBtn = form.querySelector('[data-submit-btn]');
    const originalLabel = submitBtn ? submitBtn.textContent : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = t('form_sending');
    }

    try {
      const values = collectFormValues(form);
      const payload = buildSubmissionPayload(values);
      const response = await fetch(CONFIG.formEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json().catch(() => null);

      if (response.status === 422 && Array.isArray(result?.errors)) {
        const hasEmailErr = result.errors.some(
          (err) => err?.field === 'email' || err?.field === '_replyto'
        );
        if (hasEmailErr) {
          setFeedback(form, 'error', t('form_err_email'));
          form.querySelector('[name="email"]')?.focus();
          return;
        }
      }

      if (response.status === 429) {
        setFeedback(form, 'error', t('form_rate_limited'), {
          showEmailFallback: true,
          showWhatsAppFallback: true,
        });
        return;
      }

      if (!response.ok || result?.ok === false) {
        throw new Error(`HTTP ${response.status}`);
      }

      setFeedback(form, 'success', t('form_success'));
      form.reset();
      const phoneInput = form.querySelector('[name="phone"]');
      if (phoneInput) phoneInput.value = '+266 ';
      const messageInput = form.querySelector('[name="message"]');
      if (messageInput) messageInput.dataset.autoTier = 'false';
    } catch {
      setFeedback(form, 'error', t('form_error'), {
        showEmailFallback: true,
        showWhatsAppFallback: true,
      });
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
  onLanguageChange(() => {
    populateSelectOptions();
    document.querySelectorAll('[data-form-email-fallback]').forEach((btn) => {
      btn.textContent = t('form_email_fallback');
    });
  });

  attachFormHandler(document.getElementById('contact-form'));
  attachFormHandler(document.getElementById('modal-quote-form'));
}
