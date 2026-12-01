export function initNavigation() {
  const header = document.getElementById('site-header');
  const toggleBtn = document.getElementById('menu-toggle');
  const drawer = document.getElementById('mobile-drawer');
  const navLinks = Array.from(document.querySelectorAll('.nav-link[data-nav-section]'));
  const sections = navLinks
    .map((link) => document.getElementById(link.getAttribute('data-nav-section')))
    .filter(Boolean);

  function updateHeaderShadow() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 8);
  }

  function setDrawerOpen(isOpen) {
    if (!toggleBtn || !drawer) return;
    drawer.hidden = !isOpen;
    toggleBtn.setAttribute('aria-expanded', String(isOpen));
  }

  if (toggleBtn && drawer) {
    toggleBtn.addEventListener('click', () => {
      const isCurrentlyOpen = toggleBtn.getAttribute('aria-expanded') === 'true';
      setDrawerOpen(!isCurrentlyOpen);
    });

    drawer.querySelectorAll('[data-drawer-link], [data-open-quote]').forEach((item) => {
      item.addEventListener('click', () => setDrawerOpen(false));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && toggleBtn.getAttribute('aria-expanded') === 'true') {
        setDrawerOpen(false);
        toggleBtn.focus();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth >= 1000 && !drawer.hidden) {
        setDrawerOpen(false);
      }
    });
  }

  window.addEventListener('scroll', updateHeaderShadow, { passive: true });
  updateHeaderShadow();

  if ('IntersectionObserver' in window && sections.length > 0) {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

        if (!visible) return;
        const activeId = visible.target.id;
        navLinks.forEach((link) => {
          link.classList.toggle('is-active', link.getAttribute('data-nav-section') === activeId);
        });
      },
      {
        rootMargin: '-35% 0px -50% 0px',
        threshold: [0.1, 0.25, 0.5],
      }
    );

    sections.forEach((section) => observer.observe(section));
  }
}
