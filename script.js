// Navigation, Interactive Dimensional Services, Timeline & Optimized Tilt Controls

const menuButton = document.getElementById('menuToggle');
const navigation = document.getElementById('mainNav');
const yearNode = document.getElementById('year');
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (yearNode) {
  yearNode.textContent = String(new Date().getFullYear());
}

// Mobile Navigation Drawer
if (menuButton && navigation) {
  const closeMenu = () => {
    navigation.classList.remove('open');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Open navigation');
  };

  menuButton.addEventListener('click', () => {
    const expanded = menuButton.getAttribute('aria-expanded') === 'true';
    menuButton.setAttribute('aria-expanded', String(!expanded));
    menuButton.setAttribute('aria-label', expanded ? 'Open navigation' : 'Close navigation');
    navigation.classList.toggle('open', !expanded);
  });

  navigation.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', closeMenu);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && navigation.classList.contains('open')) {
      closeMenu();
      menuButton.focus();
    }
  });
}

// Active Navigation Link Highlighting
const navLinks = Array.from(document.querySelectorAll('.main-nav .nav-link'));
const trackedSections = navLinks
  .map((link) => {
    const id = link.getAttribute('href')?.slice(1);
    return id ? document.getElementById(id) : null;
  })
  .filter(Boolean);

if ('IntersectionObserver' in window && trackedSections.length > 0) {
  const navObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const targetId = `#${entry.target.id}`;
        navLinks.forEach((link) => {
          link.classList.toggle('is-active', link.getAttribute('href') === targetId);
        });
      });
    },
    { rootMargin: '-38% 0px -52% 0px' }
  );

  trackedSections.forEach((section) => navObserver.observe(section));
}

// Interactive Services Dimensional Stage
const serviceButtons = Array.from(document.querySelectorAll('.service-trigger'));
const servicePanels = Array.from(document.querySelectorAll('.stage-scene'));
const serviceStageCard = document.getElementById('serviceStageCard');

const activateService = (index) => {
  serviceButtons.forEach((btn, idx) => {
    const active = idx === index;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  servicePanels.forEach((panel, idx) => {
    const active = idx === index;
    panel.classList.toggle('is-active', active);
    panel.hidden = !active;
  });
};

serviceButtons.forEach((btn, idx) => {
  btn.addEventListener('click', () => activateService(idx));
  btn.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault();
      const next = (idx + 1) % serviceButtons.length;
      activateService(next);
      serviceButtons[next].focus();
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const prev = (idx - 1 + serviceButtons.length) % serviceButtons.length;
      activateService(prev);
      serviceButtons[prev].focus();
    }
  });
});

// Optimized 3D Perspective Tilt on Showcase Surfaces (cached rect + rAF batching)
if (!prefersReducedMotion && window.matchMedia('(pointer: fine)').matches) {
  const tiltTargets = [serviceStageCard, ...document.querySelectorAll('[data-tilt-surface]')].filter(Boolean);

  tiltTargets.forEach((el) => {
    let rect = null;
    let pending = false;
    let rotX = 0;
    let rotY = 0;

    el.addEventListener('pointerenter', () => {
      rect = el.getBoundingClientRect();
    }, { passive: true });

    el.addEventListener('pointermove', (event) => {
      if (!rect) rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      rotY = (px * 5.2).toFixed(2);
      rotX = (-py * 4.2).toFixed(2);
      if (!pending) {
        pending = true;
        requestAnimationFrame(() => {
          pending = false;
          el.style.transform = `perspective(1100px) rotateX(${rotX}deg) rotateY(${rotY}deg)`;
        });
      }
    }, { passive: true });

    el.addEventListener('pointerleave', () => {
      rect = null;
      el.style.transform = 'perspective(1100px) rotateX(0deg) rotateY(0deg)';
    }, { passive: true });
  });
}

// Multi-Screenshot Project Showcase Switcher & Full-Resolution Lightbox
const showcaseRegistry = new Map();
const projectShowcases = Array.from(document.querySelectorAll('[data-project-showcase]'));

