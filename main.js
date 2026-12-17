// Menu and the trip-request form work without GSAP. With motion allowed, the home hero becomes an airplane window
// that opens into the destination as you scroll; sub-pages get light reveals.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const bar = $('.bar');

  // Phone/tablet menu: a full-screen sheet of the six pages.
  const btn = $('.menu-btn');
  const setMenu = (open) => {
    bar.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.documentElement.style.overflow = open ? 'hidden' : '';
  };
  btn.addEventListener('click', () => setMenu(!bar.classList.contains('menu-open')));
  $$('#menu a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && bar.classList.contains('menu-open')) { setMenu(false); btn.focus(); } });

  // Trip request: the browser has already checked the required fields; hand it to the visitor's email app.
  // shortcut: mailto needs an email app on the device; connect a form backend (their CRM or B12 form) before launch.
  $$('form[data-lead]').forEach((form) => form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const data = new FormData(form);
    const name = String(data.get('Name') || '').trim();
    const body = [...data.entries()].filter(([, v]) => String(v).trim()).map(([k, v]) => `${k}: ${String(v).trim()}`).join('\n');
    location.href = `mailto:travel@dreamavoo.com?subject=${encodeURIComponent(`Trip request from ${name}`)}&body=${encodeURIComponent(body)}`;
    form.querySelector('.lead-done').hidden = false;
  }));

  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger, SplitText);
  const home = !!$('.hero');
  const each = (sel, fn) => { const els = $$(sel); if (els.length) fn(els); };
  const rise = (sel, trigger, extra = {}) => each(sel, (els) => gsap.from(els, { y: 36, autoAlpha: 0, stagger: 0.1, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: trigger || els[0], start: 'top 86%', once: true }, ...extra }));

  // Home: header turns solid (original logo) only once the whole hero, pin included, is behind you.
  if (home) ScrollTrigger.create({ trigger: '#promise', start: 'top 80px', end: 'max', refreshPriority: -1, toggleClass: { targets: bar, className: 'solid' } });

  const mm = gsap.matchMedia();
  mm.add({ motion: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 861px)' }, (ctx) => {
    const { motion, wide } = ctx.conditions;
    if (!motion) {
      // Static hero is a full photo from the start: light header while it is under the bar.
      if (home) ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom 80px', toggleClass: { targets: bar, className: 'light' } });
      return;
    }

    if (home) {
      document.documentElement.classList.add('js');
      // 1. Hero: window opens to full screen, the title lifts away, "realized" lands on the photo.
      gsap.timeline({
        scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=160%', pin: '.hero-pin', scrub: 0.8,
          // Light header once the window has opened enough that the photo fills the top of the screen.
          onUpdate: (self) => bar.classList.toggle('light', self.progress > 0.3) },
      })
        // Both ends spelled out in one format: the browser shortens computed inset() values, which breaks interpolation.
        .fromTo('.window',
          { clipPath: wide ? 'inset(40% 39% 8% 39% round 999px)' : 'inset(44% 24% 10% 24% round 999px)' },
          { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1, ease: 'power2.inOut' }, 0)
        .fromTo('.window-img', { scale: 1.35 }, { scale: 1, duration: 1, ease: 'power2.inOut' }, 0)
        .to('.hero-copy', { yPercent: -60, autoAlpha: 0, duration: 0.45, ease: 'power1.in' }, 0.05)
        .to('.scroll-hint', { autoAlpha: 0, duration: 0.1 }, 0)
        .to('.hero-arrive', { autoAlpha: 1, y: 0, duration: 0.3 }, 0.8)
        .to({}, { duration: 0.25 });
      gsap.set('.hero-arrive', { y: 40 });

      document.fonts.ready.then(() => ctx.add(() => {
        const split = SplitText.create('.hero-title', { type: 'words,lines', mask: 'lines' });
        gsap.from(split.words, { yPercent: 110, duration: 1.2, stagger: 0.08, ease: 'expo.out' });
        gsap.from('.hero-sub', { y: 16, autoAlpha: 0, duration: 1, delay: 0.3, ease: 'power3.out' });
        // Intro uses y/opacity only: clip-path belongs to the scroll timeline, and a second tween on it would corrupt its start value.
        gsap.from('.window', { yPercent: 12, autoAlpha: 0, duration: 1.6, ease: 'expo.out', delay: 0.2 });
        // 2. Promise: each word brightens as the reader reaches it.
        const words = SplitText.create('.promise-text', { type: 'words' });
        gsap.fromTo(words.words, { opacity: 0.14 }, {
          opacity: 1, stagger: 0.1, ease: 'none',
          scrollTrigger: { trigger: '.promise-text', start: 'top 78%', end: 'bottom 45%', scrub: true },
        });
        ScrollTrigger.refresh();
        return () => { split.revert(); words.revert(); };
      }));
      rise('.facts li');

      // 4. Places: a horizontal journey on wide screens; native swipe on phones.
      const track = $('.track');
      if (wide) {
        const dist = () => track.scrollWidth - document.documentElement.clientWidth;
        gsap.to(track, {
          x: () => -dist(), ease: 'none',
          scrollTrigger: { trigger: '.places', start: 'top top', end: () => '+=' + dist() * 0.6, pin: true, scrub: 0.6, invalidateOnRefresh: true },
        });
      } else {
        rise('.track .dest:nth-child(-n+2)', '.rail');
      }
      gsap.fromTo('.services-photo img', { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.services', start: 'top bottom', end: 'bottom bottom', scrub: true } });
      gsap.fromTo('.plan-bg', { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.plan', start: 'top bottom', end: 'bottom top', scrub: true } });
      rise('.plan-copy > *', '.plan');
    } else {
      // Sub-pages: the title and photo settle in.
      each('.page-head-copy > *, .contact-copy > *', (els) => gsap.from(els, { y: 30, autoAlpha: 0, stagger: 0.1, duration: 1, ease: 'expo.out' }));
      each('.page-head-photo', (els) => gsap.from(els, { clipPath: 'inset(12% 8% 12% 8% round 24px)', duration: 1.4, ease: 'expo.out' }));
    }

    // Shared: cards rise as they enter; photos in the who cards drift.
    rise('.who-card', '.who-grid');
    $$('.who-card img').forEach((img) => gsap.fromTo(img, { yPercent: -6, scale: 1.12 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: img.closest('.who-card'), start: 'top bottom', end: 'bottom top', scrub: true } }));
    $$('.head h2, .services h2, .trust-line, .plain h2, .band-cta h2').forEach((h) => gsap.from(h, { y: 40, autoAlpha: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 88%', once: true } }));
    ScrollTrigger.batch('.step, .fee, .quote, .person, .info, .dest-grid .dest, .offices li', { start: 'top 90%', once: true, onEnter: (els) => gsap.from(els, { y: 36, autoAlpha: 0, stagger: 0.08, duration: 0.9, ease: 'power3.out' }) });

    return () => { document.documentElement.classList.remove('js'); bar.classList.remove('light'); };
  });
})();
