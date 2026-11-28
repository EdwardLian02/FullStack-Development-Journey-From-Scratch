/* Shared behaviour, loaded on every page. */
(function () {
  'use strict';

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- Stats lookup in the header: /stats/<code> ---- */
  var lookup = document.querySelector('[data-lookup]');
  if (lookup) {
    lookup.addEventListener('submit', function (event) {
      event.preventDefault();
      var input = lookup.elements.code;
      var code = input.value.trim().replace(/^.*\//, ''); // accept a pasted short link too
      if (code) window.location.href = '/stats/' + encodeURIComponent(code);
    });
  }

  /* ---- Local time: the server prints UTC, the browser shows the viewer's time ---- */
  document.querySelectorAll('time[data-format]').forEach(function (el) {
    var date = new Date(el.getAttribute('datetime'));
    if (isNaN(date)) return;
    var options = el.dataset.format === 'date'
      ? { dateStyle: 'medium' }
      : { dateStyle: 'medium', timeStyle: 'short' };
    el.textContent = date.toLocaleString(undefined, options);
  });

  /* ---- Copy buttons: <button data-copy="text"> ---- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(area);
      ok ? resolve() : reject(new Error('copy failed'));
    });
  }

  document.querySelectorAll('[data-copy]').forEach(function (button) {
    var label = button.querySelector('[data-copy-label]');
    var status = button.querySelector('[data-copy-status]');
    var original = label ? label.textContent : '';
    var timer;

    function show(text, announce) {
      if (label) label.textContent = text;
      if (status) status.textContent = announce;
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (label) label.textContent = original;
        if (status) status.textContent = '';
      }, 2200);
    }

    button.addEventListener('click', function () {
      copyText(button.dataset.copy).then(
        function () { show('Copied', 'Link copied to the clipboard'); },
        function () { show('Press Ctrl+C', 'Copy failed. Select the link and copy it manually'); }
      );
    });
  });

  /* ---- Rate-limit countdown on the 429 page ---- */
  var countdown = document.querySelector('[data-countdown]');
  if (countdown) {
    var left = parseInt(countdown.dataset.countdown, 10) || 0;
    var retry = document.querySelector('[data-after-countdown]');
    if (retry) {
      retry.addEventListener('click', function (event) {
        if (retry.getAttribute('aria-disabled') === 'true') event.preventDefault();
      });
    }
    var tick = setInterval(function () {
      left -= 1;
      countdown.textContent = Math.max(left, 0);
      if (left <= 0) {
        clearInterval(tick);
        if (retry) retry.removeAttribute('aria-disabled');
        var text = countdown.closest('p');
        if (text) text.textContent = 'You can try again now.';
      }
    }, 1000);
  }

  window.cut = { reducedMotion: reducedMotion };
})();
