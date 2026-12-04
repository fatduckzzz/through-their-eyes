/* fx.js: card spotlight, resting hidden drawings, colour-bar chapter wipe. Nothing here is needed to read the site;
   it is all skipped for reduced motion and on touch screens. */
(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;

  /* ---- card spotlight: the card under the pointer gets --mx/--my ---- */
  var CARD = '.vcard,.paper-card,.numc,.pal-card,.audit-panel,.sc-sticky,.wall-summary,.prev-box,.labcard,.cncard,.brow,.vmessage,.feedback,.ev-bridge,.source-panel,.method-row,.cnstat,.checklist,.case-composite,.csstage,.trello-card';
  if (!reduce && !coarse) {
    var lx = 0, ly = 0, raf = 0;
    document.addEventListener('pointermove', function (e) {
      lx = e.clientX; ly = e.clientY;
      if (!raf) raf = requestAnimationFrame(function () {
        raf = 0;
        var c = e.target.closest && e.target.closest(CARD);
        if (c) { var r = c.getBoundingClientRect(); c.style.setProperty('--mx', (lx - r.left) + 'px'); c.style.setProperty('--my', (ly - r.top) + 'px'); }
      });
    }, { passive: true });
  }


  /* ---- moving drawings only run where they can be seen ----
     The scene pictures keep animating even while their page is hidden, which slows everything else. */
  function rest() {
    var covered = document.body.classList.contains('town-open');
    var all = document.querySelectorAll('svg');
    for (var i = 0; i < all.length; i++) {
      var s = all[i];
      if (!s.pauseAnimations || s.ownerSVGElement || !s.querySelector('animate,animateTransform,animateMotion,set,use')) continue;
      var page = s.closest('.screen');
      /* the zero-size drawing at the top of the page only holds shared figures: it never needs to move itself */
      if (!covered && (page ? page.classList.contains('active') : s.getBoundingClientRect().width > 0)) s.unpauseAnimations();
      else s.pauseAnimations();
    }
  }
  if (window.MutationObserver) {
    var queued = 0, later = function () { if (!queued) queued = setTimeout(function () { queued = 0; rest(); }, 60); };
    var watch = new MutationObserver(later);
    var pages = document.querySelectorAll('.screen');
    for (var p = 0; p < pages.length; p++) watch.observe(pages[p], { attributes: true, attributeFilter: ['class'] });
    watch.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    rest(); setTimeout(rest, 3600);
  }


  /* ---- phones: no text under 11px (the small mono labels are 8 to 10px on desktop) ---- */
  if (window.matchMedia && matchMedia('(max-width: 760px)').matches) {
    var TXT = 'span,small,em,b,i,p,h4,li,a,button,label,figcaption,td,th';
    var bump = function (root) {
      if (!root) return;
      var all = root.querySelectorAll(TXT);
      for (var i = 0; i < all.length; i++) {
        var e = all[i], own = false;
        for (var k = 0; k < e.childNodes.length; k++) if (e.childNodes[k].nodeType === 3 && e.childNodes[k].textContent.trim().length > 2) { own = true; break; }
        if (own && parseFloat(getComputedStyle(e).fontSize) < 11) e.style.fontSize = '11px';
      }
    };
    bump(document.body);
    if (window.TTE_APP) TTE_APP.onShow(function (id) { setTimeout(function () { bump(document.getElementById(id)); }, 150); });
  }

  /* ---- chapter wipe: five colour bars sweep across when the story changes chapter ---- */
  var GROUP = { hero: 'intro', choose: 'prologue', brief: 'prologue', w: 'prologue', b: 'prologue', c: 'prologue', f: 'prologue', e: 'prologue',
                m: 'prologue', g: 'prologue', t: 'prologue', sunset: 'prologue', flamingo: 'prologue', twist: 'people', evidence: 'numbers',
                charts: 'charts', browse: 'charts', voices: 'people', lab: 'fix', wins: 'fix', done: 'epilogue' };
  if (!reduce) {
    var wipe = document.createElement('div'); wipe.id = 'fxWipe'; wipe.setAttribute('aria-hidden', 'true');
    wipe.innerHTML = '<i style="--n:0"></i><i style="--n:1"></i><i style="--n:2"></i><i style="--n:3"></i><i style="--n:4"></i>';
    document.body.appendChild(wipe);
    var last = 'intro', busy = false;
    if (window.TTE_APP) TTE_APP.onShow(function (id) {
      var g = GROUP[id] || 'intro';
      if (g !== last && !busy) {
        busy = true; wipe.classList.remove('go'); void wipe.offsetWidth; wipe.classList.add('go');
        setTimeout(function () { wipe.classList.remove('go'); busy = false; }, 1300);
      }
      last = g;
    });

    /* ---- opening: the camera falls into the pupil, then the story begins ---- */
    var zooming = false, passThrough = false;
    document.addEventListener('click', function (e) {
      if (passThrough) return;
      if (zooming) { e.preventDefault(); e.stopPropagation(); return; }
      var b = e.target.closest && e.target.closest('#hero [data-go]'); if (!b) return;
      var heroEl = document.getElementById('hero'), iris = heroEl && heroEl.querySelector('.iris'), pupil = iris && iris.querySelector('.pupil');
      if (!heroEl || !heroEl.classList.contains('active') || !iris || !pupil || window.scrollY > 200) return;
      var r = pupil.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var R = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy)) + 60;
      e.preventDefault(); e.stopPropagation(); zooming = true; busy = true;
      var ov = document.createElement('div'); ov.id = 'pupilZoom'; ov.setAttribute('aria-hidden', 'true');
      ov.style.clipPath = 'circle(0px at ' + cx + 'px ' + cy + 'px)';
      document.body.appendChild(ov);
      var base = iris.style.transform, a = heroEl.querySelector('.hero-a');
      iris.style.transition = 'transform .95s cubic-bezier(.55,0,.25,1), opacity .95s';
      iris.style.transform = (base.replace(/\s*scale\([^)]*\)/, '') || 'translate(-50%,-50%)') + ' scale(7)';
      if (a) { a.style.transition = 'opacity .45s'; a.style.opacity = '0'; }
      void ov.offsetWidth;
      ov.style.transition = 'clip-path .95s cubic-bezier(.55,0,.25,1)';
      ov.style.clipPath = 'circle(' + R.toFixed(0) + 'px at ' + cx + 'px ' + cy + 'px)';
      setTimeout(function () {
        passThrough = true; try { b.click(); } finally { passThrough = false; }
        ov.style.transition = 'opacity .7s ease'; ov.style.opacity = '0';
        setTimeout(function () {
          if (ov.parentNode) ov.parentNode.removeChild(ov);
          iris.style.transition = ''; iris.style.transform = base; iris.style.opacity = '';
          if (a) { a.style.transition = ''; a.style.opacity = ''; }
          zooming = false; busy = false;
        }, 760);
      }, 1000);
    }, true);
  }
})();
