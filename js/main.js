/* ═══════════════════════════════════════════════════
   OTTER KITCHENS — Main JavaScript
   The page must work with no libraries at all. Motion is an enhancement:
   it only runs when GSAP + ScrollTrigger loaded and the visitor has not
   asked for reduced motion. Every block is isolated so one failure
   cannot stop the others.
   ═══════════════════════════════════════════════════ */

(function () {
  'use strict';

  const html = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const motionOn = hasGSAP && !reduceMotion;
  const rtl = html.dir === 'rtl';

  // Strings the script writes into the page, per language (<html lang>).
  const STRINGS = {
    en: {
      openMenu: 'Open menu', closeMenu: 'Close menu',
      fixOne: 'Please fix the highlighted field.', fixMany: 'Please fix the highlighted fields.',
      sending: 'Sending…',
      thanks: "Thank you! We'll be in touch within 24 hours.",
      failed: 'Something went wrong. Please message us on WhatsApp or email info@otterkitchens.com.',
      network: 'Network error — please check your connection and try again, or message us on WhatsApp.'
    },
    ar: {
      openMenu: 'افتح القائمة', closeMenu: 'أغلق القائمة',
      fixOne: 'من فضلك صحّح الحقل المحدَّد.', fixMany: 'من فضلك صحّح الحقول المحدَّدة.',
      sending: 'جارٍ الإرسال…',
      thanks: 'شكراً لك! سنتواصل معك خلال 24 ساعة.',
      failed: 'حدث خطأ ما. من فضلك راسلنا على واتساب أو على info@otterkitchens.com.',
      network: 'تعذّر الاتصال — تحقّق من الإنترنت وحاول مرة أخرى، أو راسلنا على واتساب.'
    }
  };
  const lang = (html.lang || 'en').slice(0, 2).toLowerCase();
  const T = STRINGS[lang] || STRINGS.en;

  // Run a block; log and carry on if it throws.
  function safe(name, fn) {
    try { fn(); } catch (err) { console.warn('[otter] ' + name + ' skipped:', err); }
  }

  if (!motionOn) html.classList.remove('motion');
  html.classList.add('motion-ready'); // tells the head failsafe that scripts started
  if (hasGSAP) gsap.registerPlugin(ScrollTrigger);


  /* ─────────────────────────────────────────────────
     NAVBAR + ANCHOR LINKS
  ───────────────────────────────────────────────── */
  safe('navbar', () => {
    const navbar = document.getElementById('navbar');
    const update = () => navbar.classList.toggle('scrolled', window.scrollY > 80);
    window.addEventListener('scroll', update, { passive: true });
    update();
  });

  safe('anchors', () => {
    document.querySelectorAll('a[href^="#"]').forEach(link => {
      link.addEventListener('click', (e) => {
        const id = link.getAttribute('href');
        if (id === '#' || id.length < 2) return;
        const target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        closeMobileDrawer(false);
        target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
        // Move focus for keyboard and screen-reader users.
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      });
    });
  });


  /* ─────────────────────────────────────────────────
     MOBILE DRAWER (accessible: aria-expanded, inert, focus trap, Esc)
  ───────────────────────────────────────────────── */
  const hamburger = document.getElementById('navHamburger');
  const drawer = document.getElementById('mobileDrawer');
  const drawerOverlay = document.getElementById('drawerOverlay');
  const drawerClose = document.getElementById('drawerClose');

  function openMobileDrawer() {
    drawer.removeAttribute('inert');
    drawer.classList.add('open');
    drawerOverlay.classList.add('open');
    hamburger.classList.add('open');
    hamburger.setAttribute('aria-expanded', 'true');
    hamburger.setAttribute('aria-label', T.closeMenu);
    document.body.classList.add('drawer-open');
    drawerClose.focus();
  }
  function closeMobileDrawer(returnFocus = true) {
    if (!drawer || !drawer.classList.contains('open')) return;
    drawer.classList.remove('open');
    drawer.setAttribute('inert', '');
    drawerOverlay.classList.remove('open');
    hamburger.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
    hamburger.setAttribute('aria-label', T.openMenu);
    document.body.classList.remove('drawer-open');
    if (returnFocus) hamburger.focus();
  }

  safe('drawer', () => {
    hamburger.addEventListener('click', () => {
      drawer.classList.contains('open') ? closeMobileDrawer() : openMobileDrawer();
    });
    drawerClose.addEventListener('click', () => closeMobileDrawer());
    drawerOverlay.addEventListener('click', () => closeMobileDrawer());
    document.addEventListener('keydown', (e) => {
      if (!drawer.classList.contains('open')) return;
      if (e.key === 'Escape') { closeMobileDrawer(); return; }
      if (e.key !== 'Tab') return;
      const focusables = drawer.querySelectorAll('a, button');
      const first = focusables[0], last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  });


  /* ─────────────────────────────────────────────────
     PROCESS — sticky panel follows the active step
     (works without GSAP; uses IntersectionObserver)
  ───────────────────────────────────────────────── */
  safe('process', () => {
    const steps = document.querySelectorAll('.process-step[data-step]');
    const items = document.querySelectorAll('.process-panel-item[data-step]');
    const current = document.querySelector('.process-current');
    const bar = document.querySelector('.process-progress-bar');
    if (!steps.length || !('IntersectionObserver' in window)) return;

    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const step = entry.target.dataset.step;
        steps.forEach(s => s.classList.toggle('active', s.dataset.step === step));
        items.forEach(i => i.classList.toggle('active', i.dataset.step === step));
        if (current) current.textContent = step.padStart(2, '0');
        if (bar) bar.style.transform = 'scaleX(' + (step / steps.length) + ')';
      });
    }, { rootMargin: '-40% 0px -40% 0px', threshold: 0 });
    steps.forEach(s => io.observe(s));
  });


  /* ─────────────────────────────────────────────────
     COMPARE SLIDERS — drag (or use arrow keys) between two renders.
     Works without GSAP; the range input does the work.
  ───────────────────────────────────────────────── */
  safe('compare', () => {
    document.querySelectorAll('[data-compare]').forEach(box => {
      const range = box.querySelector('.compare-range');
      if (!range) return;
      const first = (box.querySelector('.compare-label-a') || {}).textContent || 'first';
      const set = (v) => {
        box.style.setProperty('--pos', v + '%');
        range.setAttribute('aria-valuetext', Math.round(v) + '% ' + first.toLowerCase());
      };
      range.addEventListener('input', () => set(range.value));
      set(range.value);

      // One gentle sweep the first time the sketch wipe comes into view.
      if (motionOn && box.hasAttribute('data-intro')) {
        const state = { v: 92 };
        set(state.v);
        gsap.to(state, {
          v: 50, duration: 1.8, ease: 'power3.inOut',
          scrollTrigger: { trigger: box, start: 'top 70%', once: true },
          onUpdate: () => { range.value = state.v; set(state.v); }
        });
      }
    });
  });

  /* ─────────────────────────────────────────────────
     DRAG LABEL — a small "Drag" pill follows the pointer
     only while it is over a comparison slider. The normal
     cursor stays everywhere else.
  ───────────────────────────────────────────────── */
  safe('drag-label', () => {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const boxes = document.querySelectorAll('[data-compare]');
    if (!finePointer || !boxes.length) return;
    const label = document.createElement('div');
    label.className = 'drag-label';
    label.setAttribute('aria-hidden', 'true');
    label.textContent = lang === 'ar' ? 'اسحب' : 'Drag';
    document.body.appendChild(label);
    const move = (e) => { label.style.left = e.clientX + 'px'; label.style.top = e.clientY + 'px'; };
    boxes.forEach(box => {
      box.addEventListener('pointerenter', (e) => { move(e); label.classList.add('is-on'); });
      box.addEventListener('pointermove', move);
      box.addEventListener('pointerleave', () => label.classList.remove('is-on'));
    });
  });


  /* ─────────────────────────────────────────────────
     OTTER — ducks down while you scroll down, peeks up when
     you scroll back up or pause. Stays away on the hero,
     at the very bottom of the page and while the menu is open.
  ───────────────────────────────────────────────── */
  safe('otter', () => {
    const otter = document.getElementById('otter');
    if (!otter || reduceMotion) return;
    const footerEnd = document.querySelector('.footer-bottom');
    let lastY = window.scrollY, idle = null, nearEnd = false;
    const allowed = () => window.scrollY > window.innerHeight * 0.8 && !nearEnd &&
      !document.body.classList.contains('drawer-open');
    const show = () => otter.classList.toggle('is-up', allowed());
    const hide = () => otter.classList.remove('is-up');
    window.addEventListener('scroll', () => {
      const y = window.scrollY;
      if (y > lastY + 2) hide();          // scrolling down: duck
      else if (y < lastY - 2) show();     // scrolling up: peek
      lastY = y;
      clearTimeout(idle);
      idle = setTimeout(show, 700);       // paused: peek
    }, { passive: true });
    if (footerEnd && 'IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        nearEnd = entry.isIntersecting;
        if (nearEnd) hide();
      }).observe(footerEnd);
    }
  });

  /* ─────────────────────────────────────────────────
     SCROLL ANIMATIONS
  ───────────────────────────────────────────────── */
  function startPage() {
    if (!motionOn) return;

    safe('hero', () => {
      gsap.to('#heroContent .hero-reveal', {
        opacity: 1, y: 0, duration: 0.8, stagger: 0.08, ease: 'expo.out'
      });
      gsap.to('#heroBg', {
        yPercent: 18, ease: 'none',
        scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true }
      });
    });

    safe('reveal-up', () => {
      gsap.utils.toArray('.reveal-up').forEach(el => {
        gsap.to(el, {
          opacity: 1, y: 0, duration: 0.8, ease: 'expo.out',
          scrollTrigger: { trigger: el, start: 'top 92%', once: true }
        });
      });
      gsap.utils.toArray('.reveal-right').forEach(el => {
        gsap.to(el, {
          opacity: 1, x: 0, duration: 1.2, ease: 'expo.out',
          scrollTrigger: { trigger: el, start: 'top 85%', once: true }
        });
      });
    });

    // Cards drift in one after another while each photo settles from 1.15 to 1 inside its frame.
    safe('card-reveal', () => {
      ScrollTrigger.batch('.card-reveal', {
        start: 'top 88%',
        once: true,
        onEnter: (batch) => {
          gsap.to(batch, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.12 });
          gsap.fromTo(batch.map(c => c.querySelector('img')),
            { scale: 1.15 }, { scale: 1, duration: 1.6, ease: 'expo.out', stagger: 0.12 });
        }
      });
      // The about photo gets the same settle.
      const aboutImg = document.querySelector('.about-image img');
      if (aboutImg) {
        gsap.fromTo(aboutImg, { scale: 1.15 }, {
          scale: 1, ease: 'none',
          scrollTrigger: { trigger: '.about-image', start: 'top bottom', end: 'bottom 40%', scrub: 0.6 }
        });
      }
    });

    // Scroll-lit copy: words brighten as you read down.
    safe('lit-text', () => {
      document.querySelectorAll('.lit-text').forEach(p => {
        const text = p.textContent.trim().replace(/\s+/g, ' ');
        const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
        // Screen readers get the sentence once; the animated words are hidden from them.
        p.innerHTML = '<span class="sr-only">' + esc(text) + '</span>' +
          text.split(' ').map(w => '<span class="lit-word" aria-hidden="true">' + esc(w) + '</span>').join(' ');
        gsap.fromTo(p.querySelectorAll('.lit-word'), { opacity: 0.28 }, {
          opacity: 1, ease: 'none', stagger: 0.05,
          scrollTrigger: { trigger: p, start: 'top 85%', end: 'bottom 55%', scrub: 0.6 }
        });
      });
    });

    // Light bloom: navy section, a warm glow rises and floods it cream; the lines settle in.
    safe('bloom', () => {
      const dir = rtl ? -1 : 1; // lines slide in from the mirrored side on the Arabic page
      const mm = gsap.matchMedia();
      mm.add('(min-width: 769px)', () => {
        const tl = gsap.timeline({
          scrollTrigger: { trigger: '.section-bloom', start: 'top top', end: '+=80%', scrub: 0.5, pin: true }
        });
        tl.fromTo('.bloom-glow', { scale: 0 }, { scale: 3.2, ease: 'power1.in', duration: 1 }, 0)
          .fromTo('.section-bloom', { '--bloom-text': '#F5F0E8', '--bloom-em': '#C9A64B' }, { '--bloom-text': '#272B35', '--bloom-em': '#7F6322', duration: 0.5 }, 0.45)
          .fromTo('.bloom-line-1', { xPercent: -6 * dir, opacity: 0.3 }, { xPercent: 0, opacity: 1, duration: 0.6, ease: 'power3.out' }, 0)
          .fromTo('.bloom-line-2', { xPercent: 10 * dir, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.6, ease: 'power3.out' }, 0.25)
          .fromTo('.bloom-sub', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.3 }, 0.7);
      });
      mm.add('(max-width: 768px)', () => {
        // On phones: no pin, just a short glow as it passes.
        gsap.fromTo('.bloom-glow', { scale: 0.2 }, {
          scale: 3, ease: 'none',
          scrollTrigger: { trigger: '.section-bloom', start: 'top 80%', end: 'bottom 30%', scrub: 0.6 }
        });
        gsap.fromTo('.section-bloom', { '--bloom-text': '#F5F0E8', '--bloom-em': '#C9A64B' }, {
          '--bloom-text': '#272B35', '--bloom-em': '#7F6322', ease: 'none',
          scrollTrigger: { trigger: '.section-bloom', start: 'top 40%', end: 'top 10%', scrub: true }
        });
      });
    });

    ScrollTrigger.refresh();
  }


  /* ─────────────────────────────────────────────────
     CONTACT FORM — validation with visible messages, then Formspree
  ───────────────────────────────────────────────── */
  safe('form', () => {
    const form = document.getElementById('contactForm');
    if (!form) return;
    const submitBtn = document.getElementById('submitBtn');
    const btnText = submitBtn.querySelector('.btn-text');
    const btnSpinner = submitBtn.querySelector('.btn-spinner');
    const status = document.getElementById('formStatus');
    const projectHidden = document.getElementById('projectHidden');
    const boxes = [...form.querySelectorAll('input[name="project_type"]')];
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    function setError(field, errorId, show) {
      const err = document.getElementById(errorId);
      if (field) field.setAttribute('aria-invalid', show ? 'true' : 'false');
      if (err) err.hidden = !show;
    }
    function syncProject() {
      projectHidden.value = boxes.filter(b => b.checked).map(b => b.value).join(', ');
    }
    boxes.forEach(b => b.addEventListener('change', () => {
      syncProject();
      if (projectHidden.value) setError(null, 'project-error', false);
    }));
    ['name', 'phone', 'email'].forEach(id => {
      const f = document.getElementById(id);
      f.addEventListener('input', () => setError(f, id + '-error', false));
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      syncProject();
      const name = document.getElementById('name');
      const phone = document.getElementById('phone');
      const email = document.getElementById('email');
      const problems = [];

      if (!name.value.trim()) { setError(name, 'name-error', true); problems.push(name); }
      if (!phone.value.trim() || phone.value.replace(/\D/g, '').length < 7) { setError(phone, 'phone-error', true); problems.push(phone); }
      if (email.value.trim() && !emailRe.test(email.value.trim())) { setError(email, 'email-error', true); problems.push(email); }
      if (!projectHidden.value) { setError(null, 'project-error', true); problems.push(boxes[0]); }

      if (problems.length) {
        status.className = 'form-status is-error';
        status.textContent = problems.length > 1 ? T.fixMany : T.fixOne;
        problems[0].focus();
        return;
      }

      btnText.hidden = true; btnSpinner.hidden = false; submitBtn.disabled = true;
      status.className = 'form-status'; status.textContent = T.sending;

      try {
        const res = await fetch(form.action, {
          method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' }
        });
        if (res.ok) {
          form.reset(); syncProject();
          status.className = 'form-status is-success';
          status.textContent = T.thanks;
        } else {
          const data = await res.json().catch(() => ({}));
          status.className = 'form-status is-error';
          // Formspree's own messages are English, so only show them on the English page.
          status.textContent = (lang === 'en' && data && data.errors && data.errors.map(x => x.message).join(', '))
            || T.failed;
        }
      } catch (err) {
        status.className = 'form-status is-error';
        status.textContent = T.network;
      } finally {
        btnText.hidden = false; btnSpinner.hidden = true; submitBtn.disabled = false;
      }
    });
  });


  /* ─────────────────────────────────────────────────
     FOOTER YEAR
  ───────────────────────────────────────────────── */
  safe('year', () => {
    const yearEl = document.getElementById('year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();
  });

  // Start the scroll animations (they do nothing without GSAP).
  safe('start', startPage);

})();
