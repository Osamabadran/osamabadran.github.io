(() => {
  'use strict';

  function refreshScrollTriggers() {
    if (typeof window.ScrollTrigger !== 'undefined') {
      window.ScrollTrigger.refresh();
    }
  }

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
        const lightboxOpen = document.getElementById('lightbox')?.classList.contains('is-open');
        if (!lightboxOpen && event.key === 'Escape' && navLinks.classList.contains('is-open')) {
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
     3. Inline Carousels, Global Lightbox & Interactive Skill Spotlights
     ------------------------------------------------------------------------ */
  function initCaseStudyInteractions() {
    const hasGSAP = typeof window.gsap !== 'undefined';

    // Global Lightbox Elements & State
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightbox-img');
    const lightboxTitle = document.getElementById('lightbox-title');
    const lightboxCaption = document.getElementById('lightbox-caption');
    const lightboxCounter = document.getElementById('lightbox-counter');
    const lightboxClose = document.getElementById('lightbox-close');
    const lightboxPrev = document.getElementById('lightbox-prev');
    const lightboxNext = document.getElementById('lightbox-next');

    let activeGroup = [];
    let activeSlideIndex = 0;
    let activeProjectTitle = '';
    let lastFocusedTrigger = null;

    function renderLightboxSlide() {
      if (!lightbox || !activeGroup.length) return;
      const item = activeGroup[activeSlideIndex];
      const total = activeGroup.length;

      if (lightboxImg) {
        lightboxImg.src = item.src;
        lightboxImg.alt = item.alt;
      }
      if (lightboxTitle) {
        lightboxTitle.textContent = item.label
          ? `${activeProjectTitle} · ${item.label}`
          : activeProjectTitle;
      }
      if (lightboxCaption) {
        lightboxCaption.textContent = item.caption || item.alt || '';
      }
      if (lightboxCounter) {
        if (total > 1) {
          lightboxCounter.hidden = false;
          lightboxCounter.textContent = `${activeSlideIndex + 1} / ${total}`;
        } else {
          lightboxCounter.hidden = true;
        }
      }
      if (lightboxPrev) lightboxPrev.hidden = total <= 1;
      if (lightboxNext) lightboxNext.hidden = total <= 1;
    }

    function openLightbox(group, index, projectTitle, triggerEl) {
      if (!lightbox || !group.length) return;
      activeGroup = group;
      activeSlideIndex = index;
      activeProjectTitle = projectTitle;
      lastFocusedTrigger = triggerEl || document.activeElement;

      renderLightboxSlide();
      lightbox.classList.add('is-open');
      lightbox.setAttribute('aria-hidden', 'false');
      document.body.classList.add('is-modal-open');

      if (lightboxClose) {
        lightboxClose.focus();
      }
    }

    function closeLightbox() {
      if (!lightbox || !lightbox.classList.contains('is-open')) return;
      lightbox.classList.remove('is-open');
      lightbox.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('is-modal-open');

      if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === 'function') {
        lastFocusedTrigger.focus();
      }
    }

    function stepLightbox(delta) {
      if (activeGroup.length <= 1) return;
      activeSlideIndex = (activeSlideIndex + delta + activeGroup.length) % activeGroup.length;
      renderLightboxSlide();
    }

    if (lightbox) {
      lightbox.querySelectorAll('[data-lightbox-close]').forEach((el) => {
        el.addEventListener('click', closeLightbox);
      });
      if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
      if (lightboxPrev) lightboxPrev.addEventListener('click', () => stepLightbox(-1));
      if (lightboxNext) lightboxNext.addEventListener('click', () => stepLightbox(1));

      lightbox.addEventListener('click', (event) => {
        if (event.target === lightbox || event.target.classList.contains('lightbox-stage')) {
          closeLightbox();
        }
      });

      document.addEventListener('keydown', (event) => {
        if (!lightbox.classList.contains('is-open')) return;
        if (event.key === 'Escape') {
          event.preventDefault();
          closeLightbox();
        } else if (event.key === 'ArrowLeft') {
          event.preventDefault();
          stepLightbox(-1);
        } else if (event.key === 'ArrowRight') {
          event.preventDefault();
          stepLightbox(1);
        }
      });
    }

    // 3a. Initialize Inline Carousels & Wire Lightbox Triggers
    document.querySelectorAll('[data-carousel]').forEach((carouselEl) => {
      const stageBtn = carouselEl.querySelector('.carousel-stage');
      const slides = Array.from(carouselEl.querySelectorAll('.carousel-slide'));
      const labelEl = carouselEl.querySelector('.carousel-label');
      const counterEl = carouselEl.querySelector('.carousel-counter');
      const dots = Array.from(carouselEl.querySelectorAll('.carousel-dot'));
      const prevBtn = carouselEl.querySelector('.carousel-arrow.prev');
      const nextBtn = carouselEl.querySelector('.carousel-arrow.next');
      const projectTitle = carouselEl.dataset.projectTitle || 'Case Study';

      if (!slides.length) return;

      let currentIndex = 0;

      const slideData = slides.map((img) => ({
        src: img.getAttribute('src') || '',
        alt: img.getAttribute('alt') || '',
        label: img.dataset.label || '',
        caption: img.dataset.caption || ''
      }));

      function goToSlide(nextIdx) {
        currentIndex = (nextIdx + slides.length) % slides.length;

        slides.forEach((slide, idx) => {
          slide.classList.toggle('is-active', idx === currentIndex);
        });

        dots.forEach((dot, idx) => {
          const active = idx === currentIndex;
          dot.classList.toggle('is-active', active);
          dot.setAttribute('aria-selected', String(active));
        });

        if (labelEl && slideData[currentIndex].label) {
          labelEl.textContent = slideData[currentIndex].label;
        }

        if (counterEl && slides.length > 1) {
          counterEl.textContent = `${currentIndex + 1} / ${slides.length}`;
        }
      }

      if (prevBtn) {
        prevBtn.addEventListener('click', (event) => {
          event.stopPropagation();
          goToSlide(currentIndex - 1);
        });
      }

      if (nextBtn) {
        nextBtn.addEventListener('click', (event) => {
          event.stopPropagation();
          goToSlide(currentIndex + 1);
        });
      }

      dots.forEach((dot) => {
        dot.addEventListener('click', (event) => {
          event.stopPropagation();
          const idx = parseInt(dot.dataset.slide || '0', 10);
          if (!Number.isNaN(idx)) goToSlide(idx);
        });
      });

      if (stageBtn) {
        stageBtn.addEventListener('click', () => {
          openLightbox(slideData, currentIndex, projectTitle, stageBtn);
        });
      }
    });

    // 3b. Initialize Interactive Skill Spotlights ("Tap a skill to explore")
    document.querySelectorAll('.skill-spotlight').forEach((spotlightEl) => {
      const buttons = Array.from(spotlightEl.querySelectorAll('.tag-interactive'));
      const drawer = spotlightEl.querySelector('.skill-detail-drawer');
      const titleEl = spotlightEl.querySelector('.skill-detail-title');
      const textEl = spotlightEl.querySelector('.skill-detail-text');

      if (!buttons.length || !drawer || !titleEl || !textEl) return;

      buttons.forEach((btn) => {
        btn.addEventListener('click', () => {
          const wasActive = btn.classList.contains('is-active');

          buttons.forEach((other) => {
            other.classList.remove('is-active');
            other.setAttribute('aria-expanded', 'false');
          });

          if (wasActive) {
            if (hasGSAP) {
              window.gsap.to(drawer, {
                height: 0,
                opacity: 0,
                duration: 0.22,
                ease: 'power2.out',
                onComplete: () => {
                  drawer.hidden = true;
                  window.gsap.set(drawer, { clearProps: 'height,opacity' });
                  refreshScrollTriggers();
                }
              });
            } else {
              drawer.hidden = true;
              refreshScrollTriggers();
            }
            return;
          }

          btn.classList.add('is-active');
          btn.setAttribute('aria-expanded', 'true');
          titleEl.textContent = btn.dataset.skill || btn.textContent.trim();
          textEl.textContent = btn.dataset.detail || '';

          const wasHidden = drawer.hidden;
          drawer.hidden = false;

          if (hasGSAP) {
            window.gsap.killTweensOf(drawer);
            if (wasHidden) {
              window.gsap.fromTo(
                drawer,
                { height: 0, opacity: 0 },
                {
                  height: 'auto',
                  opacity: 1,
                  duration: 0.28,
                  ease: 'power3.out',
                  clearProps: 'height,opacity',
                  onComplete: refreshScrollTriggers
                }
              );
            } else {
              window.gsap.fromTo(
                drawer.querySelector('.skill-detail-inner'),
                { opacity: 0.35, y: 4 },
                {
                  opacity: 1,
                  y: 0,
                  duration: 0.22,
                  ease: 'power2.out',
                  clearProps: 'transform,opacity',
                  onComplete: refreshScrollTriggers
                }
              );
            }
          } else {
            refreshScrollTriggers();
          }
        });
      });
    });
  }

  /* ------------------------------------------------------------------------
     4. GSAP + ScrollTrigger Motion System & Smooth Portfolio Filtering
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

      // 4a. Hero yellow brush scribble 10-second loop (respects prefers-reduced-motion)
      const heroHeading = document.getElementById('hero-heading');
      if (heroHeading) {
        heroHeading.classList.add('is-gsap-scribble');

        const fills = heroHeading.querySelectorAll('.scribble-fill');
        const firstS1 = heroHeading.querySelector('.scribble-first .s1');
        const firstS2 = heroHeading.querySelector('.scribble-first .s2');
        const firstS3 = heroHeading.querySelector('.scribble-first .s3');
        const secondS1 = heroHeading.querySelector('.scribble-second .s1');
        const secondS2 = heroHeading.querySelector('.scribble-second .s2');
        const secondS3 = heroHeading.querySelector('.scribble-second .s3');
        const allReveals = [firstS1, firstS2, firstS3, secondS1, secondS2, secondS3].filter(Boolean);

        const reducedMotionMql = window.matchMedia('(prefers-reduced-motion: reduce)');
        let scribbleIntroTl = null;
        let scribbleLoopTl = null;

        function stopAndShowStaticScribble() {
          if (scribbleIntroTl) {
            scribbleIntroTl.kill();
            scribbleIntroTl = null;
          }
          if (scribbleLoopTl) {
            scribbleLoopTl.kill();
            scribbleLoopTl = null;
          }
          gsap.set(fills, { opacity: 1 });
          gsap.set(allReveals, { strokeDashoffset: 0 });
        }

        function startScribbleLoop() {
          if (reducedMotionMql.matches || allReveals.length < 6) {
            stopAndShowStaticScribble();
            return;
          }

          if (scribbleIntroTl) scribbleIntroTl.kill();
          if (scribbleLoopTl) scribbleLoopTl.kill();

          gsap.set(fills, { opacity: 1 });
          gsap.set([firstS1, secondS1], { strokeDashoffset: 260 });
          gsap.set([firstS2, secondS2], { strokeDashoffset: 220 });
          gsap.set([firstS3, secondS3], { strokeDashoffset: 160 });

          // Initial draw on page load
          scribbleIntroTl = gsap.timeline({
            delay: 0.45,
            onComplete: () => {
              if (reducedMotionMql.matches) return;
              // Repeating 10-second loop: soft fade out -> reset offsets -> restore opacity -> redraw
              scribbleLoopTl = gsap.timeline({ delay: 10, repeat: -1, repeatDelay: 10 });
              scribbleLoopTl
                .to(fills, { opacity: 0, duration: 0.35, ease: 'power2.inOut' })
                .set([firstS1, secondS1], { strokeDashoffset: 260 })
                .set([firstS2, secondS2], { strokeDashoffset: 220 })
                .set([firstS3, secondS3], { strokeDashoffset: 160 })
                .set(fills, { opacity: 1 })
                .to(firstS1, { strokeDashoffset: 0, duration: 0.19, ease: 'power2.out' }, '+=0.08')
                .to(firstS2, { strokeDashoffset: 0, duration: 0.17, ease: 'power2.out' }, '-=0.03')
                .to(firstS3, { strokeDashoffset: 0, duration: 0.15, ease: 'power2.out' }, '-=0.03')
                .to(secondS1, { strokeDashoffset: 0, duration: 0.19, ease: 'power2.out' }, '+=0.11')
                .to(secondS2, { strokeDashoffset: 0, duration: 0.17, ease: 'power2.out' }, '-=0.03')
                .to(secondS3, { strokeDashoffset: 0, duration: 0.15, ease: 'power2.out' }, '-=0.03');
            }
          });

          scribbleIntroTl
            .to(firstS1, { strokeDashoffset: 0, duration: 0.19, ease: 'power2.out' })
            .to(firstS2, { strokeDashoffset: 0, duration: 0.17, ease: 'power2.out' }, '-=0.03')
            .to(firstS3, { strokeDashoffset: 0, duration: 0.15, ease: 'power2.out' }, '-=0.03')
            .to(secondS1, { strokeDashoffset: 0, duration: 0.19, ease: 'power2.out' }, '+=0.11')
            .to(secondS2, { strokeDashoffset: 0, duration: 0.17, ease: 'power2.out' }, '-=0.03')
            .to(secondS3, { strokeDashoffset: 0, duration: 0.15, ease: 'power2.out' }, '-=0.03');
        }

        startScribbleLoop();

        if (typeof reducedMotionMql.addEventListener === 'function') {
          reducedMotionMql.addEventListener('change', startScribbleLoop);
        }
      }

      // 4b. Hero staggered entrance (strictly excludes .hero-emblem-lockup & .obe-motion-trigger)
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

        // 4b. Four Core Pillars staggered reveal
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

        // 4c. Animated GPA Counter (0.00 -> 3.92 over 1.1s)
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

        // 4d. Featured Telegram Channel Banner reveal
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

        // 4e. Portfolio Section Header & 6 Visual Case Study Cards staggered reveal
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
              start: 'top 88%',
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
              start: 'top 88%',
              once: true
            }
          });
          gridRevealTrigger = gridTween.scrollTrigger || null;
        }

        // 4f. Subtle "Currently Working On" pill reveal
        const currentlyStrip = document.querySelector('.currently-strip');
        if (currentlyStrip) {
          gsap.from(currentlyStrip, {
            y: 16,
            opacity: 0,
            duration: 0.6,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: currentlyStrip,
              start: 'top 92%',
              once: true
            }
          });
        }
      }
    }

    // 4g. Filterable Portfolio Grid (GSAP-powered with CSS fallback)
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
            overwrite: true,
            onComplete: refreshScrollTriggers
          }
        );
        refreshScrollTriggers();
      } else {
        visibleCards.forEach((card, idx) => {
          void card.offsetWidth;
          card.style.animationDelay = `${Math.min(idx * 45, 225)}ms`;
          card.classList.add('is-entering');
        });
        refreshScrollTriggers();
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
    initCaseStudyInteractions();
    initMotionAndPortfolio();
  });
})();
