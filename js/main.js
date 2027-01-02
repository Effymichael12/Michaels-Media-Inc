(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* nav: solidify on scroll + mobile menu */
  const nav = $('.nav');
  const onScroll = () => nav.classList.toggle('scrolled', scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const toggleMenu = (open) => document.body.classList.toggle('menu-open', open);
  $('.menu-btn')?.addEventListener('click', () => toggleMenu());
  $$('.mobile-menu a').forEach(a => a.addEventListener('click', () => toggleMenu(false)));

  /* scroll reveal */
  const io = new IntersectionObserver((es) => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .15, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal').forEach(el => io.observe(el));

  /* hero parallax */
  const bg = $('.hero-bg');
  if (bg && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let ticking = false;
    addEventListener('scroll', () => {
      if (ticking) return; ticking = true;
      requestAnimationFrame(() => { bg.style.translate = `0 ${scrollY * .25}px`; ticking = false; });
    }, { passive: true });
  }

  /* contact form → Google Apps Script web app → Google Sheet */
  const SHEET_ENDPOINT = 'https://script.google.com/macros/s/AKfycbx8rTCVzMcouui0cBKIYrYStdZUAeRJDnEnpHxBeu6iOJMaCaHCySKO4StlNXrDXK5p/exec';
  const form = $('.lead-form');
  if (form) {
    const msg = $('.form-msg', form);
    const fields = $$('.field', form);
    const bar = $('.bar i', form), count = $('.pcount', form);
    const sync = () => {
      let n = 0;
      fields.forEach(f => {
        const i = $('input,select', f);
        const ok = i.value !== '' && i.checkValidity();
        f.classList.toggle('valid', ok); if (ok) n++;
      });
      bar.style.width = (n / fields.length * 100) + '%';
      count.textContent = `${n} / ${fields.length}`;
    };
    form.addEventListener('input', sync);
    form.addEventListener('change', sync);
    form.addEventListener('submit', e => {
      e.preventDefault();
      form.classList.add('tried');
      if (!form.checkValidity()) {
        msg.className = 'form-msg err';
        msg.textContent = 'Please fill in every field.';
        form.querySelector(':invalid')?.focus();
        return;
      }
      if (form.website.value) return; // honeypot: bots fill this, humans don't
      const btn = $('.send', form), label = $('span', btn);
      const finish = () => {
        msg.textContent = '';
        form.classList.add('sent');
        setTimeout(() => { form.reset(); form.classList.remove('tried', 'sent'); sync(); }, 5000);
      };
      if (!SHEET_ENDPOINT) { console.warn('SHEET_ENDPOINT not set — demo mode, nothing sent.'); return finish(); }
      btn.disabled = true; label.textContent = 'Sending…';
      const body = new URLSearchParams(new FormData(form));
      fetch(SHEET_ENDPOINT, { method: 'POST', mode: 'no-cors', body })
        .then(finish)
        .catch(() => {
          msg.className = 'form-msg err';
          msg.textContent = 'Something went wrong. Please try again.';
        })
        .finally(() => { btn.disabled = false; label.textContent = 'Send message'; });
    });
  }

  /* ───── swipe gallery ───── */
  const track = $('.track'); if (!track) return;
  const cards = $$('.card', track);
  const dotsEl = $('.dots');
  const detail = $('.detail');
  const glow = $('.work');
  const glows = ['18,166,114', '43,120,191', '160,110,40', '120,60,170', '18,166,114', '80,90,110'];

  const data = cards.map(c => ({
    kind: c.dataset.kind, title: c.dataset.title, desc: c.dataset.desc,
    meta: (c.dataset.meta || '').split('|'), views: c.dataset.views
  }));

  data.forEach((_, i) => {
    const b = document.createElement('button');
    b.setAttribute('aria-label', `Go to sample ${i + 1}`);
    b.addEventListener('click', () => go(i));
    dotsEl.appendChild(b);
  });
  const dots = $$('button', dotsEl);

  let active = -1;
  const setActive = (i) => {
    if (i === active) return;
    active = i;
    cards.forEach((c, k) => c.classList.toggle('active', k === i));
    dots.forEach((d, k) => d.classList.toggle('on', k === i));
    detail.classList.add('swap');
    setTimeout(() => {
      const d = data[i];
      $('.kind', detail).textContent = d.kind;
      $('h3', detail).textContent = d.title;
      $('p', detail).textContent = d.desc;
      $('.meta', detail).innerHTML = d.meta.map(m => `<span>${m}</span>`).join('') +
        (d.views ? `<span class="hot">${d.views} views on YouTube</span>` : '');
      detail.classList.remove('swap');
    }, active === 0 && !detail.dataset.ready ? 0 : 180);
    detail.dataset.ready = 1;
  };

  const nearest = () => {
    const mid = track.scrollLeft + track.clientWidth / 2;
    let best = 0, bd = Infinity;
    cards.forEach((c, i) => {
      const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  };
  const go = (i) => {
    i = Math.max(0, Math.min(cards.length - 1, i));
    const c = cards[i];
    track.scrollTo({ left: c.offsetLeft + c.offsetWidth / 2 - track.clientWidth / 2, behavior: 'smooth' });
  };
  let raf;
  track.addEventListener('scroll', () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const n = nearest(); setActive(n);
      glow.style.setProperty('--g', glows[n % glows.length]);
    });
  }, { passive: true });
  /* video player (YouTube or Instagram): tap the centred card */
  const player = $('.player');
  const body = $('.player-body', player);
  const open = (c) => {
    const { yt, ig } = c.dataset; if (!yt && !ig) return;
    const f = document.createElement('iframe');
    f.title = c.dataset.title;
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    const link = $('.player-link', player);
    player.classList.toggle('yt', !!yt);
    if (yt) {
      f.src = `https://www.youtube.com/embed/${yt}?autoplay=1&playsinline=1&rel=0`;
      link.href = `https://www.youtube.com/shorts/${yt}`;
      link.textContent = 'Open on YouTube';
    } else {
      const ratio = +c.dataset.ratio || 0.8;   // Instagram shows vertical reels at 4:5
      const w = Math.min(400, innerWidth - 24);
      f.src = `https://www.instagram.com/p/${ig}/embed/`;
      f.style.height = `${Math.round(w / ratio) + 240}px`;  // video + Instagram header and footer
      link.href = `https://www.instagram.com/p/${ig}/`;
      link.textContent = 'Open on Instagram';
    }
    body.replaceChildren(f);
    player.showModal();
  };
  $('.player-close', player).addEventListener('click', () => player.close());
  player.addEventListener('click', e => { if (e.target === player) player.close(); });
  player.addEventListener('close', () => body.replaceChildren());  // stops playback

  cards.forEach((c, i) => c.addEventListener('click', () => {
    if (Math.abs(moved) > 5) return;          // that was a drag, not a tap
    if (i !== active) go(i); else open(c);
  }));
  $('.arrow.prev')?.addEventListener('click', () => go(active - 1));
  $('.arrow.next')?.addEventListener('click', () => go(active + 1));
  track.setAttribute('tabindex', '0');
  track.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && cards[active]) { e.preventDefault(); open(cards[active]); }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(active + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(active - 1); }
  });

  /* mouse drag (touch uses native swipe) */
  let down = false, sx = 0, sl = 0, moved = 0;
  track.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') return;
    down = true; moved = 0; sx = e.clientX; sl = track.scrollLeft;
  });
  addEventListener('pointermove', e => {
    if (!down) return;
    moved = e.clientX - sx;
    if (Math.abs(moved) > 5) track.classList.add('dragging');
    track.scrollLeft = sl - moved;
  });
  addEventListener('pointerup', () => {
    if (!down) return; down = false;
    if (track.classList.contains('dragging')) {
      track.classList.remove('dragging');
      go(nearest() + (moved < -60 ? 0 : 0));
    }
  });

  // start centered on first card
  requestAnimationFrame(() => { track.scrollLeft = 0; setActive(0); });
})();
