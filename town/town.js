/* The drawings: town, people, cars, markers. Everything is written in true colours (hex only), so the game can turn
   any of it into what each kind of eye sees. ES5. */
window.TOWN = (function () {
  'use strict';
  var W = 1600, H = 1080;
  function r(x, y, w, h, fill, extra) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '" ' + (extra || '') + '/>'; }
  function c(x, y, rad, fill, extra) { return '<circle cx="' + x + '" cy="' + y + '" r="' + rad + '" fill="' + fill + '" ' + (extra || '') + '/>'; }
  function el(x, y, rx, ry, fill, extra) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '" ' + (extra || '') + '/>'; }
  function p(d, fill, extra) { return '<path d="' + d + '" fill="' + fill + '" ' + (extra || '') + '/>'; }
  function line(d, stroke, width, extra) { return '<path d="' + d + '" fill="none" stroke="' + stroke + '" stroke-width="' + width + '" stroke-linecap="round" ' + (extra || '') + '/>'; }
  function rnd(i, n) { var x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); }
  function shadow(x, y, w, h, rx) { return r(x + 16, y + 18, w, h, '#0d1a12', 'rx="' + (rx || 10) + '" opacity=".28"'); }
  function plaque(x, y, text, size) {
    var w = text.length * (size || 13) * 0.86 + 26;
    return r(x - w / 2, y - 17, w, 25, '#1c1a24', 'rx="12.5" opacity=".82"') + '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-family="monospace" font-size="' + (size || 13) + '" letter-spacing="2.5" fill="#f7f1e4">' + text + '</text>';
  }
  function tree(x, y, k) {
    k = k || 1;
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')">' + el(14, 22, 38, 24, '#0d1a12', 'opacity=".28"') + r(-5, 6, 10, 24, '#6e4a30', 'rx="3"') +
      '<g>' + c(0, -4, 32, '#356f38') + c(-20, 6, 21, '#418244') + c(19, 5, 22, '#2f6535') + c(-8, -20, 20, '#4f9549') + c(12, -17, 16, '#63a954') + c(-14, -24, 9, '#80c262') + c(6, 8, 14, '#418244') +
      '<animateTransform attributeName="transform" type="rotate" values="0 0 20; 1.6 0 20; 0 0 20; -1.6 0 20; 0 0 20" dur="' + (5 + (x % 4)) + 's" repeatCount="indefinite"/></g></g>';
  }
  function flower(x, y, col, k) {
    var s = '', i; k = k || 1;
    for (i = 0; i < 5; i++) s += c((x + Math.cos(i * 1.2566) * 4.2 * k).toFixed(1), (y + Math.sin(i * 1.2566) * 4.2 * k).toFixed(1), 3.3 * k, col);
    return s + c(x, y, 2.4 * k, '#ffd84d');
  }
  function bush(x, y) { return el(x + 6, y + 9, 22, 12, '#0d1a12', 'opacity=".25"') + c(x - 11, y + 2, 12, '#3b7a3d') + c(x + 11, y + 3, 11, '#356f38') + c(x, y - 4, 15, '#4d8f46') + c(x - 4, y - 9, 5, '#74b45c'); }
  function plant(x, y) { return el(x + 5, y + 14, 16, 7, '#0d1a12', 'opacity=".25"') + p('M' + (x - 12) + ' ' + y + ' h24 l-4 18 h-16z', '#c7744f') + r(x - 14, y - 3, 28, 6, '#dc8b63', 'rx="3"') + c(x - 7, y - 10, 9, '#3f8a4a') + c(x + 8, y - 11, 9, '#4f9f52') + c(x, y - 19, 10, '#66b35a'); }
  function wallSet(list, top, side) {
    return list.map(function (w) { return r(w[0], w[1] + 8, w[2], w[3], side, 'rx="3"'); }).join('') + list.map(function (w) { return r(w[0], w[1], w[2], w[3], top, 'rx="3"') + r(w[0] + 2, w[1] + 2, Math.max(0, w[2] - 4), 2, '#ffffff', 'opacity=".45"'); }).join('');
  }
  function windowPane(x, y, w, h) { return r(x, y, w, h, '#8fd0ee', 'rx="2" stroke="#f7f1e4" stroke-width="2"') + line('M' + (x + 4) + ' ' + (y + h - 3) + ' l' + (h - 4) + ' -' + (h - 6), '#ffffff', 2, 'opacity=".7"'); }
  /* a tree outside the town: it only shows when the camera stands back, so it does not need to sway */
  function grove(x, y, k) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')">' + el(14, 22, 38, 24, '#0d1a12', 'opacity=".26"') + c(0, -4, 32, '#356f38') + c(-20, 6, 21, '#418244') + c(19, 5, 22, '#2f6535') + c(-8, -20, 20, '#4f9549') + c(12, -17, 16, '#63a954') + '</g>'; }
  function smoke(x, y) { var s = '', i; for (i = 0; i < 4; i++) { var b = ' begin="-' + (i * 1.15) + 's" dur="4.6s" repeatCount="indefinite"'; s += '<circle cx="' + x + '" cy="' + y + '" r="4" fill="#f4f1ea" opacity="0"><animate attributeName="cy" values="' + y + ';' + (y - 62) + '"' + b + '/><animate attributeName="cx" values="' + x + ';' + (x + 8) + ';' + (x + 30) + '"' + b + '/><animate attributeName="r" values="4;15"' + b + '/><animate attributeName="opacity" values="0;.62;0" keyTimes="0;.18;1"' + b + '/></circle>'; } return s; }
  var LAMPS = [[44, 408], [548, 408], [880, 408], [1450, 408], [150, 652], [852, 652], [1580, 652]];
  function lampPost(x, y) { return el(x + 14, y + 4, 18, 5, '#0d1a12', 'opacity=".25"') + r(x - 3, y - 74, 6, 78, '#2c2f3a', 'rx="3"') + r(x - 9, y - 1, 18, 7, '#2c2f3a', 'rx="3"') + p('M' + (x - 12) + ' ' + (y - 74) + ' h24 l-5 -13 h-14z', '#2c2f3a') + el(x, y - 71, 9, 5, '#ffe9ac'); }

  function defs(id) {
    function pat(n, w, h, body) { return '<pattern id="' + id + n + '" width="' + w + '" height="' + h + '" patternUnits="userSpaceOnUse">' + body + '</pattern>'; }
    return '<defs>' +
      pat('pave', 44, 28, r(0, 0, 44, 28, '#b4aa9b') + line('M0 0.5H44M0 14.5H44M12 0V14M34 14V28', '#9b9285', 1.4)) +
      pat('wood', 70, 24, r(0, 0, 70, 24, '#a9774f') + r(0, 0, 70, 11, '#b28057') + line('M0 12H70M0 23.5H70M22 0V12M52 12V24', '#8a5e3d', 1.3)) +
      pat('tile', 34, 34, r(0, 0, 34, 34, '#e6dcc6') + r(0, 0, 17, 17, '#d3c7ad') + r(17, 17, 17, 17, '#d3c7ad')) +
      pat('carpet', 18, 18, r(0, 0, 18, 18, '#5a6785') + c(4, 4, 1.3, '#6b7999') + c(13, 13, 1.3, '#4d5974')) +
      pat('plum', 18, 18, r(0, 0, 18, 18, '#544a78') + c(4, 4, 1.3, '#665b8e') + c(13, 13, 1.3, '#463d66')) +
      pat('shop', 40, 40, r(0, 0, 40, 40, '#8a749c') + r(0, 0, 20, 20, '#7c678d') + r(20, 20, 20, 20, '#7c678d')) +
      pat('plat', 38, 38, r(0, 0, 38, 38, '#bcb6ac') + line('M0 .5H38M.5 0V38', '#a29c92', 1.3)) +
      '<linearGradient id="' + id + 'water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8bd3ea"/><stop offset="1" stop-color="#2f78a8"/></linearGradient>' +
      '<linearGradient id="' + id + 'steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#aeb6c6"/><stop offset=".5" stop-color="#e3e8f2"/><stop offset="1" stop-color="#9aa2b4"/></linearGradient>' +
      '<radialGradient id="' + id + 'grass" gradientUnits="userSpaceOnUse" cx="740" cy="480" r="1150"><stop offset="0" stop-color="#6fa356"/><stop offset="1" stop-color="#447440"/></radialGradient>' +
      '<radialGradient id="' + id + 'halo"><stop offset="0" stop-color="#8dffab" stop-opacity=".75"/><stop offset="1" stop-color="#8dffab" stop-opacity="0"/></radialGradient>' +
      '</defs>';
  }

  function town(id) {
    var u = function (n) { return 'url(#' + id + n + ')'; };
    var o = defs(id), i, x, y;
    /* ground */
    o += r(-1200, -800, 4000, 2700, u('grass'));
    for (i = 0; i < 46; i++) o += el((rnd(i, 1) * W).toFixed(0), (rnd(i, 2) * H).toFixed(0), (30 + rnd(i, 3) * 70).toFixed(0), (14 + rnd(i, 4) * 30).toFixed(0), i % 2 ? '#7cb060' : '#3f6d3b', 'opacity=".22"');
    for (i = 0; i < 230; i++) { x = (rnd(i, 5) * W).toFixed(0); y = (rnd(i, 6) * H).toFixed(0); o += line('M' + x + ' ' + y + 'l3 -7 M' + x + ' ' + y + 'l-3 -6', '#8fc06a', 1.8, 'opacity=".75"'); }
    for (i = 0; i < 60; i++) o += flower(+(rnd(i, 7) * W).toFixed(0), +(rnd(i, 8) * H).toFixed(0), ['#fdf6e8', '#ffb0c4', '#fdf6e8', '#c9a4f0'][i % 4], 0.55);
    /* pavements and road */
    o += r(0, 404, W, 60, u('pave')) + r(0, 596, W, 60, u('pave')) + r(0, 404, W, 4, '#d6cdbd') + r(0, 652, W, 4, '#8f877a');
    o += r(0, 462, W, 136, '#4a4c58');
    for (i = 0; i < 260; i++) o += c((rnd(i, 9) * W).toFixed(0), (470 + rnd(i, 10) * 120).toFixed(0), 1.3, i % 2 ? '#5d5f6c' : '#3d3f49');
    o += r(0, 459, W, 7, '#ddd5c5') + r(0, 594, W, 7, '#ddd5c5') + line('M0 476H586M734 476H1600M0 584H586M734 584H1600', '#e9e5da', 2, 'opacity=".45"');
    o += '<line x1="0" y1="530" x2="1600" y2="530" stroke="#f2cf62" stroke-width="4" stroke-dasharray="34 30"/>' + r(590, 466, 140, 128, '#4a4c58');
    for (i = 0; i < 6; i++) o += r(604, 471 + i * 21, 112, 12, '#f4f0e6', 'rx="3"');
    o += r(578, 468, 7, 58, '#f4f0e6', 'opacity=".8"') + r(735, 534, 7, 58, '#f4f0e6', 'opacity=".8"') + c(330, 560, 15, '#3d3f49') + c(330, 560, 10, '#575a67') + c(1180, 500, 15, '#3d3f49') + c(1180, 500, 10, '#575a67');
    /* paths up to the doors */
    [[258, 396, 74, 14], [1176, 396, 78, 14], [232, 650, 78, 46], [1080, 650, 118, 56]].forEach(function (a) { o += r(a[0], a[1], a[2], a[3], u('pave'), 'rx="5"'); });
    o += line('M668 412C660 346 704 330 694 282S646 190 672 128S690 70 720 40', '#9c8f78', 31) + line('M668 412C660 346 704 330 694 282S646 190 672 128S690 70 720 40', '#d3c6ab', 24) + line('M668 412C660 346 704 330 694 282S646 190 672 128S690 70 720 40', '#bfb094', 3, 'stroke-dasharray="2 13"');
    /* signal: one lamp only, so its position says nothing */
    o += c(742, 388, 34, u('halo')) + el(756, 468, 18, 6, '#0d1a12', 'opacity=".3"') + r(738, 402, 8, 66, '#2c2f3a', 'rx="3"') + r(724, 370, 36, 36, '#22242e', 'rx="10"') + r(728, 374, 28, 28, '#15161d', 'rx="8"') +
      '<circle cx="742" cy="388" r="9.5" fill="#47d46a"><animate attributeName="opacity" values="1;.55;1" dur="1.6s" repeatCount="indefinite"/></circle>' + c(739, 385, 3, '#d8ffe0');

    /* ---------- home ---------- */
    for (x = 40; x <= 530; x += 20) o += r(x, 50, 7, 20, '#f1e7d2', 'rx="3"');
    for (y = 80; y <= 380; y += 20) o += r(34, y, 7, 17, '#f1e7d2', 'rx="3"');
    o += line('M40 60H537M37 80V396', '#d9ccb0', 3);
    o += shadow(60, 80, 460, 320) + r(60, 80, 460, 320, u('wood')) + r(302, 94, 204, 292, u('tile'));
    o += p('M112 94 L184 94 L232 214 L146 214Z', '#fff3c4', 'opacity=".17"') + p('M404 94 L468 94 L506 196 L440 196Z', '#fff3c4', 'opacity=".2"');
    o += r(158, 186, 118, 92, '#c8646e', 'rx="16"') + r(167, 195, 100, 74, 'none', 'rx="11" stroke="#f0c1a8" stroke-width="3"') + r(180, 208, 74, 48, '#d57c80', 'rx="8"');
    o += r(76, 248, 78, 128, '#6b472f', 'rx="10"') + r(82, 254, 66, 118, '#f3ecdf', 'rx="7"') + r(91, 261, 48, 27, '#ffffff', 'rx="11"') + r(82, 298, 66, 74, '#6c86c4', 'rx="7"') + r(82, 298, 66, 15, '#a7bbe8', 'rx="6"') + line('M96 322V366M115 322V366M134 322V366', '#8099d2', 3);
    o += r(150, 100, 80, 46, '#0d1a12', 'rx="5" opacity=".25"') + r(150, 94, 80, 46, '#7d5236', 'rx="5"') + r(155, 99, 33, 37, '#946544', 'rx="3"') + r(192, 99, 33, 37, '#946544', 'rx="3"') + c(184, 119, 3.2, '#ffe2a0') + c(196, 119, 3.2, '#ffe2a0') + r(152, 95, 76, 3, '#c29468');
    o += plant(272, 118);
    o += r(368, 101, 130, 44, '#0d1a12', 'rx="6" opacity=".2"') + r(368, 94, 128, 44, '#b99d78', 'rx="6"') + r(368, 94, 128, 34, '#f4ecdb', 'rx="6"') + c(394, 112, 11.5, '#e23b2e') + c(422, 112, 11.5, '#6fae3e') + c(390, 108, 3.5, '#ff9d90') + c(418, 108, 3.5, '#bfe08a') + line('M394 101q3 -6 8 -4M422 101q3 -6 8 -4', '#3d6b28', 3) +
      r(446, 100, 40, 24, '#c3ccd8', 'rx="6"') + r(452, 105, 28, 15, '#8f9bad', 'rx="4"') + line('M466 99v9', '#5d6779', 3) + r(374, 130, 40, 5, '#8a7256', 'rx="2"') + r(430, 130, 40, 5, '#8a7256', 'rx="2"');
    o += el(443, 296, 52, 24, '#0d1a12', 'opacity=".2"') + r(386, 268, 14, 30, '#9c6d4b', 'rx="5"') + r(473, 268, 14, 30, '#9c6d4b', 'rx="5"') + r(398, 262, 76, 44, '#c9966a', 'rx="16"') + c(422, 283, 11, '#fbf7ee') + c(422, 283, 6, '#f2c75a') + r(445, 275, 14, 15, '#d8575c', 'rx="4"') + line('M452 272q-5 -8 1 -15', '#ffffff', 2.4, 'opacity=".7"');
    o += r(266, 366, 60, 18, '#a06a55', 'rx="5"');
    o += wallSet([[60, 80, 460, 14], [60, 80, 14, 320], [506, 80, 14, 320], [60, 386, 190, 14], [340, 386, 180, 14], [292, 80, 10, 140]], '#f4ead3', '#b7a283');
    o += windowPane(112, 82, 34, 10) + windowPane(240, 82, 34, 10) + windowPane(404, 82, 64, 10);
    for (i = 0; i < 9; i++) o += flower(86 + i * 17, 410 - (i % 2) * 3, i % 2 ? '#ff7f9e' : '#fdf6e8', 0.8);
    for (i = 0; i < 8; i++) o += flower(372 + i * 18, 410 - (i % 2) * 3, i % 2 ? '#ffb347' : '#e9695f', 0.8);
    o += r(236, 396, 6, 20, '#6e4a30') + r(226, 386, 26, 16, '#d8575c', 'rx="6"') + plaque(290, 66, 'HOME', 14);

    /* ---------- park ---------- */
    o += el(792, 232, 100, 64, '#0d1a12', 'opacity=".18"') + el(784, 220, 94, 60, '#cbbfa6') + el(784, 218, 83, 51, u('water'));
    for (i = 0; i < 15; i++) o += el((784 + Math.cos(i * 0.419) * 90).toFixed(0), (220 + Math.sin(i * 0.419) * 57).toFixed(0), 9, 6, i % 2 ? '#e3d9c3' : '#a99d86');
    o += line('M730 196q16 -8 32 0M806 250q16 -8 32 0', '#e4f6ff', 2.4, 'opacity=".7"') + el(826, 204, 15, 9, '#4f9f52') + flower(828, 202, '#ffb0c4', 0.9) + el(744, 244, 12, 7, '#418244');
    o += '<g>' + el(762, 218, 15, 9.5, '#fdf8ec') + c(774, 207, 7, '#fdf8ec') + p('M779 205 l11 3 l-11 4z', '#f4a000') + c(776, 205, 1.4, '#22242e') + '<animateTransform attributeName="transform" type="translate" values="0 0; 30 9; 4 14; 0 0" dur="17s" repeatCount="indefinite"/></g>';
    o += r(704, 322, 88, 12, '#a9774f', 'rx="4"') + r(704, 338, 88, 8, '#8a5e3d', 'rx="3"') + r(712, 346, 6, 10, '#3a3d49') + r(778, 346, 6, 10, '#3a3d49');
    for (i = 0; i < 34; i++) o += flower(+(716 + rnd(i, 11) * 190).toFixed(0), +(286 + rnd(i, 12) * 26 + (i % 2) * 62).toFixed(0), ['#e9483d', '#f7b21f', '#ff8fb6', '#b478e0'][i % 4], 0.85);
    o += tree(608, 112, 1.1) + tree(918, 124, 1.15) + tree(618, 318, 1) + tree(952, 318, 1.2) + tree(566, 218, 0.8) + bush(900, 218) + bush(576, 372) + tree(998, 150, 0.85);

    /* ---------- the houses further along ---------- */
    function house(hx, hy, roof, dark) { return shadow(hx, hy, 124, 104, 8) + r(hx, hy, 124, 104, '#efe2c8', 'rx="6"') + p('M' + (hx - 8) + ' ' + (hy - 6) + 'h140v48h-140z', roof) + p('M' + (hx - 8) + ' ' + (hy + 42) + 'h140v34h-140z', dark) + line('M' + (hx - 8) + ' ' + (hy + 42) + 'h140', '#fbf3df', 3) + r(hx + 92, hy - 18, 16, 28, '#8c5a48', 'rx="2"') + windowPane(hx + 14, hy + 81, 24, 17) + windowPane(hx + 86, hy + 81, 24, 17) + r(hx + 51, hy + 79, 22, 25, '#7d5236', 'rx="3"'); }
    o += house(1424, 84, '#d46a52', '#b0503f') + house(1432, 252, '#6f8cbd', '#556f9c') + tree(1578, 232, 0.9) + bush(1400, 372) + tree(1410, 214, 0.7);

    /* ---------- shop ---------- */
    o += shadow(1040, 100, 340, 300) + r(1040, 100, 340, 300, u('shop'));
    o += r(1082, 120, 258, 42, '#0d1a12', 'rx="5" opacity=".25"') + r(1082, 114, 258, 42, '#6a4b38', 'rx="5"') + r(1086, 149, 250, 4, '#a9774f');
    for (i = 0; i < 9; i++) { x = 1093 + i * 27.4; o += r(x, 119, 18, 29, ['#2f6d33', '#c0392b', '#6b4526'][i % 3], 'rx="5"') + c(x + 9, 125, 2.6, '#1c1a24') + r(x + 2.5, 121, 3, 22, '#ffffff', 'opacity=".25" rx="1.5"'); }
    o += r(1290, 292, 62, 44, '#0d1a12', 'rx="6" opacity=".25"') + r(1290, 286, 62, 44, '#b98a63', 'rx="6"') + r(1302, 292, 28, 18, '#2c2f3a', 'rx="3"') + r(1306, 295, 20, 7, '#9fe3c0') + r(1334, 294, 12, 22, '#e8dcc4', 'rx="2"');
    o += r(1058, 200, 50, 150, '#6a4b38', 'rx="6"');
    for (i = 0; i < 4; i++) o += r(1064, 208 + i * 35, 38, 25, '#8a6a50', 'rx="3"') + c(1074, 220 + i * 35, 7.5, ['#f7b21f', '#3a86ff', '#e9483d', '#b478e0'][i]) + c(1092, 220 + i * 35, 7.5, ['#3a86ff', '#f7b21f', '#4f9f52', '#ff8fb6'][i]);
    o += r(1182, 356, 66, 28, '#d9a84f', 'rx="6" opacity=".85"') + plant(1342, 190);
    o += wallSet([[1040, 100, 340, 14], [1040, 100, 14, 300], [1366, 100, 14, 300], [1040, 386, 130, 14], [1260, 386, 120, 14]], '#f1e0ea', '#a98a9d');
    o += windowPane(1064, 388, 84, 10) + windowPane(1280, 388, 70, 10);
    for (i = 0; i < 12; i++) { x = 1040 + i * 28.35; o += c(x + 14.2, 96, 14.2, i % 2 ? '#e05a72' : '#fbf5ea') + r(x, 62, 28.6, 34, i % 2 ? '#e05a72' : '#fbf5ea'); }
    o += r(1040, 60, 340, 6, '#a83e55', 'rx="3"') + plaque(1210, 48, 'SHOP · AISLE 3', 13);

    /* ---------- office ---------- */
    function desk(dx, dy, mine) {
      return el(dx + 48, dy - 12, 17, 15, '#2c2f3a') + el(dx + 48, dy - 15, 14, 11, mine ? '#e2a04a' : '#4d566e') + r(dx, dy + 6, 96, 44, '#0d1a12', 'rx="7" opacity=".22"') + r(dx, dy, 96, 44, mine ? '#d3a76f' : '#a98d74', 'rx="7"') + r(dx + 3, dy + 3, 90, 3, '#ffffff', 'opacity=".3"') +
        r(dx + 24, dy + 7, 48, 28, '#1d1f29', 'rx="4"') + r(dx + 31, dy + 13, 34, 6, '#c77e6d', 'rx="2"') + r(dx + 31, dy + 23, 34, 6, '#749468', 'rx="2"') + r(dx + 77, dy + 14, 12, 13, mine ? '#f4f0e6' : '#8fb4e8', 'rx="4"') + r(dx + 6, dy + 12, 13, 18, '#f4f0e6', 'rx="2"');
    }
    o += shadow(60, 690, 760, 350) + r(60, 690, 760, 350, u('carpet')) + r(574, 704, 232, 322, u('plum'));
    o += p('M98 704 L170 704 L250 840 L160 840Z', '#e6f4ff', 'opacity=".1"') + p('M360 704 L432 704 L512 840 L422 840Z', '#e6f4ff', 'opacity=".1"');
    o += r(150, 846, 300, 70, '#7d89a8', 'rx="30" opacity=".35"');
    o += desk(168, 780) + desk(334, 780) + desk(168, 940, true) + desk(334, 940);
    o += r(622, 710, 140, 30, '#0d1a12', 'opacity=".25" rx="4"') + r(618, 702, 148, 34, '#3a3d49', 'rx="4"') + r(622, 705, 140, 28, '#fbf8ef', 'rx="2"') + r(640, 712, 14, 18, '#e23b2e') + r(660, 716, 14, 14, '#f4b400') + r(680, 708, 14, 22, '#6fae3e') + r(700, 718, 14, 12, '#3a86ff') + r(720, 714, 14, 16, '#b06fd1');
    [[620, 876], [620, 944], [764, 876], [764, 944]].forEach(function (a) { o += c(a[0] + 3, a[1] + 5, 15, '#0d1a12', 'opacity=".22"') + c(a[0], a[1], 15, '#c9cfdd') + c(a[0], a[1], 10, '#8f98ad'); });
    o += r(646, 858, 100, 120, '#0d1a12', 'rx="34" opacity=".25"') + r(642, 850, 100, 120, '#9c6d4b', 'rx="34"') + r(650, 858, 84, 104, '#b58260', 'rx="28"') + r(674, 880, 34, 24, '#2c2f3a', 'rx="3"') + r(678, 884, 26, 16, '#8fd0ee') + c(690, 936, 8, '#fbf7ee');
    o += plant(108, 736) + plant(506, 998) + plant(790, 1000) + r(470, 730, 36, 30, '#0d1a12', 'rx="6" opacity=".25"') + r(466, 724, 30, 32, '#e8eef8', 'rx="5"') + r(470, 708, 22, 20, '#8fd0ee', 'rx="7"') + c(475, 742, 2.6, '#3f84e0') + c(487, 742, 2.6, '#d8453c');
    o += wallSet([[60, 690, 160, 14], [320, 690, 500, 14], [60, 690, 14, 350], [60, 1026, 760, 14], [806, 690, 14, 350], [560, 690, 14, 162], [560, 940, 14, 100]], '#e3e7f1', '#98a0b6');
    for (i = 0; i < 6; i++) o += windowPane(108 + i * 74, 1028, 48, 10);
    o += windowPane(340, 692, 80, 10) + windowPane(450, 692, 80, 10) + r(562, 838, 10, 10, '#ffb24a', 'rx="5"');
    o += plaque(216, 1012, 'YOU', 10) + plaque(382, 1012, 'MEI', 10);
    o += plaque(150, 678, 'OFFICE', 14) + plaque(690, 1012, 'MEETING ROOM', 11) + plaque(516, 838, 'LIFT', 11);

    /* ---------- a square with a fountain ---------- */
    o += el(948, 868, 118, 150, u('pave')) + el(948, 868, 118, 150, 'none', 'stroke="#d6cdbd" stroke-width="5"');
    o += el(954, 876, 56, 44, '#0d1a12', 'opacity=".22"') + el(948, 866, 56, 44, '#d9d0bd') + el(948, 864, 44, 33, u('water')) + el(948, 860, 13, 9, '#d9d0bd') +
      '<ellipse cx="948" cy="862" rx="14" ry="10" fill="none" stroke="#e4f6ff" stroke-width="2.4"><animate attributeName="rx" values="12;40" dur="2.6s" repeatCount="indefinite"/><animate attributeName="ry" values="8;29" dur="2.6s" repeatCount="indefinite"/><animate attributeName="opacity" values=".9;0" dur="2.6s" repeatCount="indefinite"/></ellipse>' +
      line('M948 856q-14 -34 -24 -6M948 856q14 -34 24 -6M948 856v-34', '#dff4ff', 3, 'opacity=".85"');
    function parasol(px, py, col) { var s = el(px + 14, py + 22, 40, 22, '#0d1a12', 'opacity=".24"'), k; for (k = 0; k < 8; k++) s += p('M' + px + ' ' + py + 'L' + (px + Math.cos(k * 0.7854) * 36).toFixed(1) + ' ' + (py + Math.sin(k * 0.7854) * 36).toFixed(1) + 'A36 36 0 0 1 ' + (px + Math.cos((k + 1) * 0.7854) * 36).toFixed(1) + ' ' + (py + Math.sin((k + 1) * 0.7854) * 36).toFixed(1) + 'Z', k % 2 ? col : '#fbf5ea'); return s + c(px, py, 5, '#6a4b38'); }
    o += parasol(904, 760, '#e9695f') + parasol(1004, 972, '#4f9a8d') + tree(1016, 756, 0.95) + tree(878, 982, 1) + bush(1046, 878) + tree(850, 724, 0.65);

    /* ---------- station ---------- */
    o += shadow(1080, 700, 480, 340) + r(1080, 700, 480, 262, u('plat')) + r(1080, 936, 480, 12, '#f7bd1e');
    for (i = 0; i < 40; i++) o += c(1086 + i * 12, 942, 2.2, '#c89200');
    o += r(1080, 948, 480, 14, '#8f887d') + r(1080, 962, 480, 90, '#4a4540');
    for (i = 0; i < 120; i++) o += c((1082 + rnd(i, 13) * 474).toFixed(0), (966 + rnd(i, 14) * 82).toFixed(0), 2.2, i % 2 ? '#6b645c' : '#383430');
    for (i = 0; i < 16; i++) o += r(1084 + i * 30, 970, 10, 74, '#7a5a43', 'rx="2"');
    o += r(1080, 982, 480, 6, '#cfd3dc') + r(1080, 1030, 480, 6, '#cfd3dc');
    var train = r(8, 10, 300, 58, '#0d1a12', 'rx="20" opacity=".3"') + r(0, 0, 300, 58, '#eceef4', 'rx="18"') + r(0, 40, 300, 9, '#22b45a') + r(6, 4, 288, 4, '#ffffff', 'rx="2"');
    for (i = 0; i < 5; i++) train += r(22 + i * 54, 12, 38, 22, '#31374a', 'rx="6"') + r(26 + i * 54, 15, 14, 7, '#8fd0ee', 'rx="2" opacity=".8"');
    train += c(293, 24, 4, '#fff3b0') + c(7, 24, 4, '#e9695f');
    o += '<svg x="1080" y="962" width="480" height="92" viewBox="1080 962 480 92"><g><g transform="translate(1100 976)">' + train + '</g><animateTransform attributeName="transform" type="translate" values="-900 0; 0 0; 0 0; 900 0; 900 0" keyTimes="0;.22;.55;.76;1" dur="16s" repeatCount="indefinite"/></g></svg>';
    o += r(1316, 730, 150, 40, '#0d1a12', 'rx="6" opacity=".25"') + r(1316, 724, 150, 40, '#171923', 'rx="6" stroke="#cfd3dc" stroke-width="3"') + line('M1328 744H1454', '#3a86ff', 5) + line('M1392 730V759', '#22c55e', 5) + line('M1336 732L1372 758', '#ff4d4d', 5) + c(1356, 744, 3.5, '#ffffff') + c(1392, 744, 4.5, '#ffffff') + c(1430, 744, 3.5, '#ffffff');
    o += r(1440, 826, 60, 22, '#0d1a12', 'rx="5" opacity=".25"') + r(1440, 820, 60, 9, '#a9774f', 'rx="3"') + r(1440, 833, 60, 9, '#a9774f', 'rx="3"') + r(1445, 842, 5, 8, '#3a3d49') + r(1490, 842, 5, 8, '#3a3d49');
    o += r(1522, 726, 6, 46, '#3a3d49') + c(1525, 724, 17, '#fbf8ef', 'stroke="#3a3d49" stroke-width="4"') + line('M1525 724v-10M1525 724l8 4', '#3a3d49', 2.6);
    o += r(1274, 696, 232, 22, '#2f7f74', 'rx="6"');
    for (i = 0; i < 9; i++) o += r(1280 + i * 25.4, 696, 12, 22, '#46a192');
    o += r(1286, 718, 6, 18, '#3a3d49') + r(1488, 718, 6, 18, '#3a3d49') + plaque(1320, 678, 'CITY METRO', 14);

    LAMPS.forEach(function (a) { o += lampPost(a[0], a[1]); });
    o += tree(1048, 1048, 0.8) + bush(30, 668) + tree(30, 720, 0.9) + tree(24, 990, 1) + bush(540, 668) + bush(780, 668) + tree(1575, 60, 0.8);
    /* beyond the east edge, which shows when the camera makes room for the task list */
    [[1662, 128, 1], [1780, 250, 1.15], [1648, 372, 0.8], [1702, 700, 1.1], [1836, 770, 0.9], [1640, 868, 0.95], [1766, 930, 1.2], [1656, 1040, 0.85], [1880, 420, 1], [1900, 1010, 1]].forEach(function (a) { o += tree(a[0], a[1], a[2]); });
    o += r(1598, 404, 1202, 60, u('pave')) + r(1598, 596, 1202, 60, u('pave')) + r(1598, 462, 1202, 136, '#4a4c58') + r(1598, 459, 1202, 7, '#ddd5c5') + r(1598, 594, 1202, 7, '#ddd5c5') + '<line x1="1620" y1="530" x2="2800" y2="530" stroke="#f2cf62" stroke-width="4" stroke-dasharray="34 30"/>';
    o += bush(1632, 668) + bush(1760, 392) + bush(1612, 760);
    /* and the other three sides */
    o += r(-1200, 404, 1202, 60, u('pave')) + r(-1200, 596, 1202, 60, u('pave')) + r(-1200, 462, 1202, 136, '#4a4c58') + r(-1200, 459, 1202, 7, '#ddd5c5') + r(-1200, 594, 1202, 7, '#ddd5c5') + '<line x1="-1200" y1="530" x2="-20" y2="530" stroke="#f2cf62" stroke-width="4" stroke-dasharray="34 30"/>';
    for (i = 0; i < 150; i++) {
      x = Math.round(-760 + rnd(i, 15) * 3100); y = Math.round(-520 + rnd(i, 16) * 2100);
      if (x > -46 && x < 1960 && y > -46 && y < 1112) continue;
      if (y > 372 && y < 700) continue;
      o += grove(x, y, +(0.75 + rnd(i, 17) * 0.55).toFixed(2));
    }
    o += line('M-1200 476H0M-1200 584H0M1600 476H2800M1600 584H2800', '#e9e5da', 2, 'opacity=".45"');
    for (i = 0; i < 300; i++) { x = Math.round(-700 + rnd(i, 22) * 3000); y = Math.round(-480 + rnd(i, 23) * 2000); if ((x > 0 && x < W && y > 0 && y < H) || (y > 392 && y < 668)) continue; o += line('M' + x + ' ' + y + 'l3 -7 M' + x + ' ' + y + 'l-3 -6', '#8fc06a', 1.8, 'opacity=".7"'); }
    o += smoke(1524, 64) + smoke(1532, 232);
    return o;
  }

  /* what lights up when the sun is low */
  function lights(id) {
    var o = '<defs><radialGradient id="' + id + 'glow"><stop offset="0" stop-color="#ffdf8f" stop-opacity=".85"/><stop offset="1" stop-color="#ffdf8f" stop-opacity="0"/></radialGradient></defs>';
    LAMPS.forEach(function (a) { o += c(a[0], a[1] - 68, 62, 'url(#' + id + 'glow)') + el(a[0], a[1] + 2, 54, 20, 'url(#' + id + 'glow)'); });
    [[129, 88], [257, 88], [436, 88], [1106, 394], [1315, 394], [1438, 174], [1510, 174], [1446, 342], [1518, 342], [380, 697], [490, 697]].forEach(function (a) { o += c(a[0], a[1], 34, 'url(#' + id + 'glow)'); });
    /* fireflies over the park */
    for (var i = 0; i < 18; i++) {
      var fx = Math.round(590 + rnd(i, 18) * 390), fy = Math.round(100 + rnd(i, 19) * 280), dur = (2.4 + rnd(i, 20) * 3).toFixed(1);
      o += '<circle cx="' + fx + '" cy="' + fy + '" r="2.6" fill="#eaff9c"><animate attributeName="opacity" values="0;1;0" dur="' + dur + 's" begin="-' + (rnd(i, 21) * 5).toFixed(1) + 's" repeatCount="indefinite"/><animate attributeName="cx" values="' + fx + ';' + (fx + 26) + ';' + (fx - 14) + ';' + fx + '" dur="' + (dur * 3) + 's" repeatCount="indefinite"/><animate attributeName="cy" values="' + fy + ';' + (fy - 20) + ';' + (fy + 8) + ';' + fy + '" dur="' + (dur * 2.4).toFixed(1) + 's" repeatCount="indefinite"/></circle>';
    }
    return o;
  }

  /* ---------- people: one calm face, whatever happened ---------- */
  var HAIR = [
    'M-17 -68 q-2 -22 19 -21 q19 0 16 22 q-7 -12 -18 -11 q-9 0 -17 10z',
    'M-17 -66 q-4 -24 17 -23 q22 0 17 24 l-3 8 q0 -20 -14 -20 q-12 0 -14 20z M-6 -92 a8 8 0 1 0 12 0z',
    'M-18 -66 q-8 -12 3 -17 q2 -11 14 -7 q10 -7 16 3 q11 3 3 14 q2 8 -2 9 q-3 -13 -16 -12 q-12 -1 -15 12z'
  ];
  function person(shirt, phase, who) {
    who = who || {};
    var s = phase === undefined ? 0 : Math.sin(phase) * 26, hair = who.hair || '#33262b', skin = who.skin || '#f0c09c', lift = phase === undefined ? 0 : -Math.abs(Math.cos(phase)) * 2.5;
    function limb(d, col, w, ang, px, py, end) { return '<g class="fig-limb" transform="rotate(' + ang.toFixed(1) + ' ' + px + ' ' + py + ')">' + line(d, col, w) + end + '</g>'; }
    return el(0, 2, 22, 6, '#0d1a12', 'opacity=".32"') +
      limb('M-6 -24 L-7 -3', '#3d4766', 9, s, -6, -24, el(-8, -1, 7, 4, '#2a2430')) + limb('M6 -24 L7 -3', '#4b567a', 9, -s, 6, -24, el(9, -1, 7, 4, '#2a2430')) +
      '<g class="fig-body" transform="translate(0 ' + lift.toFixed(1) + ')">' +
      limb('M-13 -45 L-19 -28', shirt, 7.5, -s * 0.8, -13, -45, c(-20, -26, 4.2, skin)) +
      p('M-15 -47 q3 -7 15 -7 q12 0 15 7 l2 24 q-17 7 -34 0z', shirt) + p('M6 -53 q8 2 9 6 l2 24 q-5 2 -9 3z', '#14101c', 'opacity=".16"') + p('M-7 -53 l7 8 l7 -8 q-7 -3 -14 0z', skin) +
      (who.bag ? line('M-11 -50 L13 -27', '#7a4a2c', 3.4) + r(7, -31, 17, 15, '#a9663b', 'rx="4"') + r(7, -31, 17, 6, '#c27c4c', 'rx="3"') : '') +
      limb('M13 -45 L19 -28', shirt, 7.5, s * 0.8, 13, -45, c(20, -26, 4.2, skin)) +
      c(0, -68, 17, skin) + p(HAIR[who.style || 0], hair) + el(-5, -68, 2.1, 2.7, '#2a2023') + el(7, -68, 2.1, 2.7, '#2a2023') + c(-4.3, -69, .8, '#ffffff') + c(7.7, -69, .8, '#ffffff') +
      el(-10, -62, 3.6, 2.2, '#e57f78', 'opacity=".45"') + el(12, -62, 3.6, 2.2, '#e57f78', 'opacity=".45"') + line('M-5 -61 h10', '#6b3d33', 2) + '</g>';
  }

  /* the same figure a moment later in its step: only the legs, the arms and the bob move */
  var PIVOT = [[1, ' -6 -24)'], [-1, ' 6 -24)'], [-0.8, ' -13 -45)'], [0.8, ' 13 -45)']];
  function stride(node, phase) {
    var s = phase === undefined ? 0 : Math.sin(phase) * 26, lift = phase === undefined ? 0 : -Math.abs(Math.cos(phase)) * 2.5, key = s.toFixed(1) + ' ' + lift.toFixed(1);
    if (node._pose === key) return;
    node._pose = key;
    var p = node._parts || (node._parts = { limbs: node.querySelectorAll('.fig-limb'), body: node.querySelector('.fig-body') });
    for (var i = 0; i < 4; i++) p.limbs[i].setAttribute('transform', 'rotate(' + (s * PIVOT[i][0]).toFixed(1) + PIVOT[i][1]);
    p.body.setAttribute('transform', 'translate(0 ' + lift.toFixed(1) + ')');
  }

  function car(k) {
    var front = k.v > 0 ? 1 : -1;
    return r(-46, -12, 100, 40, '#0d1a12', 'rx="16" opacity=".3"') + r(-34, -27, 17, 8, '#22242e', 'rx="3"') + r(18, -27, 17, 8, '#22242e', 'rx="3"') + r(-34, 15, 17, 8, '#22242e', 'rx="3"') + r(18, 15, 17, 8, '#22242e', 'rx="3"') +
      r(-50, -23, 100, 42, k.c, 'rx="15"') + r(-46, -20, 92, 6, '#ffffff', 'rx="3" opacity=".3"') + r(-27, -18, 52, 32, '#2f4a63', 'rx="9"') + r(-17, -15, 31, 26, k.c, 'rx="6"') + r(front > 0 ? 17 : -24, -14, 7, 24, '#bfe6fa', 'rx="3"') +
      c(front * 47, -13, 4, '#fff6c4') + c(front * 47, 9, 4, '#fff6c4') + r(front > 0 ? -50 : 45, -17, 5, 9, '#d8453c', 'rx="2"') + r(front > 0 ? -50 : 45, 4, 5, 9, '#d8453c', 'rx="2"');
  }

  /* ---------- the marker for the next thing: a pin with its picture (interface, never filtered) ---------- */
  var INK = '#241a0c';
  var ICON = {
    w: p('M-12 -5 l8 -6 q4 4 8 0 l8 6 l-4 6 l-3 -2 v13 h-10 v-13 l-3 2z', INK),
    b: c(0, 3, 9.5, INK) + line('M0 -6 q1 -5 6 -6 M0 -6 q-4 -3 -7 -2', INK, 2.6),
    c: r(-6.5, -13, 13, 26, INK, 'rx="4"') + c(0, -7, 2.6, '#ffb24a') + c(0, 0, 2.6, '#ffb24a') + c(0, 7, 2.6, '#ffb24a'),
    f: r(-9, -12, 18, 24, INK, 'rx="3"') + line('M-4.5 -5h9M-4.5 1h9M-4.5 7h5', '#ffb24a', 2.2),
    e: p('M0 -13 l9 10 h-18z M0 13 l9 -10 h-18z', INK),
    m: r(-11, 1, 5.5, 10, INK) + r(-2.8, -11, 5.5, 22, INK) + r(5.5, -4, 5.5, 15, INK),
    g: r(-10, -5, 20, 17, INK, 'rx="4"') + line('M-5 -5 v-2 a5 5 0 0 1 10 0 v2', INK, 2.6),
    t: r(-9, -13, 18, 21, INK, 'rx="6"') + r(-6, -8, 12, 7, '#ffb24a', 'rx="2"') + c(-4.5, 3.5, 1.9, '#ffb24a') + c(4.5, 3.5, 1.9, '#ffb24a') + line('M-5 9 l-3 4 M5 9 l3 4', INK, 2.4)
  };
  function icon(id) { return ICON[id] || ''; }
  function pin(id, x, y, t) {
    var bob = Math.sin(t / 260) * 5, wave = (t / 36) % 26;
    return el(x, y, 24, 10, 'none', 'stroke="#ffb24a" stroke-width="3"') + el(x, y, (24 + wave).toFixed(1), (10 + wave * 0.42).toFixed(1), 'none', 'class="pin-ripple" stroke="#ffb24a" stroke-width="2" opacity="' + (1 - wave / 26).toFixed(2) + '"') +
      '<g class="pin-bob" transform="translate(' + x + ' ' + (y - 118 + bob).toFixed(1) + ')">' + p('M-12 17 L0 34 L12 17z', '#ffb24a') + c(0, 0, 25, '#ffb24a', 'stroke="#fff7e6" stroke-width="3.5"') + icon(id) + '</g>';
  }
  /* the marker a moment later: the ring spreads and the pin bobs */
  function pinStep(node, x, y, t) {
    var wave = (t / 36) % 26, p = node._parts || (node._parts = { ripple: node.querySelector('.pin-ripple'), bob: node.querySelector('.pin-bob') });
    p.ripple.setAttribute('rx', (24 + wave).toFixed(1)); p.ripple.setAttribute('ry', (10 + wave * 0.42).toFixed(1)); p.ripple.setAttribute('opacity', (1 - wave / 26).toFixed(2));
    p.bob.setAttribute('transform', 'translate(' + x + ' ' + (y - 118 + Math.sin(t / 260) * 5).toFixed(1) + ')');
  }

  /* the floor you are not on: a plain slab over that half of the office */
  function cover(which, k) {
    if (k < 0.01) return '';
    var up = which === 'meeting', x = up ? 574 : 74, w = up ? 232 : 486, mid = x + w / 2, i, s = r(x, 704, w, 322, '#2b2937');
    for (i = 1; i < 8; i++) s += r(x, 704 + i * 40, w, 2, '#383548');
    s += r(x + 8, 712, w - 16, 306, 'none', 'rx="8" stroke="#55516b" stroke-width="2" stroke-dasharray="9 8"');
    s += c(mid, 838, 24, '#454158') + p(up ? 'M' + mid + ' 824 l13 15 h-26z M' + (mid - 6) + ' 839 h12 v12 h-12z' : 'M' + mid + ' 852 l13 -15 h-26z M' + (mid - 6) + ' 825 h12 v12 h-12z', '#d9d4e8');
    s += plaque(mid, 894, up ? 'UPSTAIRS' : 'DOWNSTAIRS', 14) + '<text x="' + mid + '" y="920" text-anchor="middle" font-family="monospace" font-size="12" letter-spacing="1.5" fill="#cfc9e0">' + (up ? 'MEETING ROOM' : 'YOUR DESK') + '</text>';
    return '<g opacity="' + k.toFixed(2) + '">' + s + '</g>';
  }

  return { cover: cover, town: town, lights: lights, person: person, stride: stride, car: car, pin: pin, pinStep: pinStep, icon: icon, rect: r, circle: c };
})();
