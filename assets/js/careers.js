import { t, getCurrentLanguage, onLanguageChange } from './i18n.js';

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = String(text ?? '');
  return div.innerHTML;
}

function localizedField(vacancy, baseKey, fallback = '') {
  const lang = getCurrentLanguage();
  if (lang === 'st') {
    const stVal = vacancy[`${baseKey}St`];
    if (stVal !== undefined && stVal !== null && stVal !== '') return stVal;
  }
  return vacancy[baseKey] ?? fallback;
}

function renderVacancies(vacancies) {
  const container = document.getElementById('vacancies-list');
  const countEl = document.getElementById('vacancies-count');
  if (!container) return;

  if (!Array.isArray(vacancies) || vacancies.length === 0) {
    if (countEl) countEl.textContent = t('careers_count_zero');
    container.innerHTML = `
      <article class="card vacancy-empty reveal is-visible">
        <div class="eyebrow">${escapeHtml(t('careers_empty_eyebrow'))}</div>
        <h3 class="vacancy-empty-title">${escapeHtml(t('careers_empty_title'))}</h3>
        <p class="sub">${escapeHtml(t('careers_empty_desc'))}</p>
        <div class="vacancy-actions">
          <a class="btn btn-primary" href="branches.html">${escapeHtml(t('about_team_cta'))}</a>
          <a class="btn btn-whatsapp-alt" data-wa-link href="https://wa.me/26658432583" target="_blank" rel="noopener noreferrer">${escapeHtml(t('contact_whatsapp_cta'))}</a>
        </div>
      </article>
    `;
    return;
  }

  if (countEl) {
    countEl.textContent = `${vacancies.length} ${vacancies.length === 1 ? t('careers_count_one') : t('careers_count_many')}`;
  }

  container.innerHTML = vacancies
    .map((vacancy) => {
      const title = localizedField(vacancy, 'title');
      const department = localizedField(vacancy, 'department');
      const location = localizedField(vacancy, 'location');
      const type = localizedField(vacancy, 'type');
      const summary = localizedField(vacancy, 'summary');
      const requirements = localizedField(vacancy, 'requirements', []);
      const docLabel = localizedField(vacancy, 'documentLabel') || t('careers_download_pdf');
      const closingDate = vacancy.closingDate || '';
      const documentUrl = vacancy.documentUrl || vacancy.pdfUrl || '';

      const metaParts = [department, location, type].filter(Boolean);

      return `
        <article class="card vacancy-card reveal is-visible">
          <div class="vacancy-head">
            <div>
              ${metaParts.length > 0 ? `<div class="plan-family-tag">${escapeHtml(metaParts.join(' · '))}</div>` : ''}
              <h3 class="vacancy-title">${escapeHtml(title)}</h3>
            </div>
            ${
              closingDate
                ? `<div class="vacancy-deadline"><span>${escapeHtml(t('careers_closing_label'))}:</span> <strong>${escapeHtml(closingDate)}</strong></div>`
                : ''
            }
          </div>
          ${summary ? `<p class="sub sub-wide vacancy-summary">${escapeHtml(summary)}</p>` : ''}
          ${
            Array.isArray(requirements) && requirements.length > 0
              ? `
                <ul class="visit-list vacancy-req-list">
                  ${requirements.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
                </ul>
              `
              : ''
          }
          <div class="vacancy-actions">
            ${
              documentUrl
                ? `<a class="btn btn-primary" href="${escapeHtml(documentUrl)}" download target="_blank" rel="noopener noreferrer">${escapeHtml(docLabel)}</a>`
                : ''
            }
            <a class="btn btn-secondary" href="contact.html">${escapeHtml(t('careers_apply_btn'))}</a>
          </div>
        </article>
      `;
    })
    .join('');
}

export async function initCareers() {
  const container = document.getElementById('vacancies-list');
  if (!container) return;

  let vacancies = [];
  try {
    const response = await fetch('assets/data/vacancies.json');
    if (response.ok) {
      vacancies = await response.json();
    }
  } catch {
    vacancies = [];
  }

  renderVacancies(vacancies);
  onLanguageChange(() => renderVacancies(vacancies));
}
