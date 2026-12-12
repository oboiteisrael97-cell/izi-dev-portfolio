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

// Optimized 3D Perspective Tilt on Showcase Frames (cached rect + rAF batching)
if (!prefersReducedMotion && window.matchMedia('(pointer: fine)').matches) {
  const tiltTargets = [serviceStageCard, ...document.querySelectorAll('.project-showcase-frame')].filter(Boolean);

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
      rotY = (px * 6.5).toFixed(2);
      rotX = (-py * 5.5).toFixed(2);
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
