/* Small helpers shared by the chart wall, the Browse chapter and the research chart.
   ES5, no dependencies. */
var TTEUI = (function () {
  'use strict';
  var NAMES = { protan: 'Protanopia', deutan: 'Deuteranopia', tritan: 'Tritanopia', normal: 'Typical vision' };
  var TYPES = ['protan', 'deutan', 'tritan'];
  var FILL = { protan: '#ff5b4a', deutan: '#7fd36b', tritan: '#46a6ff' };
  var PAT = { protan: 'url(#pat-hatch)', deutan: 'url(#pat-dots)', tritan: 'url(#pat-cross)' };

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function $(id) { return document.getElementById(id); }
  function typeList(types) { return types.map(function (x) { return NAMES[x]; }).join(' / '); }
  function reduced() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }

  /* one flagged pair -> one list row. f = {a, b, types, sev, sim:{protan:[a,b],...}} */
  /* how bad a flagged pair is for ONE type of eye (the pair's own grade is its worst type) */
  function eyeSev(f, eye) {
    if (!f.sim || !f.sim[eye] || typeof CVD === 'undefined') return f.sev;
    function lab(h) { var v = parseInt(h.slice(1), 16); return CVD.rgb2lab((v >> 16) & 255, (v >> 8) & 255, v & 255); }
    return CVD.deltaE(lab(f.sim[eye][0]), lab(f.sim[eye][1])) < CVDAnalyse.CONFIG.HIGH_DE_MAX ? 'high' : 'mid';
  }
  function pairLi(f, eye) {
    var hit = eye !== 'normal' && f.types.indexOf(eye) >= 0;
    var ca = eye === 'normal' ? f.a : f.sim[eye][0];
    var cb = eye === 'normal' ? f.b : f.sim[eye][1];
    var maybe = f.t === 'b', soft = f.sev === 'soft' || maybe, near = (hit && !soft ? eyeSev(f, eye) : f.sev) === 'high';
    var status = eye === 'normal' ? ((maybe ? 'A closer call for ' : 'Affects ') + typeList(f.types)) : (hit ? (maybe ? 'A closer call: may merge for these eyes' : soft ? 'Hue merges; only lightness separates' : near ? 'Nearly identical for these eyes' : 'Harder to tell apart for these eyes') : 'Still distinct for these eyes');
    var sev = maybe ? 'real colours, but only one of two simulations says they merge' : soft ? 'hue merges, only lightness separates them' : f.sev === 'high' ? 'nearly identical' : 'harder to tell apart, some lightness difference remains';
    return '<li class="apair' + (hit ? ' hit' : '') + (soft ? ' soft' : '') + '"><div class="aswatches" aria-hidden="true">' +
      '<span class="asw" style="background:' + ca + '"><i>A</i></span><span class="asw b" style="background:' + cb + '"><i>B</i></span></div>' +
      '<div class="ameta"><b>' + esc(f.a) + ' ↔ ' + esc(f.b) + '</b><span class="st">' + esc(status) + '</span>' + (eye === 'normal' ? ' · ' + esc(sev) : '') + '</div></li>';
  }
  function foundText(n, nHigh, nSoft) {
    nHigh = nHigh || 0; nSoft = nSoft || 0;
    var tail = nSoft ? ' ' + (nSoft === 1 ? '1 more pair is' : nSoft + ' more pairs are') + ' kept apart by lightness alone (listed below).' : '';
    if (n === 0) return (nSoft ? 'No colour pair loses its difference outright.' : 'No colour pair loses its difference for any of the three types.') + tail;
    return (n === 1 ? '1 colour pair loses much of its difference' : n + ' colour pairs lose much of their difference') + ' for at least one type of colour vision' +
      (nHigh ? '; ' + (nHigh === n && n > 1 ? 'all of them' : nHigh + ' of them') + ' become nearly identical.' : '; none become nearly identical.') + tail;
  }
  /* the result summary: a short title, one muted line, and small chips with a shape so colour is never the only cue */
  function chip(kind, text) { return '<span class="chip ' + kind + '"><i aria-hidden="true"></i>' + text + '</span>'; }
  function summaryHtml(n, nHigh, nSoft, extra) {
    nHigh = nHigh || 0; nSoft = nSoft || 0; extra = extra || {};
    var title, sub = '', chips = [];
    if (!n && !nSoft && !(extra.close)) { title = 'No colour pair loses its difference'; sub = extra.eye ? 'for ' + extra.eye + '.' : 'It holds up for all three types of colour vision.'; }
    else {
      title = n ? (n === 1 ? '1 colour pair loses much of its difference' : n + ' colour pairs lose much of their difference') : 'No colour pair loses its difference outright';
      sub = n ? (extra.eye ? 'for ' + extra.eye : 'for at least one type of colour vision') : '';
      if (nHigh) chips.push(chip('hi', nHigh + ' nearly identical'));
      if (n - nHigh > 0) chips.push(chip('mid', (n - nHigh) + ' harder to tell apart'));
      if (nSoft) chips.push(chip('lt', nSoft + ' kept apart by lightness alone'));
      if (extra.close) chips.push(chip('cl', extra.close + (extra.close === 1 ? ' pair already too close for everyone' : ' pairs already too close for everyone')));
    }
    return '<span class="sum-t">' + title + '</span>' + (sub ? '<span class="sum-s">' + sub + '</span>' : '') + (chips.length ? '<span class="sum-chips">' + chips.join('') + '</span>' : '');
  }
  /* grouped bar chart into an <svg>. groups: [{label, values:[v for each TYPE], texts:[optional label]}]
     Every bar = colour + pattern + printed value. Sizes itself to the svg's box so text stays readable on phones. */
  function groupedBars(svg, groups, maxV, opts) {
    opts = opts || {};
    var boxW = svg.getBoundingClientRect().width, W = boxW > 200 ? Math.round(boxW) : 640;
    var narrow = W < 520, left = narrow ? 30 : 44, right = 12, top = narrow ? 74 : 50, base = narrow ? 250 : 236, ph = base - top, H = base + 44;
    var gw = (W - left - right) / groups.length, gap = narrow ? 3 : 8;
    var bw = Math.max(10, Math.min(34, Math.floor((gw - 12 - 2 * gap) / 3)));
    var s = '<title id="' + svg.id + 'T">' + esc(opts.title || '') + '</title><desc id="' + svg.id + 'D">' + esc(opts.desc || '') + '</desc>';
    var step = opts.step || 1, suf = opts.suffix || '';
    for (var g = 0; g <= maxV; g += step) {
      var y = base - ph * g / maxV;
      s += '<line x1="' + left + '" x2="' + (W - right) + '" y1="' + y + '" y2="' + y + '" stroke="rgba(255,255,255,' + (g === 0 ? '.45' : '.11') + ')"/>';
      s += '<text x="' + (left - 8) + '" y="' + (y + 4) + '" text-anchor="end">' + g + suf + '</text>';
    }
    var lx = left, ly = 8;
    TYPES.forEach(function (x) {
      var w = 30 + NAMES[x].length * 8 + 22;
      if (lx + w > W - right && lx > left) { lx = left; ly += 24; }
      s += '<g><rect x="' + lx + '" y="' + ly + '" width="22" height="16" rx="3" fill="' + FILL[x] + '"/><rect x="' + lx + '" y="' + ly + '" width="22" height="16" rx="3" fill="' + PAT[x] + '"/></g>';
      s += '<text x="' + (lx + 30) + '" y="' + (ly + 13) + '">' + NAMES[x] + '</text>';
      lx += w;
    });
    groups.forEach(function (grp, gi) {
      var cx = left + gw * gi + gw / 2, x0 = cx - (3 * bw + 2 * gap) / 2;
      TYPES.forEach(function (x, k) {
        var v = grp.values[k], h = ph * v / maxV, bx = x0 + k * (bw + gap), by = base - h;
        s += '<g class="barg" tabindex="0"><title>' + esc(grp.label + ' · ' + NAMES[x] + ': ' + (grp.texts ? grp.texts[k] : v) + ' charts') + '</title>' +
             '<rect class="bar" x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + Math.max(h, 0) + '" fill="' + FILL[x] + '"/>' +
             '<rect class="bar" x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + Math.max(h, 0) + '" fill="' + PAT[x] + '"/></g>';
        /* on a phone the bars are too close for a number over each; the numbers stay in the tooltip and the description */
        if (bw >= 24) s += '<text class="val" x="' + (bx + bw / 2) + '" y="' + (by - 6) + '">' + (grp.texts ? grp.texts[k] : v) + '</text>';
      });
      s += '<text x="' + cx + '" y="' + (base + 24) + '" text-anchor="middle">' + esc(narrow ? grp.label.replace(/ \(\d+\)$/, '') : grp.label) + '</text>';
    });
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.innerHTML = s;
  }
  return { NAMES: NAMES, TYPES: TYPES, FILL: FILL, PAT: PAT, esc: esc, $: $, typeList: typeList, reduced: reduced,
           pairLi: pairLi, foundText: foundText, summaryHtml: summaryHtml, eyeSev: eyeSev, groupedBars: groupedBars };
})();
