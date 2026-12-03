/* Sound made on the spot by the browser's audio engine: no recordings, nothing to download. ES5.
   Nothing here ever sounds before an answer in a way that could give it away. */
window.SOUND = (function () {
  'use strict';
  var Ctx = window.AudioContext || window.webkitAudioContext;
  var ac = null, out = null, meter = null, noise = null, beds = {}, on = true, nextBird = 0, nextCricket = 0;
  try { on = localStorage.getItem('tte-sound') !== 'off'; } catch (e) {}

  function filter(type, freq, q) { var f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; return f; }
  /* a loop of filtered noise that is turned up and down as you walk: traffic, water, air, a train */
  function bed(type, freq, q) {
    var src = ac.createBufferSource(), f = filter(type, freq, q), g = ac.createGain();
    src.buffer = noise; src.loop = true; g.gain.value = 0; src.connect(f); f.connect(g); g.connect(out); src.start(0, Math.random() * 1.5);
    return g;
  }
  function build() {
    ac = new Ctx();
    var comp = ac.createDynamicsCompressor(), i, d;
    out = ac.createGain(); out.gain.value = on ? 0.8 : 0; meter = ac.createAnalyser(); meter.fftSize = 2048;
    out.connect(comp); comp.connect(meter); meter.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); d = noise.getChannelData(0);
    for (i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    beds.road = bed('lowpass', 300, 0.7); beds.water = bed('bandpass', 2400, 0.9); beds.air = bed('lowpass', 620, 0.5); beds.train = bed('lowpass', 150, 0.9);
  }
  function envelope(peak, t, attack, dur) { var g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); g.connect(out); return g; }
  function burst(type, freq, q, peak, dur, when, sweep) {
    var t = ac.currentTime + (when || 0), src = ac.createBufferSource(), f = filter(type, freq, q);
    if (sweep) { f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(sweep, t + dur); }
    src.buffer = noise; src.connect(f); f.connect(envelope(peak, t, Math.min(0.05, dur / 4), dur)); src.start(t, Math.random() * 1.2); src.stop(t + dur + 0.03);
  }
  function note(freq, peak, dur, when, type, to, attack) {
    var t = ac.currentTime + (when || 0), o = ac.createOscillator();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    o.connect(envelope(peak, t, attack || 0.015, dur)); o.start(t); o.stop(t + dur + 0.03);
  }
  function live() { return ac && on && ac.state === 'running'; }
  function level(name, v) { beds[name].gain.setTargetAtTime(v, ac.currentTime, 0.25); }

  var FOOT = { grass: ['bandpass', 750, 0.7, 0.11, 0.12], wood: ['bandpass', 320, 3.2, 0.34, 0.08], stone: ['bandpass', 1600, 1.3, 0.13, 0.06], carpet: ['lowpass', 380, 0.7, 0.14, 0.09] };
  document.addEventListener('visibilitychange', function () { if (!ac) return; if (document.hidden) ac.suspend(); else ac.resume(); });

  return {
    supported: !!Ctx,
    isOn: function () { return on; },
    /* call from a click or key press: browsers only let sound start from one */
    start: function () { var act = navigator.userActivation; if (!Ctx || (act && !act.hasBeenActive)) return; try { if (!ac) build(); if (ac.state === 'suspended') ac.resume(); } catch (e) { ac = null; } },
    set: function (v) { on = v; try { localStorage.setItem('tte-sound', v ? 'on' : 'off'); } catch (e) {} if (v) this.start(); if (ac) out.gain.setTargetAtTime(v ? 0.8 : 0, ac.currentTime, 0.05); },
    step: function (surface) { if (!live()) return; var f = FOOT[surface] || FOOT.stone; burst(f[0], f[1] * (0.9 + Math.random() * 0.2), f[2], f[3] * (0.8 + Math.random() * 0.4), f[4]); },
    open: function () { if (live()) burst('bandpass', 300, 0.8, 0.12, 0.45, 0, 2200); },
    chime: function (ok) {
      if (!live()) return;
      if (ok) { note(659, 0.13, 0.5); note(988, 0.11, 0.8, 0.11); }
      else { note(330, 0.12, 0.45, 0, 'triangle'); note(247, 0.11, 0.8, 0.15, 'triangle'); }
    },
    /* the colour coming back: a slow rising chord */
    wave: function () {
      if (!live()) return;
      [196, 261.6, 329.6, 392, 587.3, 784].forEach(function (f, i) { note(f, 0.075, 4.2 - i * 0.25, i * 0.22, i < 2 ? 'triangle' : 'sine', 0, 0.45); });
      burst('bandpass', 220, 0.7, 0.07, 2.6, 0, 3200);
    },
    /* what you can hear from where you stand; every value runs from 0 to 1 */
    world: function (s) {
      if (!live()) return;
      level('road', 0.34 * s.road); level('water', 0.075 * s.water); level('air', 0.04 * s.air); level('train', 0.5 * s.train);
      var t = ac.currentTime, i, f;
      if (s.birds > 0.02 && t > nextBird) {
        f = 2500 + Math.random() * 1500;
        for (i = 0; i < 2 + (Math.random() * 3 | 0); i++) note(f * (1 + Math.random() * 0.12), 0.035 * s.birds, 0.09, i * 0.12, 'sine', f * 1.35);
        nextBird = t + 0.9 + Math.random() * 3.4;
      }
      if (s.crickets > 0.02 && t > nextCricket) { for (i = 0; i < 4; i++) note(4300, 0.018 * s.crickets, 0.028, i * 0.045); nextCricket = t + 0.6 + Math.random() * 0.25; }
    },
    quiet: function () { if (!ac) return; for (var k in beds) level(k, 0); },
    /* for testing: the loudest sample coming out right now, 0 to 1 */
    peak: function () { if (!meter) return -1; var d = new Float32Array(meter.fftSize), i, m = 0; meter.getFloatTimeDomainData(d); for (i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i])); return m; },
    state: function () { return ac ? ac.state : 'none'; }
  };
})();
