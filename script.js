(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Warm Dark Mode & Dual Animated O.B.E. Emblem Controller
     ------------------------------------------------------------------------ */
  function initThemeAndEmblem() {
    const root = document.documentElement;
    const themeToggle = document.getElementById('theme-toggle');
    const themeMeta = document.querySelector('meta[name="theme-color"]');

    const trigger = document.querySelector('.obe-motion-trigger');
    const lightVideo = document.querySelector('.obe-video-light');
    const darkVideo = document.querySelector('.obe-video-dark');
    const hint = document.querySelector('.obe-motion-hint');

    let userPausedEmblem = false;

    function getTheme() {
      return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    }

    function getActiveVideo() {
      return getTheme() === 'dark' ? darkVideo : lightVideo;
    }

    function getInactiveVideo() {
      return getTheme() === 'dark' ? lightVideo : darkVideo;
    }

    // Prepare both videos for silent, seamless looping regardless of OS motion setting
    [lightVideo, darkVideo].forEach((vid) => {
      if (!vid) return;
      vid.muted = true;
      vid.loop = true;
      vid.playsInline = true;
    });

    function syncEmblemUI(isPaused) {
      if (!trigger) return;
      trigger.dataset.state = isPaused ? 'paused' : 'playing';
      trigger.setAttribute('aria-pressed', String(isPaused));
      trigger.setAttribute(
        'aria-label',
        isPaused ? 'Play O.B.E. animated brand emblem' : 'Pause O.B.E. animated brand emblem'
      );
      if (hint) {
        hint.textContent = isPaused ? 'Paused · Play' : 'Pause';
      }
    }

    function syncEmblemPlayback() {
      const active = getActiveVideo();
      const inactive = getInactiveVideo();

      if (inactive && !inactive.paused) {
        inactive.pause();
      }

      if (!active) return;

      if (userPausedEmblem) {
        active.pause();
        syncEmblemUI(true);
      } else {
        const playPromise = active.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise
            .then(() => syncEmblemUI(false))
            .catch(() => syncEmblemUI(active.paused));
        } else {
          syncEmblemUI(active.paused);
        }
      }
    }

    function applyTheme(theme, persist = true) {
      const normalized = theme === 'dark' ? 'dark' : 'light';
      root.setAttribute('data-theme', normalized);

      if (themeMeta) {
        themeMeta.setAttribute('content', normalized === 'dark' ? '#141210' : '#FAF5EA');
      }

      if (themeToggle) {
        const isDark = normalized === 'dark';
        themeToggle.setAttribute('aria-pressed', String(isDark));
        themeToggle.setAttribute(
          'title',
          isDark ? 'Switch to warm cream light mode' : 'Switch to warm dark mode'
        );
      }

      if (persist) {
        try {
          localStorage.setItem('obe-theme', normalized);
        } catch (err) {
          // Ignore storage errors in restricted browsing modes
        }
      }

      syncEmblemPlayback();
    }

    if (themeToggle) {
      themeToggle.addEventListener('click', () => {
        const nextTheme = getTheme() === 'dark' ? 'light' : 'dark';
        applyTheme(nextTheme, true);
      });
    }

    if (trigger) {
      trigger.addEventListener('click', () => {
        const active = getActiveVideo();
        if (!active) return;

        if (active.paused) {
          userPausedEmblem = false;
          const playPromise = active.play();
          if (playPromise && typeof playPromise.then === 'function') {
            playPromise
              .then(() => syncEmblemUI(false))
              .catch(() => syncEmblemUI(active.paused));
          } else {
            syncEmblemUI(false);
          }
        } else {
          userPausedEmblem = true;
          active.pause();
          syncEmblemUI(true);
        }
      });
    }

    [lightVideo, darkVideo].forEach((vid) => {
      if (!vid) return;
      vid.addEventListener('loadeddata', () => {
        if (vid === getActiveVideo() && !userPausedEmblem) {
          syncEmblemPlayback();
        }
      });
    });

    // Initialize UI & active video without overwriting stored preference
    applyTheme(getTheme(), false);
  }

  /* ------------------------------------------------------------------------
     2. Floating Pill Navbar, Mobile Drawer, Scrollspy & Back-to-Top
     ------------------------------------------------------------------------ */
  function initNavigationAndScroll() {
    const header = document.querySelector('.site-header');
    const toggle = document.querySelector('.nav-toggle');
    const navLinks = document.getElementById('primary-nav-links');
    const spyLinks = Array.from(document.querySelectorAll('.nav-spy-link'));
    const backToTop = document.getElementById('back-to-top');
    const aboutSection = document.getElementById('about');
    const projectsSection = document.getElementById('projects');

    function closeMenu() {
      if (!toggle || !navLinks) return;
      toggle.setAttribute('aria-expanded', 'false');
      navLinks.classList.remove('is-open');
    }

    if (toggle && navLinks) {
      toggle.addEventListener('click', () => {
        const nextExpanded = toggle.getAttribute('aria-expanded') !== 'true';
        toggle.setAttribute('aria-expanded', String(nextExpanded));
        navLinks.classList.toggle('is-open', nextExpanded);
      });

      navLinks.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', closeMenu);
      });

      document.addEventListener('click', (event) => {
        if (
          navLinks.classList.contains('is-open') &&
          !navLinks.contains(event.target) &&
          !toggle.contains(event.target)
        ) {
          closeMenu();
        }
      });

      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && navLinks.classList.contains('is-open')) {
          closeMenu();
          toggle.focus();
        }
      });
    }

    function updateScrollUI() {
      const scrollY = window.scrollY || window.pageYOffset;

      if (header) {
        header.classList.toggle('is-scrolled', scrollY > 18);
      }

      if (backToTop) {
        backToTop.classList.toggle('is-visible', scrollY > 420);
      }

      if (spyLinks.length && aboutSection && projectsSection) {
        const probeLine = scrollY + window.innerHeight * 0.34;
        const nearBottom =
          window.innerHeight + scrollY >= document.documentElement.scrollHeight - 40;
        const activeId =
          nearBottom || probeLine >= projectsSection.offsetTop ? 'projects' : 'about';

        spyLinks.forEach((link) => {
          const isMatch = link.dataset.section === activeId;
          link.classList.toggle('is-active', isMatch);
          if (isMatch) {
            link.setAttribute('aria-current', 'location');
          } else {
            link.removeAttribute('aria-current');
          }
        });
      }
    }

    let ticking = false;
    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          window.requestAnimationFrame(() => {
            updateScrollUI();
            ticking = false;
          });
          ticking = true;
        }
      },
      { passive: true }
    );
    updateScrollUI();

    // Smooth anchor scrolling & Back-to-Top action
    function smoothScrollToTop() {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    if (backToTop) {
      backToTop.addEventListener('click', smoothScrollToTop);
    }

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (event) => {
        const targetHref = anchor.getAttribute('href');
        if (!targetHref || targetHref === '#') return;

        if (targetHref === '#top') {
          event.preventDefault();
          smoothScrollToTop();
          return;
        }

        const targetEl = document.querySelector(targetHref);
        if (targetEl) {
          event.preventDefault();
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     3. GSAP + ScrollTrigger Motion System & Smooth Portfolio Filtering
     ------------------------------------------------------------------------ */
  function initMotionAndPortfolio() {
    const hasGSAP = typeof window.gsap !== 'undefined';
    const hasScrollTrigger = hasGSAP && typeof window.ScrollTrigger !== 'undefined';

    if (hasScrollTrigger) {
      window.gsap.registerPlugin(window.ScrollTrigger);
    }

    let gridRevealTrigger = null;

    if (hasGSAP) {
      const gsap = window.gsap;

      // 3a. Hero staggered entrance (strictly excludes .hero-emblem-lockup & .obe-motion-trigger)
      const heroTargets = [
        ...document.querySelectorAll('.eyebrow-pill'),
        ...document.querySelectorAll('#hero-heading'),
        ...document.querySelectorAll('.portrait-frame'),
        ...document.querySelectorAll('.bio-column > *')
      ];

      if (heroTargets.length) {
        gsap.from(heroTargets, {
          y: 18,
          opacity: 0,
          duration: 0.65,
          stagger: 0.06,
          ease: 'power3.out',
          clearProps: 'transform,opacity'
        });
      }

      if (hasScrollTrigger) {
        const ScrollTrigger = window.ScrollTrigger;

        // 3b. Four Core Pillars staggered reveal
        const pillarCards = gsap.utils.toArray('.pillar-card');
        if (pillarCards.length) {
          gsap.from(pillarCards, {
            y: 24,
            opacity: 0,
            duration: 0.68,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: '.pillars-grid',
              start: 'top 86%',
              once: true
            }
          });
        }

        // 3c. Animated GPA Counter (0.00 -> 3.92 over 1.1s)
        document.querySelectorAll('.stat-counter').forEach((counterEl) => {
          const target = parseFloat(counterEl.dataset.target || '0');
          const decimals = parseInt(counterEl.dataset.decimals || '2', 10);
          if (Number.isNaN(target)) return;

          ScrollTrigger.create({
            trigger: counterEl,
            start: 'top 88%',
            once: true,
            onEnter: () => {
              const state = { val: 0 };
              counterEl.textContent = (0).toFixed(decimals);
              gsap.to(state, {
                val: target,
                duration: 1.1,
                ease: 'power3.out',
                onUpdate: () => {
                  counterEl.textContent = state.val.toFixed(decimals);
                },
                onComplete: () => {
                  counterEl.textContent = target.toFixed(decimals);
                }
              });
            }
          });
        });

        // 3d. Featured Telegram Channel Banner reveal
        const channelCard = document.querySelector('.channel-card');
        if (channelCard) {
          gsap.from(channelCard, {
            y: 26,
            opacity: 0,
            duration: 0.75,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: channelCard,
              start: 'top 86%',
              once: true
            }
          });
        }

        // 3e. Portfolio Section Header & Project Cards staggered reveal
        const sectionHeader = document.querySelector('.portfolio-section .section-header');
        if (sectionHeader) {
          gsap.from(sectionHeader, {
            y: 24,
            opacity: 0,
            duration: 0.65,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: sectionHeader,
              start: 'top 86%',
              once: true
            }
          });
        }

        const initialCards = gsap.utils.toArray('.project-card');
        if (initialCards.length) {
          const gridTween = gsap.from(initialCards, {
            y: 24,
            opacity: 0,
            duration: 0.68,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: '#project-grid',
              start: 'top 86%',
              once: true
            }
          });
          gridRevealTrigger = gridTween.scrollTrigger || null;
        }
      }
    }

    // 3f. Filterable Portfolio Grid (GSAP-powered with CSS fallback)
    const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
    const cards = Array.from(document.querySelectorAll('.project-card'));

    if (!filterButtons.length || !cards.length) return;

    function applyFilter(category) {
      if (gridRevealTrigger) {
        gridRevealTrigger.kill();
        gridRevealTrigger = null;
      }

      if (hasGSAP) {
        window.gsap.killTweensOf(cards);
      }

      const visibleCards = [];

      cards.forEach((card) => {
        const matches = category === 'all' || card.dataset.category === category;
        card.classList.remove('is-entering');

        if (matches) {
          card.classList.remove('is-hidden');
          visibleCards.push(card);
        } else {
          card.classList.add('is-hidden');
          card.style.animationDelay = '';
          if (hasGSAP) {
            window.gsap.set(card, { clearProps: 'transform,opacity' });
          }
        }
      });

      if (hasGSAP && visibleCards.length) {
        window.gsap.fromTo(
          visibleCards,
          { opacity: 0, y: 12 },
          {
            opacity: 1,
            y: 0,
            duration: 0.35,
            stagger: 0.05,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            overwrite: true
          }
        );

        if (hasScrollTrigger) {
          window.ScrollTrigger.refresh();
        }
      } else {
        visibleCards.forEach((card, idx) => {
          void card.offsetWidth;
          card.style.animationDelay = `${Math.min(idx * 45, 225)}ms`;
          card.classList.add('is-entering');
        });
      }
    }

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const category = btn.dataset.filter || 'all';

        filterButtons.forEach((other) => {
          const isActive = other === btn;
          other.classList.toggle('active', isActive);
          other.setAttribute('aria-pressed', String(isActive));
        });

        applyFilter(category);
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initThemeAndEmblem();
    initNavigationAndScroll();
    initMotionAndPortfolio();
  });
})();
