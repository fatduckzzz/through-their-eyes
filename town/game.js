/* Through Their Eyes: the day, walked freely. The story site's town/ folder is a copy of this.
   Scene pictures and wording come from the story site through art.js. ES5. */
(function () {
  'use strict';
  var ART = window.FREE_ART, T = ART.text, NS = 'http://www.w3.org/2000/svg';
  var W = 1600, H = 1080, R = 12, SPEED = 230, CELL = 20;
  var SIZE = 0.72;                    /* everyone is drawn the same size */
  var SCENES = ['w', 'b', 'c', 'f', 'g', 'e', 'm', 't'];
  /* the clock belongs to the story, not to how much you walk: each step has its time */
  var SCHEDULE = { w: 435, b: 460, c: 505, f: 552, g: 760, e: 888, m: 900, t: 1085 }, MEETING_OVER = 940, HOME_TIME = 1170;
  var TASK = {
    w: { name: 'Get dressed', where: 'Home', open: 'Open the wardrobe' },
    b: { name: 'Eat something', where: 'Home', open: 'Look at the tomatoes' },
    c: { name: 'Cross the road', where: 'Crossing', open: 'Read the signal' },
    f: { name: 'Fix the expense report', where: 'Your desk', open: 'Sit down at your desk' },
    e: { name: 'Take the lift', where: 'Lift', open: 'Call the lift' },
    m: { name: 'Present at three', where: 'Meeting room', open: 'Start your talk' },
    g: { name: 'Buy the red case', where: 'Shop', open: 'Look at the cases' },
    t: { name: 'Get to dinner', where: 'Platform', open: 'Check the line map' }
  };
  var SPOT = {
    w: [[190, 168]], b: [[438, 166]], c: [[660, 450], [660, 612]], f: [[214, 912]], e: [[528, 895]],
    m: [[690, 792]], g: [[1210, 192]], t: [[1320, 928]]
  };
  var SHIRTS = { grey: '#8d8f98', pink: '#b45aa0', navy: '#2e3f6e', pj: '#6d7fa8' };
  var THOUGHT = {
    w: ['“Grey. I think. Let’s go.”', '“Hope that was grey.”'], b: ['“Lucky. It tastes right.”', '“Crunchy. Sour. Wrong one.”'],
    c: ['“Across. Just in time.”', '“I stood there until the light was gone.”'], f: ['“Fixed. Don’t ask me how.”', '“Wrong box. Again.”'],
    e: ['“Twelve. This is me.”', '“Not my floor. Find the stairs.”'], m: ['“Third one. I remembered the order.”', '“Everyone saw that.”'],
    g: ['“Red. I think the clerk saw me hesitate.”', '“That was not red, was it.”'], t: ['“Right train. Dinner it is.”', '“Why is this station unfamiliar?”']
  };
  function thought(id, d) {
    if (id === 'w' && d.pick === 'navy') return '“Navy it is. Safer than guessing.”';
    if (id === 'e' && !d.ok) return d.pick === '15' ? '“Too high. Back down by the stairs.”' : '“Too low. Up the stairs, then.”';
    return THOUGHT[id][d.ok ? 0 : 1];
  }

  function $(id) { return document.getElementById(id); }
  function clockText(m) { var n = Math.floor(m + 0.001), h = Math.floor(n / 60), s = n % 60; return (h < 10 ? '0' : '') + h + ':' + (s < 10 ? '0' : '') + s; }

  /* ---------- colour vision: the same matrices the story uses, in linear RGB ---------- */
  var MATRIX = {};
  ART.filters.replace(/<filter id="f-([a-z]+)"[\s\S]*?values="([^"]+)"/g, function (m, k, v) { var a = v.trim().split(/\s+/).map(Number); MATRIX[k] = [a[0], a[1], a[2], a[5], a[6], a[7], a[10], a[11], a[12]]; return m; });
  function lin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function gam(c) { c = Math.min(1, Math.max(0, c)); return Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055)); }
  var cache = {};
  var both = null;                  /* set while the town is shown both ways at the end */
  var CALM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var SOUND = window.SOUND;
  function sim(hex, type) {
    var key = type + hex; if (cache[key]) return cache[key];
    var m = MATRIX[type]; if (!m) return hex;
    var h = hex.slice(1); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var r = lin(parseInt(h.slice(0, 2), 16)), g = lin(parseInt(h.slice(2, 4), 16)), b = lin(parseInt(h.slice(4, 6), 16));
    var out = '#' + [gam(m[0] * r + m[1] * g + m[2] * b), gam(m[3] * r + m[4] * g + m[5] * b), gam(m[6] * r + m[7] * g + m[8] * b)].map(function (v) { return (v < 16 ? '0' : '') + v.toString(16); }).join('');
    return (cache[key] = out);
  }
  function seen(markup) { var type = S.eyes && !both ? 'normal' : S.type; return type === 'normal' ? markup : markup.replace(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])/g, function (m) { return sim(m, type); }); }

  /* ---------- state ---------- */
  var S;
  function fresh(type, hidden) {
    return { type: type, hidden: hidden, eyes: false, clock: 422, x: 190, y: 318, face: 1, did: {}, order: [], friction: 0, right: 0, guesses: 0, walked: 0, glide: null, left: false, say: '', sayUntil: 0, path: null };
  }

  /* ---------- walls ---------- */
  var WALLS = [
    /* home */ [60, 80, 460, 14], [60, 80, 14, 320], [506, 80, 14, 320], [60, 386, 190, 14], [340, 386, 180, 14], [292, 80, 10, 140],
    [80, 252, 70, 120], [150, 94, 80, 46], [368, 94, 128, 44], [398, 262, 76, 44],
    /* park */ [586, 96, 44, 44], [896, 110, 44, 44], [600, 300, 44, 44], [930, 306, 44, 44], [718, 176, 132, 80],
    /* shop */ [1040, 100, 340, 14], [1040, 100, 14, 300], [1366, 100, 14, 300], [1040, 386, 130, 14], [1260, 386, 120, 14], [1082, 114, 258, 42], [1290, 286, 62, 44], [1058, 200, 50, 150],
    /* road */ [0, 474, 600, 112], [720, 474, 880, 112],
    /* office */ [60, 690, 160, 14], [320, 690, 500, 14], [60, 690, 14, 350], [60, 1026, 760, 14], [806, 690, 14, 350], [560, 690, 14, 162], [560, 940, 14, 100],
    [168, 940, 96, 44], [334, 940, 96, 44], [168, 780, 96, 40], [334, 780, 96, 40], [622, 704, 140, 30], [642, 850, 100, 120], [466, 704, 30, 52],
    /* station */ [1080, 962, 480, 90], [1316, 724, 150, 40], [1440, 820, 60, 22], [1274, 696, 232, 24]
  ];
  var GATES = {
    door: { rect: [250, 386, 90, 14], on: function () { return !S.did.b; }, say: function () { return S.did.w ? 'Eat something before you head out.' : 'You’re still in your pyjamas. The wardrobe first.'; } },
    road: { rect: [600, 522, 120, 16], on: function () { return !S.did.c; }, say: function () { return 'Check the signal at the kerb before you cross.'; } },
    lift: { rect: [560, 852, 14, 88], on: function () { return !S.did.e; }, say: function () { return step() === 'e' ? 'The lift doors are shut. Call the lift.' : why('e'); } }
  };

  /* ---------- the order of the day, and the unseen path for each step ----------
     Only the current step can be done. For each step you can walk inside these areas; nothing marks their edges,
     your character just says why not. */
  function step() { for (var i = 0; i < SCENES.length; i++) if (!S.did[SCENES[i]]) return SCENES[i]; return null; }
  var AREA = {
    bed: [74, 94, 226, 292], home: [74, 94, 432, 292], door: [250, 370, 90, 50], paveHome: [250, 400, 490, 70], crossing: [600, 440, 120, 182],
    paveSouth: [220, 590, 520, 64], officeWay: [220, 640, 100, 66], office: [74, 704, 486, 322], lift: [548, 852, 40, 88], meeting: [574, 704, 232, 322],
    paveShop: [600, 400, 660, 70], shopWay: [1170, 370, 90, 40], shop: [1054, 114, 312, 276], paveEast: [600, 590, 600, 64], stationWay: [1080, 640, 120, 70], station: [1080, 700, 480, 262]
  };
  var LEG = {
    w: ['bed'],
    b: ['home'],
    c: ['home', 'door', 'paveHome', 'crossing'],
    f: ['crossing', 'paveSouth', 'officeWay', 'office'],
    g: ['office', 'officeWay', 'paveSouth', 'crossing', 'paveShop', 'shopWay', 'shop'],
    e: ['office'],
    m: ['meeting'],
    t: ['meeting', 'lift', 'office', 'officeWay', 'paveSouth', 'paveEast', 'stationWay', 'station']
  };
  var NUDGE = {
    w: '“Not like this. Wardrobe first.”', b: '“Breakfast first. The kitchen.”', c: '“The crossing first. I’m cutting it fine.”',
    f: '“Not now. My desk, and that report.”', g: '“Not that way. Mei’s errand: the shop.”', e: '“The lift first. The meeting’s upstairs.”',
    m: '“Not now. They’re waiting for my slides.”', t: '“Dinner’s across town. To the platform.”'
  };
  function onPath(x, y) {
    var now = step(); if (!now) return true;
    return LEG[now].some(function (k) { var a = AREA[k]; return x >= a[0] && x <= a[0] + a[2] && y >= a[1] && y <= a[1] + a[3]; });
  }
  function nudge() { var now = step(); if (!now) return; S.say = NUDGE[now]; S.sayUntil = Date.now() + 2600; }
  function hit(x, y, rc) { var nx = Math.max(rc[0], Math.min(x, rc[0] + rc[2])), ny = Math.max(rc[1], Math.min(y, rc[1] + rc[3])); return (x - nx) * (x - nx) + (y - ny) * (y - ny) < R * R; }
  function blocker(x, y, ignoreGates) {
    if (x < R || y < R + 20 || x > W - R || y > H - R) return 'edge';
    for (var i = 0; i < WALLS.length; i++) if (hit(x, y, WALLS[i])) return 'wall';
    if (!ignoreGates) {
      for (var k in GATES) if (GATES[k].on() && hit(x, y, GATES[k].rect)) return k;
      if (!onPath(x, y) && onPath(S.x, S.y)) return 'stray';
    }
    return null;
  }

  /* ---------- finding a way (for click-to-walk) ---------- */
  function route(x0, y0, x1, y1) {
    var cols = Math.ceil(W / CELL), rows = Math.ceil(H / CELL);
    function free(c, r) { return c >= 0 && r >= 0 && c < cols && r < rows && !blocker(c * CELL + CELL / 2, r * CELL + CELL / 2, true) && onPath(c * CELL + CELL / 2, r * CELL + CELL / 2); }
    var sc = Math.floor(x0 / CELL), sr = Math.floor(y0 / CELL), gc = Math.floor(x1 / CELL), gr = Math.floor(y1 / CELL);
    var open = [[sc, sr, 0, 0]], came = {}, cost = {}, best = sr * cols + sc, bestH = 1e9; cost[best] = 0;
    function h(c, r) { return Math.hypot(c - gc, r - gr); }
    while (open.length) {
      var at = 0, i; for (i = 1; i < open.length; i++) if (open[i][3] < open[at][3]) at = i;
      var n = open.splice(at, 1)[0], id = n[1] * cols + n[0], hh = h(n[0], n[1]);
      if (hh < bestH) { bestH = hh; best = id; }
      if (n[0] === gc && n[1] === gr) break;
      for (var dc = -1; dc <= 1; dc++) for (var dr = -1; dr <= 1; dr++) {
        if (!dc && !dr) continue;
        var c = n[0] + dc, r = n[1] + dr;
        if (!free(c, r) || (dc && dr && (!free(n[0] + dc, n[1]) || !free(n[0], n[1] + dr)))) continue;
        var nid = r * cols + c, g = n[2] + (dc && dr ? 1.414 : 1);
        if (cost[nid] === undefined || g < cost[nid]) { cost[nid] = g; came[nid] = id; open.push([c, r, g, g + h(c, r)]); }
      }
    }
    var out = [], cur = best;
    while (cur !== undefined && cur !== sr * cols + sc) { out.unshift([(cur % cols) * CELL + CELL / 2, Math.floor(cur / cols) * CELL + CELL / 2]); cur = came[cur]; }
    if (cur !== undefined && bestH === 0 && !blocker(x1, y1, true)) out.push([x1, y1]);
    return out;
  }

  /* ---------- the town, the people and the markers are drawn in town.js ---------- */
  var TOWN = window.TOWN, r = TOWN.rect, c = TOWN.circle;
  function shirtNow() { return SHIRTS[(S.did.w && S.did.w.pick) || 'pj']; }
  var YOU = { bag: true };
  var MEI = { style: 1, hair: '#201a24', skin: '#f4caa6' };
  var WALKERS = [
    { x: 120, y: 436, v: 46, c: '#c0504a', who: { style: 2, hair: '#6b3f22' } }, { x: 900, y: 440, v: -38, c: '#6f9f52', who: { style: 1, hair: '#201a24', skin: '#c98f69' } },
    { x: 380, y: 636, v: 52, c: '#c99a35', who: { hair: '#8a8f9c', skin: '#f6d3b6' } }, { x: 1250, y: 642, v: -44, c: '#7a62a8', who: { style: 2, hair: '#241c1c', skin: '#a8714f', bag: true } }];
  var CARS = [{ x: 60, y: 498, v: 150, c: '#d0473c' }, { x: 900, y: 498, v: 150, c: '#3c9a52' }, { x: 1300, y: 562, v: -130, c: '#3f84e0' }, { x: 300, y: 562, v: -130, c: '#dfa93c' }];

  /* ---------- the light of the day: warm early, gold late, lamps at night ---------- */
  function ramp(m, a, b) { return Math.max(0, Math.min(1, (m - a) / (b - a))); }
  function daylight(m) {
    return { warm: 0.34 * Math.max(1 - ramp(m, 430, 545), ramp(m, 940, 1050) * (1 - ramp(m, 1085, 1150))), night: 0.66 * ramp(m, 1060, 1135), lamps: ramp(m, 1035, 1095) };
  }
  function sky() {
    var o = '<defs><radialGradient id="tcloud"><stop offset="0" stop-color="#101c30" stop-opacity=".2"/><stop offset="1" stop-color="#101c30" stop-opacity="0"/></radialGradient></defs>';
    [[150, 330, 150, 95, 0], [620, 250, 120, 130, -60], [930, 380, 170, 160, -25]].forEach(function (k) {
      o += '<g><ellipse cx="0" cy="' + k[0] + '" rx="' + k[1] + '" ry="' + k[2] + '" fill="url(#tcloud)"/><animateTransform attributeName="transform" type="translate" values="-420 0; 2050 240" dur="' + k[3] + 's" begin="' + k[4] + 's" repeatCount="indefinite"/></g>';
    });
    [['#ffd23f', 'M730 300q40 -55 90 -12t80 26q-60 44 -170 -14', 13], ['#ff8fb6', 'M900 190q-40 50 -10 110t60 20q10 -80 -50 -130', 17], ['#b9a0ff', 'M960 800q-60 -50 -90 30t60 90q80 -40 30 -120', 15]].forEach(function (k) {
      o += '<g><path d="M0 0q-9 -10 -10 -1q1 8 10 1q9 7 10 -1q-1 -9 -10 1z" fill="' + k[0] + '"><animateTransform attributeName="transform" type="scale" values="1 1;.35 1;1 1" dur=".34s" repeatCount="indefinite"/></path><animateMotion dur="' + k[2] + 's" repeatCount="indefinite" path="' + k[1] + '"/></g>';
    });
    /* now and then a few birds go over, each with its shadow */
    [[0, 0, 0], [34, 22, -0.25], [-30, 30, -0.5], [8, 52, -0.15]].forEach(function (k) {
      var wing = function (col, op) { return '<path d="M-11 0Q-5 -7 0 0Q5 -7 11 0" fill="none" stroke="' + col + '" stroke-width="3" stroke-linecap="round" opacity="' + op + '"><animate attributeName="d" dur=".5s" begin="' + k[2] + 's" repeatCount="indefinite" values="M-11 0Q-5 -7 0 0Q5 -7 11 0;M-11 -3Q-5 3 0 0Q5 3 11 -3;M-11 0Q-5 -7 0 0Q5 -7 11 0"/></path>'; };
      o += '<g><g transform="translate(' + k[0] + ' ' + k[1] + ')">' + wing('#22242e', .9) + '<g transform="translate(46 70)">' + wing('#0d1a12', .2) + '</g></g><animateTransform attributeName="transform" type="translate" values="-500 640; 2200 40; 2200 40" keyTimes="0;.42;1" dur="31s" begin="-3s" repeatCount="indefinite"/></g>';
    });
    return o + '<rect id="warm" x="-1200" y="-800" width="4000" height="2700" fill="#ffa052" opacity="0" style="mix-blend-mode:multiply"/><rect id="night" x="-1200" y="-800" width="4000" height="2700" fill="#454c9e" opacity="0" style="mix-blend-mode:multiply"/>';
  }

  /* ---------- the live layer ---------- */
  var svg, base, live, air, glow, top, view = { x: 0, y: 0, w: 900, h: 600, snap: true };
  /* the page is only touched when something is really different */
  function put(el, name, v) { var k = '_a_' + name; if (el[k] !== v) { el[k] = v; el.setAttribute(name, v); } }
  function write(el, v) { v = String(v); if (el._text !== v) { el._text = v; el.textContent = v; } }
  function css(el, name, v) { var k = '_s_' + name; if (el[k] !== v) { el[k] = v; el.style[name] = v; } }
  function show(el, on) { if (el.hidden === on) el.hidden = !on; }
  function fill(el, key, art, paint) { if (el._key !== key) { el._key = key; el._parts = null; el._pose = null; var m = art ? art() : key; el.innerHTML = paint ? paint(m) : m; } }
  /* the size of the picture and of the boxes over it, read again only after they change */
  var size = { w: 0, h: 0, todo: 0, bar: 0, stale: true };
  function remeasure() { size.stale = true; }
  function measure() {
    var b = $('stage').getBoundingClientRect(); size.w = b.width; size.h = b.height; size.todo = $('todo').offsetWidth; size.bar = $('revealBar').offsetHeight;
    size.stale = !window.ResizeObserver || !b.width;
  }
  function paintTown() { dropPictures(); base.innerHTML = seen(TOWN.town('t')); air.innerHTML = seen(sky()); air._calm = false; glow.textContent = ''; light(); }
  function shownTime() { return S.lightAt === undefined || S.lightAt === null ? S.clock : S.lightAt; }
  function light() {
    var d = daylight(shownTime()), lit = d.lamps > 0.005;
    /* lamps and fireflies exist only once it is getting dark: by day they would be animating unseen */
    if (lit && !glow.firstChild) glow.innerHTML = seen(TOWN.lights('tl')); else if (!lit && glow.firstChild) glow.textContent = '';
    [[$('warm'), d.warm], [$('night'), d.night], [glow, d.lamps]].forEach(function (k) { put(k[0], 'opacity', k[1].toFixed(3)); css(k[0], 'display', k[1] > 0.005 ? '' : 'none'); });
  }
  function available(id) { return id === step(); }
  function why(id) { var now = step(); return now && id !== now ? 'First: ' + TASK[now].name.toLowerCase() + '.' : ''; }
  function nearestSpot(id) { var a = SPOT[id], best = a[0], i; for (i = 1; i < a.length; i++) if (Math.hypot(a[i][0] - S.x, a[i][1] - S.y) < Math.hypot(best[0] - S.x, best[1] - S.y)) best = a[i]; return best; }
  function nearby() {
    for (var i = 0; i < SCENES.length; i++) { var id = SCENES[i]; if (S.did[id]) continue; var p = nearestSpot(id); if (Math.hypot(p[0] - S.x, p[1] - S.y) < 46) return id; }
    return null;
  }

  var toastTimer = 0;
  function toast(text) { var el = $('toast'); if (!text) return; el.textContent = text; el.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('on'); }, 3200); }

  function hud() {
    write($('clock'), clockText(S.glide ? shownTime() : S.clock));
    write($('friction'), S.friction);
    write($('vision'), both ? 'both, side by side' : S.eyes ? 'typical vision' : S.hidden ? '??? (a secret till tonight)' : T['t.' + S.type + '.name']);
    css($('sun'), 'left', (100 * ramp(shownTime(), 420, 1170)).toFixed(1) + '%');
    if (air.firstChild) light();
  }
  function todo() {
    var now = step();
    $('tasks').innerHTML = SCENES.filter(function (id) { return !(id === 'g' && !S.did.f); }).map(function (id) {
      var d = S.did[id];
      return '<li><button type="button" data-task="' + id + '"' + (d ? ' disabled' : '') + ' class="' + (d ? (d.ok ? 'ok' : 'no') : id === now ? 'next' : 'later') + '"><i aria-hidden="true">' + (d ? (d.ok ? '✓' : '✕') : '<svg viewBox="-15 -15 30 30">' + TOWN.icon(id) + '</svg>') + '</i><span>' + TASK[id].name + '<small>' + (d ? d.at : TASK[id].where) + '</small></span></button></li>';
    }).join('');
    $('todoToggle').textContent = 'Today · ' + SCENES.filter(function (id) { return S.did[id]; }).length + '/8';
  }

  /* ---------- the camera: follows you (far = 0), or stands back to hold the whole town (far = 1) ---------- */
  var cam = { far: 0, from: 0, to: 0, t: 1, dur: 1 };
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2; }
  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  function camTo(to, dur) { cam.from = cam.far; cam.to = to; cam.dur = dur || 1; cam.t = dur ? 0 : 1; if (!dur) cam.far = to; }
  function wholeTown(bw, bh) {
    var s, x, y;
    if (!both) { s = Math.min(bw / W, bh / H); return { x: (W - bw / s) / 2, y: (H - bh / s) / 2, w: bw / s }; }
    /* room for the panel: beside the town on a wide screen, under it otherwise */
    var bar = $('revealBar'), beside = Math.min((bw - 340) / W, bh / H), wide = beside >= Math.min(bw / W, (bh - 190) / H);
    bar.classList.toggle('side', wide);
    if (wide) { s = beside; x = -((bw - 340) / s - W) / 2; y = -(bh / s - H) / 2; }
    else { var room = bh - size.bar - 18; s = Math.min(bw / W, room / H); x = -(bw / s - W) / 2; y = -(room / s - H) / 2; }
    return { x: x, y: y, w: bw / s };
  }

  /* ---------- the end: the day winds back to daylight, then colour sweeps out from where you stand ---------- */
  var truth, truthBase, truthLive, waveDisc, waveRest, mineRect, dragging = false;
  /* once the line is up, each half only draws its own side */
  function halve(on) { [base, live].forEach(function (g) { if (on) put(g, 'clip-path', 'url(#mine)'); else { g.removeAttribute('clip-path'); g['_a_clip-path'] = null; } }); }
  var PULL = 1.9, SWEEP = 4.6, SETTLE = 5.9;
  function startReveal() {
    S.eyes = true; S.glide = null; S.lightAt = null; quietClock(); $('sunsetArt').classList.remove('sim');
    both = { t: CALM ? SETTLE : 0, split: CALM ? 0.5 : 0, from: S.clock, touched: false, sounded: false, walked: false };
    paused = true; keys = {}; S.say = ''; S.path = null; S.pathTask = null;
    var note = (S.hidden ? 'All day you were seeing through ' + T['t.' + S.type + '.name'] + ', and nobody told you. ' : '') + 'This is what everyone around you saw: the same shirt, the same chart, the same sky.';
    $('reveal').textContent = note; $('reveal').hidden = false; $('revealText').textContent = note;
    var again = $('end').querySelector('[data-do="eyes"]'); again.textContent = '✦ Walk the town again';
    again.classList.add('ghost');
    if (EMBED) { $('end').querySelector('[data-do="data"]').hidden = false; $('revealBar').querySelector('[data-do="back"]').classList.add('ghost'); }
    $('end').hidden = true; document.body.classList.add('revealing');
    dropPictures(); truthBase.innerHTML = TOWN.town('r');
    var bar = $('revealBar'); bar.hidden = false; bar.classList.toggle('waiting', !CALM); $('split').value = 50;
    paintTown(); hud(); camTo(1, CALM ? 0 : PULL);
    /* the sky keeps only its tint here: clouds, birds and butterflies sit over both halves and would belong to neither */
    [].slice.call(air.children).forEach(function (n) { if (n.tagName === 'g') air.removeChild(n); });
    if (CALM) S.lightAt = 720;
  }
  function stopReveal() {
    if (!both) return;
    both = null; dragging = false; keys = {}; S.path = null; S.lightAt = null; document.body.classList.remove('revealing'); $('revealBar').hidden = true;
    halve(false); truthBase.innerHTML = ''; truthLive.innerHTML = ''; put(waveDisc, 'r', 0); put(waveRest, 'width', 0);
    camTo(0, 0); view.snap = true; paintTown(); hud();
  }
  function stepReveal(dt) {
    var t = (both.t += dt);
    S.lightAt = both.from + (720 - both.from) * ease(clamp(t / PULL)); hud();
    if (!both.sounded && t >= PULL) { both.sounded = true; SOUND.wave(); }
    if (t >= SWEEP) {
      $('revealBar').classList.remove('waiting');
      if (!both.touched) { both.split = 0.5 * ease(clamp((t - SWEEP) / (SETTLE - SWEEP))); $('split').value = Math.round(both.split * 100); }
    }
  }
  /* what is shown in true colours: a growing disc, then everything right of the divider */
  function drawReveal(scale, m) {
    var t = both.t, ui = '', goalRing = '', you = '', bob = 0;
    if (t < SWEEP) {
      var cx = S.x, cy = S.y - 30, far = Math.max(Math.hypot(cx - view.x, cy - view.y), Math.hypot(cx - view.x - view.w, cy - view.y), Math.hypot(cx - view.x, cy - view.y - view.h), Math.hypot(cx - view.x - view.w, cy - view.y - view.h));
      var k = clamp((t - PULL) / (SWEEP - PULL)), rad = far * (1 - Math.cos(Math.PI * k)) / 2;
      put(waveDisc, 'cx', cx); put(waveDisc, 'cy', cy); put(waveDisc, 'r', rad.toFixed(1)); put(waveRest, 'width', 0);
      if (rad > 1) ui = '<circle cx="' + cx + '" cy="' + cy + '" r="' + rad.toFixed(1) + '" fill="none" stroke="#fff7e6" stroke-width="' + (22 * (1 - k) + 4).toFixed(1) + '" opacity=".35"/><circle cx="' + cx + '" cy="' + cy + '" r="' + rad.toFixed(1) + '" fill="none" stroke="#ffffff" stroke-width="3" opacity=".9"/>';
    } else {
      var s = both.split, x = s <= 0.001 ? view.x : s >= 0.999 ? view.x + view.w : W * s;
      put(mineRect, 'x', view.x.toFixed(1)); put(mineRect, 'y', view.y.toFixed(1)); put(mineRect, 'width', Math.max(0, x - view.x).toFixed(1)); put(mineRect, 'height', view.h.toFixed(1)); halve(true);
      put(waveDisc, 'r', 0); put(waveRest, 'x', x.toFixed(1)); put(waveRest, 'y', view.y.toFixed(1)); put(waveRest, 'width', Math.max(0, view.x + view.w - x).toFixed(1)); put(waveRest, 'height', view.h.toFixed(1));
      var px = 1 / scale, mid = Math.max(view.y, 0) + Math.min(view.h, H) / 2;
      var tag = function (text, side) {
        var w = (text.length * 7.6 + 20) * px, left = side < 0 ? x - w - 8 * px : x + 8 * px, top = Math.max(view.y, 0) + 10 * px;
        return r(left.toFixed(1), top.toFixed(1), w.toFixed(1), (24 * px).toFixed(1), '#14111d', 'rx="' + (12 * px).toFixed(1) + '" opacity=".88"') + '<text x="' + (left + w / 2).toFixed(1) + '" y="' + (top + 16 * px).toFixed(1) + '" text-anchor="middle" font-family="monospace" font-size="' + (11 * px).toFixed(1) + '" letter-spacing="' + px.toFixed(2) + '" fill="#ffffff">' + text + '</text>';
      };
      ui = r((x - 2.5 * px).toFixed(1), view.y.toFixed(1), (5 * px).toFixed(1), view.h.toFixed(1), '#14111d', 'opacity=".5"') + r((x - 1.25 * px).toFixed(1), view.y.toFixed(1), (2.5 * px).toFixed(1), view.h.toFixed(1), '#ffffff') +
        c(x.toFixed(1), mid.toFixed(1), (17 * px).toFixed(1), '#ffffff') + '<path transform="translate(' + x.toFixed(1) + ' ' + mid.toFixed(1) + ') scale(' + px.toFixed(3) + ')" d="M-4 -6L-10 0L-4 6M4 -6L10 0L4 6" fill="none" stroke="#14111d" stroke-width="2.4"/>' +
        (s > 0.16 ? tag('YOUR EYES', -1) : '') + (s < 0.84 ? tag('EVERYONE ELSE', 1) : '');
      if (S.path && S.path.length) { var goal = S.path[S.path.length - 1]; goalRing = '<ellipse cx="' + goal[0] + '" cy="' + goal[1] + '" rx="14" ry="7" fill="none" stroke="#ffffff" stroke-width="3" opacity=".9"/>'; }
      if (!both.walked) { var ty = S.y - 112; bob = Math.sin(last / 240) * 5; you = r((S.x - 25 * px).toFixed(1), (ty - 22 * px).toFixed(1), (50 * px).toFixed(1), (22 * px).toFixed(1), '#ffb24a', 'rx="' + (11 * px).toFixed(1) + '"') + '<text x="' + S.x.toFixed(1) + '" y="' + (ty - 7 * px).toFixed(1) + '" text-anchor="middle" font-family="monospace" font-weight="700" font-size="' + (12 * px).toFixed(1) + '" fill="#14100a">YOU</text>'; }
    }
    fill(m.free, ui); fill(m.goal, goalRing); fill(m.you, you); put(m.you, 'transform', 'translate(0 ' + bob.toFixed(1) + ')');
  }
  function slideTo(e) {
    var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; var q = pt.matrixTransform(svg.getScreenCTM().inverse());
    both.split = clamp(q.x / W); both.touched = true; $('split').value = Math.round(both.split * 100);
  }

  /* ---------- what your feet and ears meet ---------- */
  function inside(x, y, a) { return x >= a[0] && x <= a[0] + a[2] && y >= a[1] && y <= a[1] + a[3]; }
  var HOME = [60, 80, 460, 320], SHOP = [1040, 100, 340, 300], OFFICE = [60, 690, 760, 350], STATION = [1080, 700, 480, 262];
  function surface(x, y) {
    if (inside(x, y, HOME)) return x > 302 ? 'stone' : 'wood';
    if (inside(x, y, OFFICE)) return 'carpet';
    if (inside(x, y, SHOP) || inside(x, y, STATION) || (y > 404 && y < 656) || Math.hypot((x - 948) / 118, (y - 868) / 150) < 1) return 'stone';
    return 'grass';
  }
  var heard = 0;
  function listen(now) {
    if (now - heard < 100) return; heard = now;
    var d = daylight(shownTime()), indoors = inside(S.x, S.y, HOME) || inside(S.x, S.y, SHOP) || inside(S.x, S.y, OFFICE), quiet = scene ? 0.25 : 1, open = indoors ? 0.2 : 1;
    function near(px, py, reach) { return clamp(1 - Math.hypot(S.x - px, S.y - py) / reach); }
    var cycle = svg.getCurrentTime ? (svg.getCurrentTime() % 16) / 16 : 0, rolling = !stilled && (cycle < 0.22 || (cycle > 0.55 && cycle < 0.76)) ? 1 : 0.08;
    SOUND.world({ road: clamp(1 - (Math.abs(S.y - 530) - 60) / 280) * open * quiet, water: Math.max(near(784, 220, 300), near(948, 862, 260)) * open * quiet,
      air: (indoors ? 0.35 : 1) * quiet, train: near(1320, 940, 420) * rolling * quiet, birds: (1 - d.lamps) * (0.35 + 0.65 * near(780, 220, 520)) * open * quiet, crickets: d.lamps * open * quiet });
  }
  var puffs = [], strode = 0;

  /* ---------- the loop ---------- */
  var keys = {}, last = 0, phase = 0, bumped = {}, armed = {}, paused = true;
  function walkTo(x, y, task) { S.path = route(S.x, S.y, x, y); S.pathTask = task || null; if (!S.path.length && task) arrive(task); }
  function arrive(id) { var p = nearestSpot(id); if (Math.hypot(p[0] - S.x, p[1] - S.y) < 46) { if (available(id)) openScene(id); else toast(why(id)); } }
  function bump(k) { if (!GATES[k] && k !== 'stray') { if (k === 'wall' && S.y > 440 && S.y < 620) k = 'cars'; else return; } var now = Date.now(); if (bumped[k] && now - bumped[k] < 2800) return; bumped[k] = now; if (k === 'stray') nudge(); else toast(k === 'cars' ? 'Traffic. Use the crossing.' : GATES[k].say()); }
  function move(dx, dy) {
    var moved = 0, b;
    if (dx) { b = blocker(S.x + dx, S.y); if (!b) { S.x += dx; moved += Math.abs(dx); } else bump(b); }
    if (dy) { b = blocker(S.x, S.y + dy); if (!b) { S.y += dy; moved += Math.abs(dy); } else bump(b); }
    return moved;
  }
  /* one short step of walking; a slow screen takes several per frame, so walls hold and the day keeps its pace */
  function stride(dt, now) {
    var vx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), vy = (keys.down ? 1 : 0) - (keys.up ? 1 : 0), moved = 0, step = SPEED * dt;
    if (vx || vy) { S.path = null; var n = Math.hypot(vx, vy); moved = move(vx / n * step, vy / n * step); if (vx) S.face = vx > 0 ? 1 : -1; }
    else if (S.path && S.path.length) {
      var p = S.path[0], ex = p[0] - S.x, ey = p[1] - S.y, d = Math.hypot(ex, ey);
      if (d < 4) S.path.shift();
      else {
        var s = Math.min(step, d), mx = ex / d * s, my = ey / d * s, k = blocker(S.x + mx, S.y + my);
        if (k && (GATES[k] || k === 'stray')) { bump(k); S.path = null; }
        else { moved = move(mx, my); if (Math.abs(ex) > 2) S.face = ex > 0 ? 1 : -1; if (!moved) S.path.shift(); }
      }
      if (S.path && !S.path.length) { S.path = null; if (S.pathTask) { var t = S.pathTask; S.pathTask = null; arrive(t); } }
    }
    if (moved) {
      S.walked += moved; phase += dt * 13; hud(); if (both) both.walked = true;
      strode += moved;
      if (strode > 46) { strode = 0; var under = surface(S.x, S.y); SOUND.step(under); if (!CALM) puffs.push({ x: S.x - S.face * 7, y: S.y + 1, born: now, grass: under === 'grass' }); }
    } else phase = 0;
  }
  function tick(now) {
    var real = Math.min(0.5, (now - (last || now)) / 1000); last = now;
    if (!paused && S) {
      var parts = Math.max(1, Math.ceil(Math.min(real, 0.25) / 0.05)), i;
      for (i = 0; i < parts && !paused; i++) stride(Math.min(real, 0.25) / parts, now);
      /* things that happen when you stand somewhere */
      var near = paused ? null : nearby();
      SCENES.forEach(function (id) { var p = nearestSpot(id); if (Math.hypot(p[0] - S.x, p[1] - S.y) > 70) armed[id] = true; });
      if (!paused && step() === 't' && !S.left && !upstairs()) { S.left = true; jumpTo(timeFor('t'), 'The afternoon goes by. Time to leave for dinner.'); }
      if (near && near === 'c' && armed.c) { armed.c = false; S.path = null; openScene('c'); near = null; }
      else if (near && !available(near) && armed[near]) { armed[near] = false; toast(why(near)); }
      var act = $('act'), can = !!near && available(near);
      show(act, can); if (can) { put(act, 'data-task', near); write($('actText'), TASK[near].open); }
    }
    if (both) {
      stepReveal(real);
      /* once the line is up the town is yours: walk across it and watch yourself change */
      if (both.t >= SWEEP) { var n = Math.max(1, Math.ceil(Math.min(real, 0.25) / 0.05)), j; for (j = 0; j < n; j++) stride(Math.min(real, 0.25) / n, now); }
    } else if (S && S.glide) stepGlide(real);
    if (S && !$('game').hidden) listen(now);
    if (S && !$('game').hidden) { loops(real); draw(real); }
    requestAnimationFrame(tick);
  }
  /* ---------- drawing: everything that moves is made once and then only moved ----------
     (Redrawing every figure from scratch on every frame made the walk stutter on slower computers.) */
  var mineCast = null, theirCast = null, marks = null;
  function castFor(was, root, tone, paint) {
    if (was && was.tone === tone && root.firstChild === was.cover) return was;
    root.textContent = '';
    function g() { return make('g', root, {}); }
    return { tone: tone, paint: paint, cover: g(), doors: g(), cars: CARS.map(g), walkers: WALKERS.map(g), mei: g(), puffs: g(), ring: g(), me: g() };
  }
  function doorArt(door, lift) {
    return (door ? r(250, 385, 90, 18, '#8d5c3c', 'rx="3"') + r(257, 389, 35, 10, '#a9764f', 'rx="2"') + r(298, 389, 35, 10, '#a9764f', 'rx="2"') + c(326, 394, 3.4, '#ffe2a0')
        : r(246, 340, 11, 52, '#8d5c3c', 'rx="4"') + c(251, 348, 2.6, '#ffe2a0')) +
      (lift ? r(558, 852, 18, 88, 'url(#tsteel)', 'rx="3"') + r(558, 895, 18, 2.4, '#5d6477') + c(567, 888, 2, '#5d6477') + c(567, 905, 2, '#5d6477')
        : r(560, 852, 14, 88, '#3a3d49') + r(558, 846, 18, 14, 'url(#tsteel)', 'rx="3"') + r(558, 932, 18, 14, 'url(#tsteel)', 'rx="3"'));
  }
  function place(k, f) {
    fill(k.cover, f.cover, null, k.paint);
    fill(k.doors, 'd' + f.door + f.lift, function () { return doorArt(f.door, f.lift); }, k.paint);
    CARS.forEach(function (car, i) { var el = k.cars[i]; fill(el, 'car', function () { return TOWN.car(car); }, k.paint); put(el, 'transform', 'translate(' + car.x.toFixed(1) + ' ' + car.y + ')'); });
    WALKERS.forEach(function (n, j) {
      var el = k.walkers[j]; fill(el, 'walker', function () { return TOWN.person(n.c, 0, n.who); }, k.paint);
      put(el, 'transform', 'translate(' + n.x.toFixed(1) + ' ' + n.y + ') scale(' + (n.v > 0 ? SIZE : -SIZE) + ' ' + SIZE + ')'); TOWN.stride(el, last / 130 + j * 2);
    });
    fill(k.mei, 'mei', function () { return TOWN.person('#4f9a8d', 0, MEI); }, k.paint); TOWN.stride(k.mei);
    put(k.mei, 'transform', 'translate(404 934) scale(' + SIZE + ')'); put(k.mei, 'display', floor < 0.5 ? 'inline' : 'none');
    fill(k.puffs, f.puffs, null, k.paint);
    fill(k.ring, 'ring', function () { return '<ellipse cx="0" cy="2" rx="24" ry="9" fill="#ffd98a" fill-opacity=".18" stroke="#ffe3a3" stroke-width="2.4"/>'; }, k.paint);
    put(k.ring, 'transform', 'translate(' + S.x.toFixed(1) + ' ' + S.y.toFixed(1) + ')');
    var shirt = shirtNow(); fill(k.me, 'me' + shirt, function () { return TOWN.person(shirt, 0, YOU); }, k.paint);
    put(k.me, 'transform', f.me); TOWN.stride(k.me, phase ? phase : undefined);
  }
  /* what is for you to read: markers, the arrow, the line of the ending */
  function marksNow() {
    if (marks && top.firstChild === marks.free) return marks;
    top.textContent = '';
    function g() { return make('g', top, {}); }
    marks = { free: g(), goal: g(), pin: g(), arrow: g(), you: g() };
    marks.arrow.innerHTML = '<path d="M60 -13 L84 0 L60 13 L67 0z" fill="#ffb24a" stroke="#fff7e6" stroke-width="2.5" stroke-linejoin="round"/>';
    return marks;
  }
  function draw(dt) {
    if (size.stale) measure();
    var box = { width: size.w, height: size.h }, scale = Math.max(box.height / 650, box.width / 1100);
    if (!box.width || !box.height) { size.stale = true; return; }
    if (box.width < 640) scale = Math.max(box.width / 520, box.height / 900);
    var fw = box.width / scale, fh = box.height / scale;
    var side = box.width < 640 ? 0 : (size.todo + 20) / scale, room = fw - side;
    var tx = room >= W ? (W - room) / 2 : Math.max(0, Math.min(W - room, S.x - room / 2));
    var ty = fh >= H ? (H - fh) / 2 : Math.max(0, Math.min(H - fh, S.y - 40 - fh / 2));
    var lv = floors(dt);
    if (view.snap) { view.fx = tx; view.fy = ty; view.snap = false; }
    else {
      var glide = 1 - Math.pow(0.0008, dt); view.fx += (tx - view.fx) * glide; view.fy += (ty - view.fy) * glide;
      if (Math.abs(tx - view.fx) < 0.3) view.fx = tx; if (Math.abs(ty - view.fy) < 0.3) view.fy = ty;
    }
    if (cam.t < 1) { cam.t = Math.min(1, cam.t + dt / cam.dur); cam.far = cam.from + (cam.to - cam.from) * ease(cam.t); }
    view.x = view.fx; view.y = view.fy; view.w = fw; view.h = fh;
    if (cam.far > 0) {
      var all = wholeTown(box.width, box.height), k0 = cam.far;
      view.w = fw * Math.pow(all.w / fw, k0); view.h = view.w * box.height / box.width;
      var mx = (view.fx + fw / 2) * (1 - k0) + (all.x + all.w / 2) * k0, my = (view.fy + fh / 2) * (1 - k0) + (all.y + all.w * box.height / box.width / 2) * k0;
      view.x = mx - view.w / 2; view.y = my - view.h / 2;
    }
    scale = box.width / view.w;
    /* everything the camera can come to while it follows you, the strip behind the task list included */
    var rx = room >= W ? (W - room) / 2 : 0, ry = fh >= H ? (H - fh) / 2 : 0;
    picture(box.width / fw * (window.devicePixelRatio || 1), [Math.floor(rx), Math.floor(ry), Math.ceil(room >= W ? fw : W + side) + 1, Math.ceil(Math.max(H, fh)) + 1]);
    put(svg, 'viewBox', view.x.toFixed(2) + ' ' + view.y.toFixed(2) + ' ' + view.w.toFixed(2) + ' ' + view.h.toFixed(2));
    var moving = !paused || !!both, stamp = last;
    CARS.forEach(function (k) {
      var onRoad = S.x > 570 && S.x < 750 && S.y > 440 && S.y < 620, ahead = k.v > 0 ? 610 - (k.x + 52) : (k.x - 52) - 710;
      if (moving && !(onRoad && ahead > -6 && ahead < 70)) k.x += k.v * dt;
      if (k.x > W + 80) k.x = -80; if (k.x < -80) k.x = W + 80;
    });
    WALKERS.forEach(function (n) { if (moving) n.x += n.v * dt; if (n.x > W + 40) n.x = -40; if (n.x < -40) n.x = W + 40; });
    puffs = puffs.filter(function (f) { return stamp - f.born < 480; });
    var dust = '';
    puffs.forEach(function (f) { var a = (stamp - f.born) / 480; [-7, 2, 8].forEach(function (dx, i) { dust += c((f.x + dx * (1 + a)).toFixed(1), (f.y - a * (5 + i * 3)).toFixed(1), (2.4 + a * 4).toFixed(1), f.grass ? '#cfe8a6' : '#f1eadc', 'opacity="' + (0.55 * (1 - a)).toFixed(2) + '"'); }); });
    /* when the whole town is on screen you are drawn a little bigger, so you can find yourself */
    var me = both ? SIZE * Math.max(1, Math.min(1.7, 0.6 / scale)) : SIZE;
    var frame = { cover: lv, door: GATES.door.on() ? 1 : 0, lift: GATES.lift.on() ? 1 : 0, puffs: dust,
      me: 'translate(' + S.x.toFixed(1) + ' ' + S.y.toFixed(1) + ') scale(' + (me * S.face).toFixed(3) + ' ' + me.toFixed(3) + ')' };
    mineCast = castFor(mineCast, live, S.eyes && !both ? 'normal' : S.type, seen); place(mineCast, frame);
    var m = marksNow(), say = $('say');
    if (both) {
      theirCast = castFor(theirCast, truthLive, 'true', function (o) { return o.replace(/url\(#tsteel\)/g, 'url(#rsteel)'); }); place(theirCast, frame);
      fill(m.pin, ''); put(m.arrow, 'display', 'none'); drawReveal(scale, m); show(say, false); return;
    }
    /* what is for you to read sits above the light and is never recoloured */
    var goal = step(), end = S.path && S.path.length ? S.path[S.path.length - 1] : null;
    fill(m.free, ''); fill(m.you, '');
    fill(m.goal, end ? '<ellipse cx="' + end[0] + '" cy="' + end[1] + '" rx="11" ry="5" fill="none" stroke="#ffffff" stroke-width="2.4" opacity=".85"/>' + c(end[0], end[1], 2.4, '#ffffff') : '');
    if (goal) {
      var g = nearestSpot(goal), ax = g[0] - S.x, ay = g[1] - S.y, far = Math.hypot(ax, ay);
      fill(m.pin, 'pin ' + goal + ' ' + g[0] + ' ' + g[1], function () { return TOWN.pin(goal, g[0], g[1], 0); }); TOWN.pinStep(m.pin, g[0], g[1], last);
      if (far > 190) put(m.arrow, 'transform', 'translate(' + S.x.toFixed(1) + ' ' + (S.y - 30).toFixed(1) + ') rotate(' + (Math.atan2(ay, ax) * 180 / Math.PI).toFixed(1) + ') translate(' + (Math.sin(last / 200) * 4).toFixed(1) + ' 0)');
      put(m.arrow, 'display', far > 190 ? 'inline' : 'none');
    } else { fill(m.pin, ''); put(m.arrow, 'display', 'none'); }
    if (S.say && Date.now() < S.sayUntil && !paused && cam.far < 0.1) {
      show(say, true); write(say, S.say);
      css(say, 'left', Math.round(Math.max(110, Math.min(box.width - 110, (S.x - view.x) * scale))) + 'px'); css(say, 'top', Math.round(Math.max(60, (S.y - 88 - view.y) * scale)) + 'px');
    } else show(say, false);
  }

  /* ---------- on a computer that cannot keep up, what stands still becomes one picture ----------
     Buildings, floors, grass and trees are then not drawn again shape by shape on every frame: while the camera follows
     you inside the town, and in the ending once the camera stands still (one picture for each way of seeing). */
  var mineStill = null, theirStill = null;
  function dropStill(rec, group) {
    if (rec) { rec.dead = true; if (rec.el) { rec.el.parentNode.removeChild(rec.el); URL.revokeObjectURL(rec.url); } }
    if (group) css(group, 'display', '');
  }
  function dropPictures() { dropStill(mineStill, base); dropStill(theirStill, truthBase); mineStill = theirStill = null; }
  function takeStill(group, box, k) {
    var rec = { box: box.join(), el: null, url: '', dead: false };
    try {
      var copy = group.cloneNode(true), tight = Math.min(k, 4096 / box[2], 4096 / box[3]);
      [].slice.call(copy.querySelectorAll('animate,animateTransform,animateMotion')).forEach(function (a) { a.parentNode.removeChild(a); });
      copy.removeAttribute('clip-path'); copy.removeAttribute('style');
      var text = '<svg xmlns="' + NS + '" width="' + Math.round(box[2] * tight) + '" height="' + Math.round(box[3] * tight) + '" viewBox="' + box.join(' ') + '">' + new XMLSerializer().serializeToString(copy) + '</svg>';
      var from = URL.createObjectURL(new Blob([text], { type: 'image/svg+xml;charset=utf-8' })), img = new Image();
      img.onload = function () {
        try {
          var cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; cv.getContext('2d').drawImage(img, 0, 0);
          URL.revokeObjectURL(from);
          cv.toBlob(function (blob) {
            if (rec.dead || !blob) return;
            var url = URL.createObjectURL(blob), ready = new Image();
            ready.onload = function () {
              if (rec.dead) { URL.revokeObjectURL(url); return; }
              var el = make('image', group.parentNode, { 'class': 'still', x: box[0], y: box[1], width: box[2], height: box[3], preserveAspectRatio: 'none', href: url });
              group.parentNode.insertBefore(el, group); el.style.display = 'none'; rec.url = url; rec.el = el;
            };
            ready.src = url;
          });
        } catch (e) {}                                    /* if the browser will not hand the picture over, the drawing simply stays */
      };
      img.src = from;
    } catch (e) {}
    return rec;
  }
  /* the record for this part of the town, drawn anew only when the wanted area is a different one */
  function stillFor(rec, group, box, k) { if (rec && rec.box === box.join()) return rec; dropStill(rec, group); return takeStill(group, box, k); }
  function swap(rec, group, on, clip) {
    var use = on && !!(rec && rec.el);
    css(group, 'display', use ? 'none' : '');
    if (rec && rec.el) { css(rec.el, 'display', use ? '' : 'none'); if (clip) put(rec.el, 'clip-path', clip); }
  }
  function picture(sharp, reach) {
    if (!pace.slow) return;
    var k = Math.max(1, Math.min(2.5, sharp)), on = false;
    if (!both) {
      on = cam.far === 0 && view.x >= reach[0] - 1 && view.y >= reach[1] - 1 && view.x + view.w <= reach[0] + reach[2] + 1 && view.y + view.h <= reach[1] + reach[3] + 1;
      if (on) mineStill = stillFor(mineStill, base, reach, k);
    } else if (cam.far === 1 && cam.t >= 1 && both.t >= SWEEP) {
      var box = [+view.x.toFixed(1), +view.y.toFixed(1), +view.w.toFixed(1), +view.h.toFixed(1)], close = Math.max(1, size.w / view.w * (window.devicePixelRatio || 1));
      mineStill = stillFor(mineStill, base, box, close); theirStill = stillFor(theirStill, truthBase, box, close); on = !!(mineStill.el && theirStill.el);
    }
    swap(mineStill, base, on, both ? 'url(#mine)' : null); swap(theirStill, truthBase, on, null);
    /* clouds, birds and butterflies that cannot move are better not there at all */
    if (air.firstChild && !air._calm) { air._calm = true; [].forEach.call(air.children, function (n) { if (n.tagName === 'g') n.style.display = 'none'; }); }
  }

  /* ---------- the little loops in the drawing (swaying trees, smoke, water) ----------
     They rest while a close-up or the end card covers the town, and stay still on a computer that cannot keep up. */
  var pace = { time: 0, frames: 0, slow: false }, stilled = false;
  function loops(real) {
    var covered = !$('close').hidden || !$('end').hidden;
    if (!pace.slow && !covered && !$('game').hidden && !document.hidden && real > 0 && real < 0.5) {
      pace.time += real; pace.frames++;
      if (pace.time > 3) { if (pace.time / pace.frames > 0.028) pace.slow = true; pace.time = pace.frames = 0; }
    }
    var want = pace.slow || covered;
    if (want !== stilled && svg.pauseAnimations) { stilled = want; if (want) svg.pauseAnimations(); else svg.unpauseAnimations(); }
  }

  /* ---------- a close-up: the story's own picture and words ---------- */
  var scene = null;
  function words(key) { return T[key + '.' + S.type] || T[key] || ''; }
  function carried(id) {
    var d = S.did;
    if (id === 'b' && d.w) return d.w.pick === 'grey' ? 'Your flatmate looks up: “Smart. Very grey.”' : d.w.pick === 'pink' ? 'Your flatmate looks up at your shirt, smiles, and says nothing.' : 'Your flatmate looks up: “Navy today?”';
    if (id === 'c' && d.b) return d.b.ok ? 'Breakfast went fine.' : 'That sour tomato is still with you.';
    if (id === 'g' && d.f) return d.f.ok ? 'The report is fixed. Then your phone buzzes.' : 'You are still thinking about that form when your phone buzzes.';
    if (id === 'e' && d.g) return d.g.ok ? 'The red case is in your bag. Now, your talk.' : 'The case in your bag isn’t the red one. No time to swap it before your talk.';
    if (id === 'm' && d.e) return d.e.ok ? 'You walk in with time to open your slides.' : 'The detour by the stairs cost you. You walk in as they sit down.';
    if (id === 't' && d.g) return d.g.ok ? 'The red case is in your bag.' : 'The case in your bag isn’t the red one, and the shop is behind you.';
    return '';
  }

  /* ---------- time moves on from one step of the day to the next: the clock at the top rolls forward ---------- */
  function timeFor(id) { return SCHEDULE[id]; }
  function skipLine(next) {
    return { b: 'Dressed. Breakfast.', c: 'Out into the morning.', f: S.did.c && !S.did.c.ok ? 'You cross on the next green.' : 'The working day starts.',
      g: 'Lunchtime.', e: 'Back at the office. Your talk is next.', m: S.did.e && !S.did.e.ok ? 'The stairs got you there.' : 'Upstairs.' }[next] || '';
  }
  var whenTimer = 0;
  function quietClock() { clearTimeout(whenTimer); $('when').classList.remove('on'); $('clock').classList.remove('rolling'); }
  function jumpTo(m, line) {
    var from = shownTime(), el = $('when');
    quietClock();
    S.clock = m; S.glide = CALM ? null : { from: from, t: 0 }; S.lightAt = CALM ? null : from;
    el.textContent = line; el.classList.toggle('on', !!line); $('clock').classList.add('rolling');
    whenTimer = setTimeout(quietClock, 4200);
    hud();
  }
  function stepGlide(dt) {
    var k = clamp((S.glide.t += dt) / 2);
    if (k >= 1) { S.glide = null; S.lightAt = null; } else S.lightAt = S.glide.from + (S.clock - S.glide.from) * ease(k);
    hud();
  }

  /* ---------- the office is two floors: only the one you are on is open to view ---------- */
  var floor = 0;                       /* 0: your desk downstairs, 1: the meeting room upstairs */
  function upstairs() { return S.x > 567 && S.x < 806 && S.y > 690 && S.y < 1040; }
  function floors(dt) {
    var want = upstairs() ? 1 : 0;
    floor = CALM || view.snap ? want : floor + Math.max(-dt * 2.2, Math.min(dt * 2.2, want - floor));
    return TOWN.cover('meeting', 1 - floor) + TOWN.cover('office', floor);
  }

  function openScene(id) {
    if (!available(id)) { toast(why(id)); return; }
    paused = true; keys = {}; S.path = null; S.say = ''; $('act').hidden = true;
    var box = $('close');
    S.glide = null; S.lightAt = null; S.clock = timeFor(id); quietClock();
    hud();
    scene = { id: id, answered: false, at: clockText(S.clock) };
    var kicker = (T[id + '.kicker'] || '').replace(/^\d\d:\d\d/, scene.at), line = carried(id);
    box.innerHTML = '<div class="card"><div class="world ' + (S.eyes ? '' : 'sim') + '">' + ART.scenes[id] + '</div><div class="panel">' +
      '<p class="kicker">' + kicker + '</p><h2>' + T[id + '.h'] + '</h2>' + (line ? '<p class="carry">' + line + '</p>' : '') +
      '<p class="q">' + T[id + '.q'] + '</p><div class="feedback" id="fb" hidden></div><div class="dlg" id="dlg" hidden><div class="who">' + (T['f.who'] || '') + '</div><span id="dlgText"></span><div class="replies" id="replies"><button data-r="laugh">' + words('f.r.laugh') + '</button><button data-r="truth">' + words('f.r.truth') + '</button></div></div>' +
      '<div class="datacard" id="dc" hidden><div class="stat">' + (T[id + '.dc.stat'] || '') + '</div><div class="lab">' + (T[id + '.dc.lab'] || '') + '</div><div class="src">' + (T[id + '.dc.src'] || '') + '</div></div>' +
      '<div class="row"><button class="btn" data-do="done" hidden id="go">' + (id === 't' ? 'End the day ›' : 'Keep walking ›') + '</button><button class="btn ghost" data-do="peek" hidden id="peek">Hold to see typical colours</button><button class="btn ghost" data-do="close" id="later">Not now</button></div></div></div>';
    var seenAt = svg.getBoundingClientRect();
    box.style.setProperty('--ix', Math.round(seenAt.left + (S.x - view.x) * seenAt.width / view.w) + 'px');
    box.style.setProperty('--iy', Math.round(seenAt.top + (S.y - 30 - view.y) * seenAt.height / view.h) + 'px');
    box.hidden = false; box.scrollTop = 0; focusIn(box); SOUND.open();
  }
  function focusIn(box) { var h = box.querySelector('h2'); if (h) { h.setAttribute('tabindex', '-1'); try { h.focus({ preventScroll: true }); } catch (e) {} } }
  function later(fn, ms) { var mine = scene; setTimeout(function () { if (scene === mine) fn(); }, ms); }
  function reveal(sel, ms) { later(function () { var el = $(sel); if (!el) return; el.hidden = false; if (sel === 'peek') { try { el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {} } }, ms); }
  /* a wrong answer is described as the one actually picked ({C} = its name) */
  function wrongWords(base, pick) {
    var ks = [base + '.' + pick + '.' + S.type, base + '.' + S.type, base + '.' + pick], i;
    for (i = 0; i < ks.length; i++) if (T[ks[i]]) return T[ks[i]].replace('{C}', pick);
    return (T[base] || '').replace('{C}', pick);
  }
  function answer(btn) {
    if (!scene || scene.answered) return;
    var id = scene.id, field = id === 'f';
    var ok = id === 'w' ? btn.getAttribute('data-k') === 'grey' : field ? btn.classList.contains('err') : btn.getAttribute('data-correct') === '1';
    var pick = btn.getAttribute('data-k') || btn.getAttribute('data-name') || btn.getAttribute('data-line') || null;
    scene.answered = true;
    S.did[id] = { ok: ok, pick: pick, at: scene.at }; S.order.push(id);
    S.guesses++; if (ok) S.right++; if (!ok || field) S.friction++;
    SOUND.chime(ok);
    [].forEach.call($('close').querySelectorAll('.choice,.field'), function (o) { o.classList.add('dim'); });
    btn.classList.remove('dim'); btn.classList.add('picked');
    var said = id === 'w' ? words('fb.w.' + pick) : field ? words('f.fb.' + (ok ? 'ok' : 'no')) : ok ? words('fb.' + id + '.ok') : wrongWords('fb.' + id + '.no', pick);
    var fb = $('fb'); fb.innerHTML = said + (id === 'm' && S.did.w && S.did.w.pick === 'pink' ? T['fb.m.pink'] : '') +
      (id === 'g' && S.did.f && S.did.f.reply === 'truth' ? ' <em>Mei’s next text lands a second later: “It’s the middle one, by the way.”</em>' : ''); fb.hidden = false;
    $('later').hidden = true;
    if (field) { $('dlgText').textContent = words('f.dlg.start'); reveal('dlg', 600); }
    else { reveal('dc', 450); reveal('go', 750); reveal('peek', 750); }
    hud(); todo();
  }
  function reply(r2) {
    S.did.f.reply = r2; $('dlgText').textContent = words(r2 === 'truth' ? 'f.dlg.truth' : 'f.dlg.laugh'); $('replies').hidden = true;
    reveal('dc', 450); reveal('go', 750); reveal('peek', 750);
  }
  function closeScene() {
    var id = scene && scene.id, done = scene && scene.answered;
    $('close').hidden = true; $('close').innerHTML = ''; scene = null;
    if (done) {
      var ok = S.did[id].ok, next = step();
      S.say = thought(id, S.did[id]); S.sayUntil = Date.now() + (next ? 5600 : 3600); S.left = false;
      if (id === 'e') { S.x = 610; S.y = 896; }
      if (id === 'c') { S.y = S.y < 530 ? 618 : 444; S.x = 660; }
      /* after the errand you are back at work */
      if (id === 'g') { S.x = 270; S.y = 748; S.face = 1; S.path = null; view.snap = true; }
      /* after your talk the clock waits: the rest of the afternoon goes by as you leave the room */
      if (id === 'm') jumpTo(MEETING_OVER, 'The meeting winds down.');
      else if (next) jumpTo(timeFor(next), skipLine(next));
    }
    hud(); todo(); paintTown();
    if (done && id === 't') { endDay(); return; }
    paused = false;
  }

  /* ---------- the evening ---------- */
  var BACK = {
    w: function (d) { return d.pick === 'grey' ? 'Picked the grey shirt.' : d.pick === 'pink' ? 'Wore orchid pink, believing it was grey.' : 'Played safe with navy.'; },
    b: function (d) { return d.ok ? 'Ate the ripe tomato.' : 'Ate the unripe tomato.'; },
    c: function (d) { return d.ok ? 'Made the light.' : 'Waited out a green light.'; },
    f: function (d) { return (d.ok ? 'Found the flagged field' : 'Clicked the wrong field') + (d.reply === 'truth' ? ', and told Mei about your eyes.' : ', and let it pass.'); },
    e: function (d) { return d.ok ? 'Read the right lift button.' : 'Got out at floor ' + d.pick + ', not 12.'; },
    m: function (d) { return d.ok ? 'Pointed at Marketing.' : 'Pointed at the wrong bar in your own talk.'; },
    g: function (d) { return d.ok ? 'Bought the red case.' : 'Bought a case that was not red.'; },
    t: function (d) { return d.ok ? 'Changed to the right line.' : 'Rode three stops the wrong way.'; }
  };
  function endDay() {
    paused = true; S.glide = null; S.lightAt = null; S.clock = HOME_TIME; quietClock(); hud();
    var rows = S.order.map(function (id) { var d = S.did[id]; return '<li class="' + (d.ok ? 'ok' : 'no') + '"><span class="t">' + d.at + '</span><span class="m">' + (d.ok ? '✓' : '✕') + '</span><span>' + BACK[id](d) + '</span></li>'; });
    var sunset = '<svg viewBox="0 0 700 400">' + ART.sunset + '</svg>';
    $('end').innerHTML = '<div class="card tall"><p class="kicker">' + clockText(S.clock) + ' · Dinner, across town</p><h2>The day, read back.</h2><div class="sunset"><div class="sim" id="sunsetArt">' + sunset + '</div></div><ol class="recap">' + rows.join('') + '</ol>' +
      '<p class="stats">' + S.friction + (S.friction === 1 ? ' moment' : ' moments') + ' of friction · ' + S.right + '/' + S.guesses + ' guesses right · ' + Math.round(S.walked / 20) + ' metres walked</p><p class="reveal" id="reveal" hidden></p>' +
      '<div class="row"><button class="btn" data-do="eyes">✦ Open your eyes</button><button class="btn" data-do="data" hidden>Now the real charts →</button><button class="btn ghost" data-do="again">Play the day again</button></div></div>';
    $('end').hidden = false; $('end').scrollTop = 0; focusIn($('end'));
  }

  /* ---------- start ---------- */
  function begin(type, hidden) {
    stopReveal(); SOUND.start(); quietClock(); S = fresh(type, hidden); armed = {}; bumped = {}; puffs = [];
    CARS.forEach(function (k, i) { k.x = [60, 900, 1300, 300][i]; });
    document.body.setAttribute('data-vision', type);
    $('start').hidden = true; $('end').hidden = true; $('close').hidden = true; $('game').hidden = false;
    view.snap = true; paintTown(); hud(); todo(); paused = false;
    /* the day opens on the whole town and comes down to you */
    camTo(CALM ? 0 : 1, 0); if (!CALM) camTo(0, 2.8);
    S.say = '“Presentation at three. Get dressed first.”'; S.sayUntil = Date.now() + 6600;
  }
  document.addEventListener('click', function (ev) {
    var t = ev.target.closest ? ev.target.closest('button') : null; if (!t) return;
    if (t.hasAttribute('data-type')) { var v = t.getAttribute('data-type'); if (v === 'secret') { var x = Math.random(); begin(x < 0.55 ? 'deutan' : x < 0.85 ? 'protan' : x < 0.95 ? 'tritan' : 'achro', true); } else begin(v, false); return; }
    if (!S) return;
    if (t.id === 'sound') { toggleSound(); t.blur(); return; }
    if (t.id === 'act') { openScene(t.getAttribute('data-task')); return; }
    if (t.id === 'todoToggle') { var open = $('todo').classList.toggle('open'); t.setAttribute('aria-expanded', open); return; }
    if (t.hasAttribute('data-task')) { var id = t.getAttribute('data-task'); $('todo').classList.remove('open'); t.blur(); if (!available(id)) { toast(why(id)); return; } var p = nearestSpot(id); walkTo(p[0], p[1], id); return; }
    if (t.classList.contains('choice') || t.classList.contains('field')) { answer(t); return; }
    if (t.hasAttribute('data-r')) { reply(t.getAttribute('data-r')); return; }
    var act = t.getAttribute('data-do');
    if (act === 'close' || act === 'done') closeScene();
    else if (act === 'again') { stopReveal(); SOUND.quiet(); $('end').hidden = true; if (EMBED) { begin(S.type, S.hidden); return; } $('game').hidden = true; $('start').hidden = false; paused = true; backdrop('normal'); }
    else if (act === 'data') handBack();
    else if (act === 'leave') { if (!step()) handBack(); else { SOUND.quiet(); tell({ tte: 'leave' }); } }
    else if (act === 'eyes') { t.blur(); startReveal(); }
    else if (act === 'back') readBack();
  });
  function readBack() { stopReveal(); S.eyes = true; $('end').hidden = false; $('end').scrollTop = 0; focusIn($('end')); }
  function toggleSound() { SOUND.set(!SOUND.isOn()); soundButton(); }
  function soundButton() { var b = $('sound'), v = SOUND.isOn(); b.setAttribute('aria-pressed', v); b.title = v ? 'Sound is on (M)' : 'Sound is off (M)'; }
  $('split').addEventListener('input', function () { if (!both) return; both.split = this.value / 100; both.touched = true; });
  /* let go of the slider and the arrow keys walk again */
  $('split').addEventListener('pointerup', function () { this.blur(); });
  function peek(on) { var w = $('close').querySelector('.world'); if (w && scene && scene.answered && !S.eyes) w.classList.toggle('sim', !on); }
  document.addEventListener('pointerdown', function (e) { if (e.target.closest && e.target.closest('[data-do="peek"]')) peek(true); });
  ['pointerup', 'pointercancel'].forEach(function (n) { document.addEventListener(n, function () { peek(false); }); });
  /* the physical key, so walking works on any keyboard layout and with a Chinese input method switched on */
  var KEY = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' };
  var LETTER = { w: 'KeyW', a: 'KeyA', s: 'KeyS', d: 'KeyD', e: 'KeyE', m: 'KeyM' };
  function keyName(e) { return e.code || LETTER[String(e.key).toLowerCase()] || e.key; }
  document.addEventListener('keydown', function (e) {
    /* Cmd and Ctrl shortcuts (close tab, reload, bookmark) belong to the browser; a Mac also swallows the key-up under Cmd */
    if (e.metaKey || e.ctrlKey || e.altKey) { keys = {}; return; }
    if (e.target.closest && e.target.closest('[data-do="peek"]') && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); peek(true); return; }
    if (keyName(e) === 'KeyM' && !e.repeat && !$('game').hidden) { toggleSound(); return; }
    if (both) { if (e.key === 'Escape') readBack(); else if (KEY[keyName(e)] && e.target.id !== 'split') { e.preventDefault(); if (both.t >= SWEEP) keys[KEY[keyName(e)]] = true; } return; }
    if (scene) { if (e.key === 'Escape' && (!scene.answered || !($('go') || {}).hidden)) closeScene(); return; }
    if (paused) return;
    var k = keyName(e);
    if (KEY[k]) { keys[KEY[k]] = true; e.preventDefault(); }
    else if ((k === 'KeyE' || e.key === 'Enter' || e.key === ' ') && !(e.target.tagName === 'BUTTON' && k !== 'KeyE')) { var n = nearby(); if (n) { e.preventDefault(); openScene(n); } }
  });
  document.addEventListener('keyup', function (e) { var k = keyName(e); if (KEY[k]) keys[KEY[k]] = false; if (e.key === 'Meta') keys = {}; if (e.key === ' ' || e.key === 'Enter') peek(false); });
  window.addEventListener('blur', function () { keys = {}; });

  document.getElementById('filters').innerHTML = ART.filters;
  svg = $('map');
  function layer(cls) { var el = document.createElementNS(NS, 'g'); el.setAttribute('class', cls); svg.appendChild(el); return el; }
  function make(tag, parent, attrs) { var el = document.createElementNS(NS, tag), k; for (k in attrs) el.setAttribute(k, attrs[k]); parent.appendChild(el); return el; }
  var clip = make('clipPath', make('defs', svg, {}), { id: 'wave', clipPathUnits: 'userSpaceOnUse' });
  mineRect = make('rect', make('clipPath', make('defs', svg, {}), { id: 'mine', clipPathUnits: 'userSpaceOnUse' }), { width: 0, height: 0 });
  waveDisc = make('circle', clip, { r: 0 }); waveRest = make('rect', clip, { width: 0, height: 0 });
  base = layer('ground'); live = layer('moving'); truth = layer('truth'); air = layer('air'); glow = layer('lamps'); top = layer('marks');
  truth.setAttribute('clip-path', 'url(#wave)'); truthBase = make('g', truth, {}); truthLive = make('g', truth, {});
  soundButton(); if (!SOUND.supported) $('sound').hidden = true;
  if (window.ResizeObserver) { var watcher = new ResizeObserver(remeasure); ['stage', 'todo', 'revealBar'].forEach(function (id) { watcher.observe($(id)); }); }
  window.addEventListener('resize', remeasure);

  /* the title page: the same town, shown as whichever eyes you point at */
  var backs = {}, shownBack = null, backTimer = 0;
  function backdrop(type) {
    if (type === shownBack) return;
    if (!backs[type]) {
      var id = 'z' + type, m = TOWN.town(id) + TOWN.cover('meeting', 1);
      CARS.forEach(function (k) { m += '<g transform="translate(' + k.x + ' ' + k.y + ')">' + TOWN.car(k) + '</g>'; });
      WALKERS.forEach(function (n) { m += '<g transform="translate(' + n.x + ' ' + n.y + ') scale(' + SIZE + ')">' + TOWN.person(n.c, undefined, n.who) + '</g>'; });
      backs[type] = make('g', $('backdrop'), {});
      backs[type].innerHTML = type === 'normal' ? m : m.replace(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])/g, function (h) { return sim(h, type); });
    }
    if (shownBack) backs[shownBack].style.display = 'none';
    backs[type].style.display = ''; shownBack = type;
  }
  /* sweeping the pointer across the buttons should not redraw the town for each one it crosses */
  function backSoon(type) { clearTimeout(backTimer); backTimer = setTimeout(function () { backdrop(type); }, 110); }
  var SWATCH = ['#e23b2e', '#f4a000', '#5faa3a', '#3a86ff', '#b45aa0'];
  [].forEach.call(document.querySelectorAll('#start [data-type]'), function (btn) {
    var type = btn.getAttribute('data-type'); if (!MATRIX[type]) return;
    btn.insertAdjacentHTML('beforeend', '<span class="sw" aria-hidden="true">' + SWATCH.map(function (h) { return '<i style="background:' + sim(h, type) + '"></i>'; }).join('') + '</span>');
    ['pointerenter', 'focus'].forEach(function (n) { btn.addEventListener(n, function () { backSoon(type); }); });
    ['pointerleave', 'blur'].forEach(function (n) { btn.addEventListener(n, function () { backSoon('normal'); }); });
  });
  backdrop('normal');
  if ($('backdrop').pauseAnimations) $('backdrop').pauseAnimations();      /* a still picture behind the card */
  svg.addEventListener('pointermove', function (e) { if (both && dragging) slideTo(e); });
  ['pointerup', 'pointercancel'].forEach(function (n) { document.addEventListener(n, function () { dragging = false; }); });
  svg.addEventListener('pointerdown', function (e) {
    if ((paused && !(both && both.t >= SWEEP)) || e.button > 0 || e.ctrlKey) return;      /* not a right click, nor a Mac control-click */
    var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; var m = svg.getScreenCTM(), q = pt.matrixTransform(m.inverse());
    if (both) {
      /* take hold of the line to move it; tap anywhere else to walk there */
      var finger = e.pointerType === 'touch', off = Math.abs(q.x - W * both.split) * m.a, knob = Math.hypot(off, (q.y - Math.max(view.y, 0) - Math.min(view.h, H) / 2) * m.a);
      if (off < (finger ? 14 : 12) || knob < (finger ? 28 : 22)) { dragging = true; try { svg.setPointerCapture(e.pointerId); } catch (x) {} slideTo(e); }
      else walkTo(q.x, q.y, null);
      return;
    }
    /* a tap on a marker or its place walks there and opens it */
    var target = null; SCENES.forEach(function (id) { if (S.did[id]) return; var p = nearestSpot(id); if (Math.hypot(p[0] - q.x, p[1] - q.y) < 40 || Math.hypot(p[0] - q.x, p[1] - 112 - q.y) < 36) target = id; });
    $('todo').classList.remove('open');
    if (target && !available(target)) { toast(why(target)); return; }
    if (target) { var p = nearestSpot(target); walkTo(p[0], p[1], target); } else { if (!onPath(q.x, q.y)) nudge(); walkTo(q.x, q.y, null); }
  });
  requestAnimationFrame(tick);
  /* ---------- inside the story: no title page, and the finished day is handed back ---------- */
  var QUERY = {};
  location.search.slice(1).split('&').forEach(function (p) { var kv = p.split('='); if (kv[0]) QUERY[kv[0]] = kv[1] || ''; });
  var EMBED = QUERY.embed === '1' && window.parent !== window;
  function tell(msg) { window.parent.postMessage(msg, '*'); }
  if (EMBED) {
    [].forEach.call(document.querySelectorAll('#start [data-type]'), function (btn) {
      btn.addEventListener('click', function () {
        var type = btn.getAttribute('data-type'), selected = type;
        if (type === 'secret') {
          var r = Math.random();
          selected = r < 0.55 ? 'deutan' : r < 0.85 ? 'protan' : r < 0.95 ? 'tritan' : 'achro';
          window.setTimeout(function () { tell({ tte: 'type', type: selected, hidden: true }); }, 0);
        } else {
          tell({ tte: 'type', type: selected, hidden: false });
        }
      });
    });
  }
  function handBack() { SOUND.quiet(); tell({ tte: 'done', frictions: S.friction, correct: S.right, guesses: S.guesses, shirt: (S.did.w && S.did.w.pick) || null, reply: (S.did.f && S.did.f.reply) || null }); }
  /* browsers let sound start only from the player's own tap or key */
  ['pointerup', 'keydown', 'click'].forEach(function (n) { document.addEventListener(n, function () { if (!$('game').hidden) SOUND.start(); }, true); });
  if (EMBED) {
    document.body.classList.add('embed'); $('leave').hidden = false; $('revealBar').querySelector('[data-do="data"]').hidden = false;
    if (MATRIX[QUERY.type]) begin(QUERY.type, QUERY.hidden === '1');
  }
  window.FREE_GAME = { calm: function () { pace.slow = true; }, state: function () { return S; }, route: route, open: openScene, spot: SPOT, step: step, onPath: onPath, paint: function () { view.snap = true; camTo(0, 0); paintTown(); hud(); todo(); }, reveal: function () { return both; }, view: function () { return view; } };
})();