projectShowcases.forEach((showcase) => {
  const projectKey = showcase.getAttribute('data-project-showcase');
  const mainImg = showcase.querySelector('[data-main-img]');
  const fallbackBox = showcase.querySelector('.showcase-fallback');
  const urlNode = showcase.querySelector('[data-active-url]');
  const captionNode = showcase.querySelector('[data-active-caption]');
  const viewButtons = Array.from(showcase.querySelectorAll('[data-view-btn]'));
  const title = showcase.querySelector('.project-showcase-info h3')?.textContent?.trim() || 'Project';
  const meta = showcase.querySelector('.project-meta-line')?.textContent?.trim() || '';
  const liveHref = showcase.querySelector('.project-actions a.btn-primary')?.getAttribute('href') || '#work';

  const views = viewButtons.map((btn) => ({
    src: btn.dataset.src || '',
    alt: btn.dataset.alt || '',
    width: btn.dataset.width || '1280',
    height: btn.dataset.height || '769',
    url: btn.dataset.url || '',
    label: btn.dataset.label || '',
    caption: btn.dataset.caption || ''
  }));

  let activeIndex = 0;

  const selectView = (index) => {
    const view = views[index];
    if (!view || !mainImg) return;
    activeIndex = index;

    viewButtons.forEach((btn, idx) => {
      const active = idx === index;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    if (urlNode) urlNode.textContent = view.url;
    if (captionNode) {
      captionNode.innerHTML = '';
      const strong = document.createElement('strong');
      strong.textContent = `Previewing ${view.label}: `;
      captionNode.appendChild(strong);
      captionNode.appendChild(document.createTextNode(view.caption));
    }

    if (mainImg.getAttribute('src') !== view.src) {
      mainImg.style.display = '';
      if (fallbackBox) fallbackBox.style.display = 'none';
      if (!prefersReducedMotion) mainImg.classList.add('is-swapping');
      mainImg.setAttribute('width', view.width);
      mainImg.setAttribute('height', view.height);
      mainImg.setAttribute('alt', view.alt);
      mainImg.setAttribute('src', view.src);
      requestAnimationFrame(() => {
        setTimeout(() => mainImg.classList.remove('is-swapping'), 120);
      });
    }
  };

  viewButtons.forEach((btn, idx) => {
    btn.addEventListener('click', () => selectView(idx));
    btn.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        const next = (idx + 1) % viewButtons.length;
        selectView(next);
        viewButtons[next].focus();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        const prev = (idx - 1 + viewButtons.length) % viewButtons.length;
        selectView(prev);
        viewButtons[prev].focus();
      }
    });
  });

  if (projectKey) {
    showcaseRegistry.set(projectKey, {
      title,
      meta,
      liveHref,
      views,
      getActiveIndex: () => activeIndex,
      selectView
    });
  }
});

// Lightbox Modal Controller
const lightbox = document.getElementById('projectLightbox');
const lightboxMeta = document.getElementById('lightboxMeta');
const lightboxTitle = document.getElementById('lightboxTitle');
const lightboxLiveLink = document.getElementById('lightboxLiveLink');
const lightboxUrl = document.getElementById('lightboxUrl');
const lightboxCounter = document.getElementById('lightboxCounter');
const lightboxImage = document.getElementById('lightboxImage');
const lightboxCaption = document.getElementById('lightboxCaption');
const lightboxThumbs = document.getElementById('lightboxThumbs');
const lightboxCloseBtn = document.getElementById('lightboxClose');
const lightboxPrevBtn = document.getElementById('lightboxPrev');
const lightboxNextBtn = document.getElementById('lightboxNext');

