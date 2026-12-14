(function () {
  'use strict';
  var app = window.TTE_APP, btn = document.getElementById('walkTown'), frame = null;
  if (!app || !app.finishDay || !btn) return;
  function close() { if (!frame) return; frame.parentNode.removeChild(frame); frame = null; document.body.classList.remove('town-open'); }
  function openTown() {
    if (frame) return;
    if (!app.getType()) { app.show('choose'); return; }
    frame = document.createElement('iframe'); frame.id = 'town'; frame.title = 'Walk Alex\u2019s day';
    frame.setAttribute('allow', 'autoplay');
    frame.src = 'town/index.html?embed=1&type=' + app.getType() + '&hidden=' + (app.isHidden() ? 1 : 0);
    frame.addEventListener('load', function () { try { frame.focus(); frame.contentWindow.focus(); } catch (e) {} });
    document.body.appendChild(frame); document.body.classList.add('town-open');
    btn.blur(); try { frame.focus(); } catch (e) {}
  }
  btn.addEventListener('click', openTown);
  window.addEventListener('message', function (e) {
    if (!frame || e.source !== frame.contentWindow || !e.data) return;
    if (e.data.tte === 'leave') { close(); btn.focus(); }
    else if (e.data.tte === 'done') { close(); app.finishDay(e.data); }
  });
  document.getElementById('sceneByScene').addEventListener('click', function () { app.show('choose'); });
  document.querySelectorAll('#choose .vcard').forEach(function (card) {
    card.addEventListener('click', function () {
      window.setTimeout(function () { app.show('w'); }, 0);
    });
  });
  document.getElementById('surpriseBtn').addEventListener('click', function () {
    window.setTimeout(function () { app.show('w'); }, 0);
  });
})();

