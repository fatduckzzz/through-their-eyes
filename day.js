/* day.js: the eight scenes played as one day.
   - between scenes your character walks to the next place while the clock runs (click, Enter or Esc skips)
   - your character stands beside every question, wearing the shirt you picked, seen through your eyes
   - what you did earlier comes back later
   - at sunset the day is read back to you
   Additive: it only listens to the page. ES5. With reduced motion there is no walk. */
(function () {
  'use strict';
  if (!window.TTE_APP) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STOPS = [
    { id: 'brief', time: '07:02', place: 'your bed', short: 'Bed' },
    { id: 'w', time: '07:15', place: 'the wardrobe', short: 'Wardrobe' },
    { id: 'b', time: '07:40', place: 'the kitchen', short: 'Kitchen' },
    { id: 'c', time: '08:25', place: 'the crossing', short: 'Crossing' },
    { id: 'f', time: '09:12', place: 'your desk', short: 'Desk' },
    { id: 'e', time: '09:48', place: 'the lift', short: 'Lift' },
    { id: 'm', time: '10:00', place: 'the meeting room', short: 'Meeting' },
    { id: 'g', time: '12:40', place: 'the shop', short: 'Shop' },
    { id: 't', time: '18:05', place: 'the platform', short: 'Platform' },
    { id: 'sunset', time: '19:30', place: 'home', short: 'Home' }
  ];
  var SCENES = ['w', 'b', 'c', 'f', 'e', 'm', 'g', 't'];
  var did = {};                       /* scene id -> { ok, pick, reply } : the first answer of each scene */
  var late = { f: 0 };

  function $(id) { return document.getElementById(id); }
  function indexOf(id) { for (var i = 0; i < STOPS.length; i++) if (STOPS[i].id === id) return i; return -1; }
  function mins(t) { var p = t.split(':'); return +p[0] * 60 + +p[1]; }
  function clock(m) { var h = Math.floor(m / 60), n = Math.round(m % 60); if (n === 60) { h++; n = 0; } return (h < 10 ? '0' : '') + h + ':' + (n < 10 ? '0' : '') + n; }

  /* ---------- the character ---------- */
  var SHIRTS = { grey: '#8d8f98', pink: '#b45aa0', navy: '#2e3f6e', pj: '#6d7fa8' };
  function shirtColour() { return SHIRTS[(did.w && did.w.pick) || 'pj']; }
  function figure(mood) {
    var mouth = 'M-5 -61 h10';       /* one calm face, whatever happened */
    return '<g class="me me-' + (mood || 'think') + '">' +
      '<ellipse cx="0" cy="2" rx="24" ry="4" fill="#000" opacity=".35"/>' +
      '<path class="leg leg-a" d="M-5 -24 L-7 0" stroke="#3b4256" stroke-width="9" stroke-linecap="round"/>' +
      '<path class="leg leg-b" d="M5 -24 L7 0" stroke="#4a5268" stroke-width="9" stroke-linecap="round"/>' +
      '<path class="arm arm-a" d="M-12 -46 L-20 -26" stroke="#d9a784" stroke-width="6" stroke-linecap="round"/>' +
      '<path class="shirt" d="M-15 -50 q15 -8 30 0 l3 28 q-18 6 -36 0z" fill="' + shirtColour() + '"/>' +
      '<path class="arm arm-b" d="M12 -46 L20 -26" stroke="#d9a784" stroke-width="6" stroke-linecap="round"/>' +
      '<circle cx="0" cy="-66" r="16" fill="#e8b996"/>' +
      '<path d="M-16 -68 q2 -20 20 -16 q14 2 12 18 q-8 -10 -18 -9 q-8 0 -14 7z" fill="#2a2023"/>' +
      '<circle cx="-5" cy="-68" r="1.8" fill="#2a2023"/><circle cx="6" cy="-68" r="1.8" fill="#2a2023"/>' +
      '<path d="' + mouth + '" fill="none" stroke="#6b3d33" stroke-width="2" stroke-linecap="round"/></g>';
  }

  /* ---------- beside every question ---------- */
  var THOUGHT = {
    w: ['“The grey one. Which is the grey one?”', '“Grey. I think. Let’s go.”', '“Hope that was grey.”'],
    b: ['“Ripe or not? Squeeze? Sniff? Guess?”', '“Lucky. It tastes right.”', '“Crunchy. Sour. Wrong one.”'],
    c: ['“What is that lamp telling me?”', '“Across. Just in time.”', '“I stood there while everyone else crossed.”'],
    f: ['“Which box is red? They all look like boxes.”', '“Fixed. Don’t ask me how.”', '“Wrong box. Again.”'],
    e: ['“Which button is lit up?”', '“Got it before the doors shut.”', '“Wrong floor.”'],
    m: ['“Green bar. Smile. Count the bars.”', '“Third one. I remembered the order.”', '“Everyone saw that.”'],
    g: ['“Red, she said. Loudest one?”', '“Red. I think the clerk saw me hesitate.”', '“That was not red, was it.”'],
    t: ['“Green line. Look for letters, shapes, anything.”', '“Home is this way.”', '“Why is this station unfamiliar?”']
  };
  function me(id) {
    var sc = $(id); if (!sc) return null;
    var el = sc.querySelector('.day-me'); if (el) return el;
    var panel = sc.querySelector('.panel'); if (!panel) return null;
    el = document.createElement('div'); el.className = 'day-me';
    el.innerHTML = '<svg class="simfx" viewBox="-30 -90 60 96" aria-hidden="true"></svg><p class="day-think"></p>';
    panel.insertBefore(el, panel.firstChild);
    return el;
  }
  function paintMe(id) {
    var el = me(id); if (!el) return;
    var d = did[id], mood = !d ? 'think' : d.ok ? 'good' : 'bad';
    el.querySelector('svg').innerHTML = figure(mood);
    el.querySelector('.day-think').textContent = THOUGHT[id][!d ? 0 : d.ok ? 1 : 2];
    el.className = 'day-me is-' + mood;
  }

  /* ---------- earlier choices come back ---------- */
  function carried(id) {
    if (id === 'b' && did.w) return did.w.pick === 'grey' ? 'Your flatmate looks up: “Smart. Very grey.”' : did.w.pick === 'pink' ? 'Your flatmate looks up at your shirt, smiles, and says nothing.' : 'Your flatmate looks up: “Navy? I thought you wanted grey.”';
    if (id === 'c' && did.b) return did.b.ok ? 'Breakfast went fine. You are still on time.' : 'That sour tomato is still with you as you hurry out.';
    if (id === 'f' && did.c) return did.c.ok ? 'You made the light, so you are at your desk on time.' : 'You missed the light. You slip in six minutes late, and the bounced report is already waiting.';
    if (id === 'e' && did.f && did.f.reply) return did.f.reply === 'truth' ? 'Mei, who knows now, holds the lift door for you.' : 'Mei heads up by the stairs. You didn’t tell her.';
    if (id === 'm' && did.e) return did.e.ok ? 'You walk in with two minutes to open your slides.' : 'The wrong floor cost you. You walk in as they sit down.';
    if (id === 'g' && did.m) return did.m.ok ? 'The meeting went well enough. Then your phone buzzes.' : 'You are still replaying that pause in the meeting when your phone buzzes.';
    if (id === 't' && did.g) return did.g.ok ? 'The red case is in your bag. One thing off the list.' : 'You have to swap that case tomorrow. Now, home.';
    return '';
  }
  function paintCarry(id) {
    var sc = $(id); if (!sc) return;
    var panel = sc.querySelector('.panel'), q = panel && panel.querySelector('.q'); if (!q) return;
    var el = panel.querySelector('.day-carry'), text = carried(id);
    if (!el) { el = document.createElement('p'); el.className = 'day-carry'; q.parentNode.insertBefore(el, q); }
    el.textContent = text; el.hidden = !text;
  }

  /* ---------- the day read back at sunset ---------- */
  var LINES = {
    w: function (d) { return d.pick === 'grey' ? 'Picked the grey shirt.' : d.pick === 'pink' ? 'Wore orchid pink, believing it was grey.' : 'Played safe with navy.'; },
    b: function (d) { return d.ok ? 'Ate the ripe tomato.' : 'Ate the unripe tomato.'; },
    c: function (d) { return d.ok ? 'Made the light.' : 'Waited out a green light and ran late.'; },
    f: function (d) { return (d.ok ? 'Found the flagged field' : 'Clicked the wrong field') + (d.reply === 'truth' ? ', and told Mei why.' : d.reply ? ', and laughed it off.' : '.'); },
    e: function (d) { return d.ok ? 'Read the right lift button.' : 'Took the wrong floor.'; },
    m: function (d) { return d.ok ? 'Pointed at Marketing from memory.' : 'Pointed at the wrong bar in your own talk.'; },
    g: function (d) { return d.ok ? 'Bought the red case.' : 'Bought a case that was not red.'; },
    t: function (d) { return d.ok ? 'Changed to the right line.' : 'Rode three stops the wrong way.'; }
  };
  function recap() {
    var wrap = document.querySelector('#sunset .wrap'), stats = $('dayStats'); if (!wrap || !stats) return;
    var el = $('dayRecap');
    if (!el) { el = document.createElement('ol'); el.id = 'dayRecap'; el.className = 'day-recap'; el.setAttribute('aria-label', 'Your day, read back'); stats.parentNode.insertBefore(el, stats); }
    var rows = SCENES.filter(function (id) { return did[id]; }).map(function (id) {
      var s = STOPS[indexOf(id)], d = did[id], time = id === 'f' && late.f ? clock(mins(s.time) + late.f) : s.time;
      return '<li class="' + (d.ok ? 'ok' : 'no') + '"><span class="t">' + time + '</span><span class="m" aria-hidden="true">' + (d.ok ? '✓' : '✕') + '</span><span class="w">' + LINES[id](d) + '<em>' + (d.ok ? ' (right)' : ' (wrong)') + '</em></span></li>';
    });
    el.innerHTML = rows.join(''); el.hidden = !rows.length;
    /* (the sentence below is written after this runs) */
    setTimeout(function () { stats.innerHTML = stats.innerHTML.replace(/<b>1<\/b> moments/, '<b>1</b> moment'); }, 0);
  }

  /* ---------- listen to the answers ---------- */
  SCENES.forEach(function (id) {
    var sc = $(id); if (!sc) return;
    [].forEach.call(sc.querySelectorAll('.choice, .field'), function (b) {
      b.addEventListener('click', function () {
        if (did[id]) return;
        var ok = id === 'w' ? b.getAttribute('data-k') === 'grey' : id === 'f' ? b.classList.contains('err') : b.getAttribute('data-correct') === '1';
        did[id] = { ok: ok, pick: b.getAttribute('data-k') || b.getAttribute('data-name') || null };
        if (id === 'c') late.f = ok ? 0 : 6;
        /* if you told Mei, she helps, but only once you have chosen (app.js has just written the feedback) */
        if (id === 'g' && did.f && did.f.reply === 'truth') $('fb-g').insertAdjacentHTML('beforeend', ' <em>Mei’s next text lands a second later: “It’s the middle one, by the way.”</em>');
        paintMe(id);
      });
    });
  });
  [].forEach.call(document.querySelectorAll('#rep-f button'), function (b) {
    b.addEventListener('click', function () { if (did.f) did.f.reply = b.getAttribute('data-r'); });
  });

  /* ---------- the walk between places ---------- */
  var walk = null, anim = 0, current = (document.querySelector('.screen.active') || {}).id || 'hero';
  function skyline(n, y, h, fill, seed) {
    var out = '', x = 0, i = 0;
    while (x < n) { var w = 46 + ((i * seed) % 41), hh = h * (0.45 + ((i * 7 * seed) % 55) / 100); out += '<rect x="' + x + '" y="' + (y - hh) + '" width="' + w + '" height="' + hh + '" fill="' + fill + '"/>'; x += w + 8; i++; }
    return out;
  }
  function sky(m) { return m < 9 * 60 ? ['#2b3557', '#d99a7a'] : m < 15 * 60 ? ['#2f5d93', '#a9c8e6'] : ['#2a2150', '#e0785a']; }
  var PROP = {
    w: '<rect x="-34" y="-112" width="68" height="112" rx="4" fill="#5a4636"/><line x1="0" y1="-112" x2="0" y2="0" stroke="#2c211a" stroke-width="3"/><circle cx="-7" cy="-56" r="3" fill="#d8c9a8"/><circle cx="7" cy="-56" r="3" fill="#d8c9a8"/>',
    b: '<rect x="-46" y="-48" width="92" height="48" fill="#7a6a52"/><rect x="-52" y="-56" width="104" height="10" rx="3" fill="#b5a78e"/><circle cx="-18" cy="-68" r="12" fill="#e23b2e"/><circle cx="14" cy="-68" r="12" fill="#6fae3e"/>',
    c: '<rect x="-5" y="-88" width="10" height="88" fill="#15161a"/><rect x="-17" y="-150" width="34" height="68" rx="7" fill="#15161a"/><circle cx="0" cy="-134" r="9" fill="#5a1d16"/><circle cx="0" cy="-116" r="9" fill="#5a5216"/><circle cx="0" cy="-98" r="9" fill="#3fae57"/>',
    f: '<rect x="-52" y="-46" width="104" height="8" fill="#6e6258"/><rect x="-46" y="-38" width="6" height="38" fill="#4d443d"/><rect x="40" y="-38" width="6" height="38" fill="#4d443d"/><rect x="-24" y="-96" width="48" height="36" rx="3" fill="#20222c"/><rect x="-16" y="-88" width="32" height="6" fill="#e23b2e"/><rect x="-16" y="-76" width="32" height="6" fill="#3fae57"/><rect x="-4" y="-60" width="8" height="14" fill="#20222c"/>',
    e: '<rect x="-42" y="-116" width="84" height="116" fill="#3a3c48"/><rect x="-34" y="-106" width="33" height="106" fill="#8b8f9c"/><rect x="1" y="-106" width="33" height="106" fill="#7e8290"/><circle cx="54" cy="-62" r="6" fill="#ffb24a"/>',
    m: '<rect x="-60" y="-132" width="120" height="82" rx="4" fill="#e9e5da"/><rect x="-44" y="-100" width="14" height="40" fill="#e23b2e"/><rect x="-22" y="-86" width="14" height="26" fill="#f4b400"/><rect x="0" y="-110" width="14" height="50" fill="#6fae3e"/><rect x="22" y="-80" width="14" height="20" fill="#3a86ff"/><rect x="-3" y="-50" width="6" height="50" fill="#55555f"/>',
    g: '<rect x="-60" y="-122" width="120" height="122" fill="#4a3f56"/><path d="M-66 -122 h132 l-8 22 h-116z" fill="#c9566b"/><rect x="-44" y="-84" width="24" height="40" rx="4" fill="#2f5d2f"/><rect x="-12" y="-84" width="24" height="40" rx="4" fill="#b23227"/><rect x="20" y="-84" width="24" height="40" rx="4" fill="#5a3b22"/>',
    t: '<rect x="-62" y="-96" width="124" height="70" rx="12" fill="#2c3040"/><rect x="-48" y="-82" width="26" height="22" rx="3" fill="#9fd6ff"/><rect x="-13" y="-82" width="26" height="22" rx="3" fill="#9fd6ff"/><rect x="22" y="-82" width="26" height="22" rx="3" fill="#9fd6ff"/><rect x="-62" y="-42" width="124" height="7" fill="#22c55e"/><circle cx="-36" cy="-18" r="9" fill="#15161a"/><circle cx="36" cy="-18" r="9" fill="#15161a"/>',
    sunset: '<path d="M-52 -66 L0 -112 L52 -66z" fill="#6b4a52"/><rect x="-42" y="-68" width="84" height="68" fill="#a98a78"/><rect x="-12" y="-40" width="24" height="40" fill="#3d2d33"/><rect x="18" y="-56" width="16" height="16" fill="#ffd98a"/>'
  };
  function endWalk() {
    if (!walk) return;
    cancelAnimationFrame(anim);
    walk.parentNode.removeChild(walk); walk = null;
    document.removeEventListener('keydown', onKey, true);
    var act = document.querySelector('.screen.active'); if (!act) return;
    /* the scene's own animations start again once it can be seen */
    [].forEach.call(act.querySelectorAll('svg'), function (s) { try { if (s.setCurrentTime) s.setCurrentTime(0); } catch (e) {} });
    var focus = act.querySelector('h2'); if (focus) { focus.setAttribute('tabindex', '-1'); try { focus.focus({ preventScroll: true }); } catch (e) {} }
  }
  function onKey(e) { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); endWalk(); } }
  function startWalk(i) {
    endWalk();
    var from = STOPS[i - 1], to = STOPS[i], t0 = mins(from.time), t1 = mins(to.time) + (to.id === 'f' ? late.f : 0), col = sky(t1);
    walk = document.createElement('div'); walk.id = 'dayWalk';
    walk.setAttribute('role', 'dialog'); walk.setAttribute('aria-label', 'Walking from ' + from.place + ' to ' + to.place);
    walk.innerHTML = '<div class="dw-card"><div class="dw-clock" aria-hidden="true">' + clock(t0) + '</div><p class="dw-cap">Off to ' + to.place + '…</p>' +
      '<svg class="dw-scene simfx" viewBox="0 0 700 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<defs><linearGradient id="dwsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + col[0] + '"/><stop offset="1" stop-color="' + col[1] + '"/></linearGradient></defs>' +
      '<rect width="700" height="260" fill="url(#dwsky)"/>' +
      '<circle cx="' + (80 + 540 * (t1 - 420) / (1170 - 420)) + '" cy="' + (46 + Math.abs(t1 - 780) / 9) + '" r="22" fill="#ffe08a"/>' +
      '<g class="dw-far" opacity=".55">' + skyline(1500, 206, 110, '#2b2c44', 13) + '</g>' +
      '<g class="dw-near">' + skyline(1800, 214, 62, '#1d1e30', 29) + '</g>' +
      '<rect y="212" width="700" height="48" fill="#25242c"/><line class="dw-road" x1="0" y1="238" x2="760" y2="238" stroke="#cfcabd" stroke-width="5" stroke-dasharray="30 26" opacity=".45"/>' +
      '<g class="dw-prop" transform="translate(800 214)">' + (PROP[to.id] || '') + '</g>' +
      '<g class="dw-me" transform="translate(230 226) scale(1.25)">' + figure('walk') + '</g></svg>' +
      '<ol class="dw-route" aria-hidden="true">' + STOPS.map(function (s, n) { return '<li class="' + (n < i ? 'done' : n === i ? 'next' : '') + '"><i></i><span>' + s.short + '</span></li>'; }).join('') + '</ol>' +
      '<button type="button" class="btn ghost dw-skip">Skip ›</button></div>';
    document.body.appendChild(walk);
    walk.addEventListener('click', endWalk);
    document.addEventListener('keydown', onKey, true);
    try { walk.querySelector('.dw-skip').focus({ preventScroll: true }); } catch (e) {}
    var face = walk.querySelector('.dw-clock'), prop = walk.querySelector('.dw-prop'), start = null, WALK = 2300, HOLD = 450, mine = walk;
    function step(now) {
      if (walk !== mine) return;
      if (start === null) start = now;
      var p = Math.min(1, (now - start) / WALK), ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      face.textContent = clock(t0 + (t1 - t0) * ease);
      prop.setAttribute('transform', 'translate(' + (800 - 450 * ease) + ' 214)');
      if (p >= 1) mine.classList.add('arrived');
      if (now - start >= WALK + HOLD) { endWalk(); return; }
      anim = requestAnimationFrame(step);
    }
    anim = requestAnimationFrame(step);
  }

  TTE_APP.onShow(function (id) {
    var was = current; current = id;
    var i = indexOf(id);
    if (SCENES.indexOf(id) >= 0) { paintMe(id); paintCarry(id); }
    if (id === 'f' && late.f) { var c = $('hudClock'); if (c) c.textContent = clock(mins('09:12') + late.f); }
    if (id === 'sunset') recap();
    if (!reduce && i > 0 && was === STOPS[i - 1].id) startWalk(i); else endWalk();
  });
})();
