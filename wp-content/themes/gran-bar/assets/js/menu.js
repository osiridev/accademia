document.addEventListener('DOMContentLoaded', () => {
  /**
   * Interactive Allergen Filter
   */
  // const filterButtons = document.querySelectorAll('.gb-allergen-filter-btn');
  // const dishRows = document.querySelectorAll('.gb-dish-row');
  // let activeAllergen = null;

  // filterButtons.forEach((btn) => {
  //   btn.addEventListener('click', () => {
  //     const code = btn.getAttribute('data-allergen');

  //     if (activeAllergen === code) {
  //       activeAllergen = null;
  //       filterButtons.forEach((b) => b.classList.remove('is-selected'));
  //       dishRows.forEach((row) => {
  //         row.classList.remove('is-highlighted', 'is-dimmed');
  //       });
  //       return;
  //     }

  //     activeAllergen = code;
  //     filterButtons.forEach((b) => {
  //       b.classList.toggle('is-selected', b.getAttribute('data-allergen') === code);
  //     });

  //     dishRows.forEach((row) => {
  //       const raw = row.getAttribute('data-allergens') || '';
  //       const list = raw
  //         .split(',')
  //         .map((s) => s.trim())
  //         .filter(Boolean);
  //       if (list.includes(code)) {
  //         row.classList.add('is-highlighted');
  //         row.classList.remove('is-dimmed');
  //       } else {
  //         row.classList.add('is-dimmed');
  //         row.classList.remove('is-highlighted');
  //       }
  //     });
  //   });
  // });

  /**
   * Interactive Allergen Filter (Multi-select & Dim Matches)
   */
  const filterButtons = document.querySelectorAll('.gb-allergen-filter-btn');
  const dishRows = document.querySelectorAll('.gb-dish-row');
  const activeAllergens = new Set();

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const code = btn.getAttribute('data-allergen');

      // Toggle allergen in the active Set
      if (activeAllergens.has(code)) {
        activeAllergens.delete(code);
        btn.classList.remove('is-selected');
      } else {
        activeAllergens.add(code);
        btn.classList.add('is-selected');
      }

      // Update dish rows and individual allergen chips
      dishRows.forEach((row) => {
        const raw = row.getAttribute('data-allergens') || '';
        const list = raw
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

        // Check if this dish contains ANY of the selected allergens
        const hasMatch = list.some((allergen) => activeAllergens.has(allergen));

        // Dim the row only if filters are active AND the dish matches
        row.classList.toggle('is-dimmed', activeAllergens.size > 0 && hasMatch);

        // Highlight matching individual chips inside this row
        const rowChips = row.querySelectorAll('.gb-allergen-chip');
        rowChips.forEach((chip) => {
          const chipCode = chip.getAttribute('data-allergen');
          chip.classList.toggle('is-highlighted', activeAllergens.has(chipCode));
          console.log('chip code:', chipCode, 'has code:', activeAllergens.has(chipCode));
        });
      });
    });
  });

  /**
   * isEventSupported Helper
   */
  const eventSupportCache = new Map();

  function isEventSupported(eventName, target = null) {
    if (typeof window === 'undefined') return false; // SSR safety check

    const normalized = eventName.toLowerCase().replace(/^on/, '');
    const cacheKey = `${normalized}:${target?.tagName || 'default'}`;

    if (eventSupportCache.has(cacheKey)) {
      return eventSupportCache.get(cacheKey);
    }

    // Handle modern events that lack 'on*' handler properties
    const apiChecks = {
      domcontentloaded: () => 'MutationObserver' in window, // Universal in modern browsers
      transitionend: () => 'TransitionEvent' in window || 'WebKitTransitionEvent' in window,
      animationend: () => 'AnimationEvent' in window || 'WebKitAnimationEvent' in window,
      deviceorientation: () => 'DeviceOrientationEvent' in window,
      devicemotion: () => 'DeviceMotionEvent' in window,
    };

    if (apiChecks[normalized]) {
      const result = apiChecks[normalized]();
      eventSupportCache.set(cacheKey, result);
      return result;
    }

    // Map events to their required target elements or global objects
    const targetMap = {
      select: 'input',
      change: 'input',
      input: 'input',
      invalid: 'input',
      submit: 'form',
      reset: 'form',
      error: 'img',
      load: 'img',
      abort: 'img',
      toggle: 'details',
      beforetoggle: 'dialog',
      hashchange: window,
      popstate: window,
      storage: window,
      online: window,
      offline: window,
      visibilitychange: document,
    };

    // Safe handling if a user passes an actual DOM element
    let el;
    if (target && target.tagName) {
      el = document.createElement(target.tagName); // Always test a fresh, detached clone
    }

    if (!el) {
      const mapped = targetMap[normalized];
      if (mapped === window || mapped === document) {
        el = mapped;
      } else {
        el = document.createElement(mapped || 'div');
      }
    }

    const propName = `on${normalized}`;
    let isSupported = propName in el;

    // Fallback for older quirks where 'in' fails until an attribute is parsed
    if (!isSupported && typeof el.setAttribute === 'function') {
      el.setAttribute(propName, 'return;');
      isSupported = typeof el[propName] === 'function';
    }

    // Prevent false positives for touch on non-touch devices
    if (normalized.startsWith('touch') && isSupported) {
      isSupported = navigator.maxTouchPoints > 0 || 'DocumentTouch' in window;
    }

    eventSupportCache.set(cacheKey, isSupported);
    return isSupported;
  }

  /**
   * Sticky Bottom Dock Scrollspy & Smooth Scroll
   */
  const sections = document.querySelectorAll('.gb-category-section');
  const dockPills = document.querySelectorAll('.gb-dock-pill');

  if (sections.length && dockPills.length) {
    const autoScroll = {
      active: false,
      scrollendSupported: 'onscrollend' in window || isEventSupported('scrollend'),
      timeout: 0,
      reset() {
        clearTimeout(this.timeout);
        this.active = false;
      },
    };

    const setActivePill = (id) => {
      dockPills.forEach((pill) => {
        const isMatch = pill.getAttribute('data-target') === id;
        pill.classList.toggle('is-active', isMatch);
        if (isMatch) {
          pill.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        }
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (autoScroll.active) return;
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActivePill(entry.target.id);
          }
        });
      },
      { rootMargin: '-15% 0px -70% 0px', threshold: 0 },
    );

    sections.forEach((sec) => observer.observe(sec));

    dockPills.forEach((pill) => {
      pill.addEventListener('click', (e) => {
        const targetId = pill.getAttribute('data-target');
        const targetEl = document.getElementById(targetId);
        if (targetEl) {
          e.preventDefault();

          clearTimeout(autoScroll.timeout);
          autoScroll.active = true;

          targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          setActivePill(targetId);

          autoScroll.scrollendSupported ? window.addEventListener('scrollend', autoScroll.reset.bind(autoScroll), { once: true }) : (autoScroll.timeout = setTimeout(autoScroll.reset.bind(autoScroll), 500));
        }
      });
    });
  }

  /**
   * Detail Page Slideshow
   */
  document.querySelectorAll('[data-slideshow]').forEach((slideshow) => {
    const track = slideshow.querySelector('[data-slideshow-track]');
    const prevBtn = slideshow.querySelector('[data-slide-prev]');
    const nextBtn = slideshow.querySelector('[data-slide-next]');
    if (!track || !prevBtn || !nextBtn) return;

    const snapEventsSupported = isEventSupported('scrollsnapchanging', track) && isEventSupported('scrollsnapchange', track);

    const slides = track.querySelectorAll('[data-slide]');
    if (!slides.length) return;

    const trackStyle = getComputedStyle(track);
    const getStepWidth = () => track.clientWidth + (parseFloat(trackStyle.columnGap) || 0);

    const s = {
      current: 0,
      target: 0,
      isChanging: false,

      show(bhvr = 'instant') {
        track.scrollTo({
          left: getStepWidth() * this.target,
          behavior: bhvr,
        });

        if (bhvr === 'instant') {
          this.current = this.target;
          if (!snapEventsSupported) this.isChanging = false;
        }
      },

      change(step) {
        if (this.isChanging) this.show('instant');

        this.target = this.getTargetIndex(step);
        if (!snapEventsSupported) this.isChanging = true;

        requestAnimationFrame(() => this.show('smooth'));
      },

      getTargetIndex(delta, cur = this.current) {
        return (cur + slides.length + delta) % slides.length;
      },
    };

    prevBtn.addEventListener('click', () => {
      s.change(-1);
    });

    nextBtn.addEventListener('click', () => {
      s.change(1);
    });

    if (snapEventsSupported) {
      track.addEventListener('scrollsnapchanging', () => {
        s.isChanging = true;
      });

      track.addEventListener('scrollsnapchange', (e) => {
        s.isChanging = false;
        s.current = Number(e.snapTargetInline.dataset.slide);
      });
    } else {
      let scrollTimer = null;

      const syncSlideState = () => {
        const stepWidth = getStepWidth();
        if (stepWidth === 0) return;

        const index = Math.round(track.scrollLeft / stepWidth);
        const clampedIndex = Math.max(0, Math.min(slides.length - 1, index));

        s.current = clampedIndex;
        s.target = clampedIndex;
        s.isChanging = false;
      };

      // Fires continuously while scrolling (both via buttons and touch/trackpad swipes)
      track.addEventListener(
        'scroll',
        () => {
          s.isChanging = true;
          clearTimeout(scrollTimer);

          // Fires ~100ms after scrolling stops (replaces `scrollsnapchange`)
          scrollTimer = setTimeout(syncSlideState, 100);
        },
        { passive: true },
      );
    }
  });
});
