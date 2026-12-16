/* أصل — ASL Real Estate: config + tracking + UI behaviours (no deps) */
(function () {
  'use strict';

  /* ---------- Config: fill before launch (see DESIGN.md) ---------- */
  var CFG = {
    slug: 'asl',
    trackKey: '__SET_AFTER_CRM_REGISTRATION__', // LandingSite publicKey (CRM → Landing Pages)
    crmBase: '',
    ga4Id: '',
    metaPixelId: '',
    whatsapp: '',   // international, digits only: 2010xxxxxxxx
    phone: '',      // local: 010xxxxxxxx
    whatsappMessage: 'مرحبًا، أتواصل معكم عبر موقع أصل وأودّ الاستفسار.'
  };
  window.ASL_CONFIG = CFG;

  var root = document.documentElement;
  root.classList.add('js');
  requestAnimationFrame(function () { root.classList.add('ready'); });

  var TEST = false;
  try {
    if (new URLSearchParams(location.search).get('test') === '1') sessionStorage.setItem('asl_test', '1');
    TEST = sessionStorage.getItem('asl_test') === '1';
  } catch (e) { /* storage blocked — treat as live */ }

  var keyOk = CFG.trackKey && CFG.trackKey.indexOf('__') !== 0;

  /* ---------- CRM tracker (PAGEVIEW, wa/tel clicks, window.aslLead) ---------- */
  if (keyOk) {
    var tr = document.createElement('script');
    tr.src = CFG.crmBase + '/api/v1/public/landing/track.js';
    tr.setAttribute('data-slug', CFG.slug);
    tr.setAttribute('data-key', CFG.trackKey);
    tr.defer = true;
    document.head.appendChild(tr);
  }

  /* ---------- Meta Pixel / GA4 (only when configured) ---------- */
  if (/^\d{8,}$/.test(CFG.metaPixelId)) {
    !(function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', CFG.metaPixelId); window.fbq('track', 'PageView');
  }
  if (/^G-[A-Z0-9]+$/.test(CFG.ga4Id)) {
    var gs = document.createElement('script');
    gs.async = true; gs.src = 'https://www.googletagmanager.com/gtag/js?id=' + CFG.ga4Id;
    document.head.appendChild(gs);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date()); window.gtag('config', CFG.ga4Id);
  }
  function fireLead(label) {
    if (TEST) return;
    if (window.fbq) window.fbq('track', 'Lead', { content_name: label });
    if (window.gtag) window.gtag('event', 'generate_lead', { form: label });
  }

  /* ---------- Phone / WhatsApp links. Until numbers are configured they keep their
     HTML href (the contact page), so nothing on the site is a dead button. ---------- */
  function waHref(msg) { return 'https://wa.me/' + CFG.whatsapp + '?text=' + encodeURIComponent(msg || CFG.whatsappMessage); }
  var i, els;
  if (CFG.whatsapp) {
    els = document.querySelectorAll('[data-wa]');
    for (i = 0; i < els.length; i++) { els[i].href = waHref(els[i].getAttribute('data-wa')); els[i].target = '_blank'; els[i].rel = 'noopener'; }
  }
  if (CFG.phone) {
    els = document.querySelectorAll('[data-tel]');
    for (i = 0; i < els.length; i++) {
      els[i].href = 'tel:+2' + CFG.phone;
      var t = els[i].querySelector('[data-tel-text]'); if (t) { t.textContent = CFG.phone; t.dir = 'ltr'; }
    }
  }

  /* ---------- Header: solid after the dark hero, mobile sheet ---------- */
  var hdr = document.querySelector('.hdr');
  function onScroll() { if (hdr) hdr.classList.toggle('solid', window.scrollY > 40); }
  onScroll(); window.addEventListener('scroll', onScroll, { passive: true });
  var mb = document.querySelector('.menu-btn');
  if (mb) {
    mb.addEventListener('click', function () {
      var open = root.classList.toggle('nav-open');
      mb.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && root.classList.contains('nav-open')) { root.classList.remove('nav-open'); mb.setAttribute('aria-expanded', 'false'); mb.focus(); }
    });
  }

  /* ---------- Reveal on scroll ---------- */
  var rs = document.querySelectorAll('[data-r]');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      for (var k = 0; k < es.length; k++) if (es[k].isIntersecting) { es[k].target.classList.add('in'); io.unobserve(es[k].target); }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    for (i = 0; i < rs.length; i++) io.observe(rs[i]);
  } else { for (i = 0; i < rs.length; i++) rs[i].classList.add('in'); }

  /* ---------- Prefill the district select from ?area= ---------- */
  try {
    var area = new URLSearchParams(location.search).get('area');
    if (area) {
      els = document.querySelectorAll('select[name=area]');
      for (i = 0; i < els.length; i++) for (var o = 0; o < els[i].options.length; o++) if (els[i].options[o].value === area) els[i].selectedIndex = o;
    }
  } catch (e) { /* old browser — no prefill */ }

  /* ---------- Lead forms ---------- */
  function val(form, n) { var el = form.elements[n]; return el && el.value ? String(el.value).trim() : ''; }
  function normPhone(v) {
    var d = String(v).replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }).replace(/\D/g, '');
    if (d.indexOf('20') === 0 && d.length === 12) d = '0' + d.slice(2);
    return /^01[0125]\d{8}$/.test(d) ? d : '';
  }
  var LABELS = { type: 'نوع العقار', area: 'المنطقة', budget: 'الميزانية', size: 'المساحة', price: 'السعر المطلوب', notes: 'تفاصيل' };

  function handle(form) {
    var status = form.querySelector('.f-status'), btn = form.querySelector('button[type=submit]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = val(form, 'name'), phone = normPhone(val(form, 'phone')), pEl = form.elements.phone;
      if (!phone) {
        pEl.setAttribute('aria-invalid', 'true'); pEl.focus();
        status.className = 'f-status bad'; status.textContent = 'يرجى إدخال رقم هاتف مصري صحيح (١١ رقمًا يبدأ بـ ٠١).';
        return;
      }
      pEl.removeAttribute('aria-invalid');
      var label = form.getAttribute('data-lead-form'), purpose = form.getAttribute('data-purpose') || '';
      var lines = [];
      for (var k in LABELS) if (val(form, k)) lines.push(LABELS[k] + ': ' + val(form, k));
      var msg = ['مرحبًا، أنا ' + (name || 'عميل') + ' (من موقع أصل).', 'الطلب: ' + purpose].concat(lines).join('\n');
      var payload = { name: name || null, phone: phone, purpose: purpose, unitSize: val(form, 'size') || null, notes: lines.join('\n') || null, hp: val(form, 'website') || undefined };

      function ok(viaWa) {
        status.className = 'f-status ok';
        status.textContent = viaWa ? 'تم. يمكنك متابعة طلبك عبر واتساب لرد أسرع.' : 'تم استلام طلبك، وسنتواصل معك في أقرب وقت.';
        form.reset(); fireLead(label);
      }
      function bad() {
        status.className = 'f-status bad';
        status.textContent = 'تعذّر الإرسال. يرجى المحاولة مرة أخرى بعد قليل.';
      }
      function done() { if (btn) btn.disabled = false; }
      if (btn) btn.disabled = true;

      if (window.aslLead) {
        window.aslLead(payload).then(function (r) { done(); r ? ok(false) : bad(); });
      } else if (CFG.whatsapp) {
        done(); window.open(waHref(msg), '_blank', 'noopener'); ok(true);
      } else {
        /* nothing wired yet (pre-launch preview): say so instead of pretending it was sent */
        done(); status.className = 'f-status';
        status.textContent = 'نسخة عرض: النموذج يعمل، وسيُفعَّل الإرسال فور ربط بيانات الشركة.';
      }
    });
  }
  els = document.querySelectorAll('form[data-lead-form]');
  for (i = 0; i < els.length; i++) handle(els[i]);
})();