if (lightbox && lightboxImage && lightboxThumbs) {
  let currentProject = null;
  let currentSlide = 0;
  let lastTrigger = null;

  const renderLightboxSlide = (index) => {
    if (!currentProject) return;
    const total = currentProject.views.length;
    currentSlide = (index + total) % total;
    const view = currentProject.views[currentSlide];

    if (lightboxUrl) lightboxUrl.textContent = view.url;
    if (lightboxCounter) lightboxCounter.textContent = `${currentSlide + 1} / ${total}`;
    if (lightboxCaption) lightboxCaption.textContent = `${view.label} — ${view.caption}`;

    lightboxImage.setAttribute('src', view.src);
    lightboxImage.setAttribute('alt', view.alt);
    lightboxImage.setAttribute('width', view.width);
    lightboxImage.setAttribute('height', view.height);

    Array.from(lightboxThumbs.querySelectorAll('.lightbox-thumb-btn')).forEach((btn, idx) => {
      const active = idx === currentSlide;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    currentProject.selectView(currentSlide);
  };

  const openLightbox = (projectKey, triggerEl) => {
    const project = showcaseRegistry.get(projectKey);
    if (!project) return;
    currentProject = project;
    lastTrigger = triggerEl || null;

    if (lightboxMeta) lightboxMeta.textContent = project.meta;
    if (lightboxTitle) lightboxTitle.textContent = project.title;
    if (lightboxLiveLink) lightboxLiveLink.setAttribute('href', project.liveHref);

    lightboxThumbs.innerHTML = '';
    project.views.forEach((view, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lightbox-thumb-btn';
      btn.setAttribute('role', 'tab');
      btn.textContent = `${String(idx + 1).padStart(2, '0')} · ${view.label}`;
      btn.addEventListener('click', () => renderLightboxSlide(idx));
      lightboxThumbs.appendChild(btn);
    });

    renderLightboxSlide(project.getActiveIndex());
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    lightboxCloseBtn?.focus();
  };

  const closeLightbox = () => {
    if (lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.style.overflow = '';
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
    lastTrigger = null;
  };

  document.querySelectorAll('[data-lightbox-open]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const key = trigger.getAttribute('data-lightbox-open');
      if (key) openLightbox(key, trigger);
    });
  });

  lightbox.querySelectorAll('[data-lightbox-close]').forEach((el) => {
    el.addEventListener('click', closeLightbox);
  });

  lightboxCloseBtn?.addEventListener('click', closeLightbox);
  lightboxPrevBtn?.addEventListener('click', () => renderLightboxSlide(currentSlide - 1));
  lightboxNextBtn?.addEventListener('click', () => renderLightboxSlide(currentSlide + 1));

  document.addEventListener('keydown', (event) => {
    if (lightbox.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeLightbox();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      renderLightboxSlide(currentSlide - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      renderLightboxSlide(currentSlide + 1);
    }
  });
}

// Interactive Process Timeline Activation
const processSteps = Array.from(document.querySelectorAll('.process-step'));
const processProgress = document.getElementById('processProgress');

const setActiveProcessStep = (index) => {
  processSteps.forEach((step, idx) => {
    step.classList.toggle('is-active', idx <= index);
    step.classList.toggle('is-current', idx === index);
  });
  if (processProgress && processSteps.length > 1) {
    const pct = (index / (processSteps.length - 1)) * 100;
    processProgress.style.setProperty('--progress', `${pct}%`);
  }
};

processSteps.forEach((step, idx) => {
  step.addEventListener('click', () => setActiveProcessStep(idx));
  step.addEventListener('mouseenter', () => setActiveProcessStep(idx));
});

if ('IntersectionObserver' in window && processSteps.length > 0 && !prefersReducedMotion) {
  const stepObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const idx = processSteps.indexOf(entry.target);
        if (idx >= 0) setActiveProcessStep(idx);
      });
    },
    { rootMargin: '-35% 0px -45% 0px' }
  );

  processSteps.forEach((step) => stepObserver.observe(step));
}

// Subtle Scroll Reveal for Editorial Blocks
const revealNodes = Array.from(document.querySelectorAll('[data-reveal]'));
if (!prefersReducedMotion && 'IntersectionObserver' in window && revealNodes.length > 0) {
  revealNodes.forEach((node) => node.classList.add('reveal-ready'));
  const revealObserver = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-revealed');
        obs.unobserve(entry.target);
      });
    },
    { threshold: 0.12 }
  );
  revealNodes.forEach((node) => revealObserver.observe(node));
}
