/* Home page: URL counter, expiry presets, submit state, focus handling. */
(function () {
  'use strict';

  var MAX_URL = 2048;
  var form = document.querySelector('[data-shorten-form]');
  if (!form) return;

  var urlInput = form.elements.url;
  var aliasInput = form.elements.alias;
  var expiresInput = form.elements.expiresAt;
  var presets = Array.prototype.slice.call(form.querySelectorAll('input[name="expiryPreset"]'));
  var submit = form.querySelector('[data-submit]');
  var counter = form.querySelector('[data-url-count]');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* The server needs the visitor's UTC offset to turn the expiry into a real timestamp. */
  form.elements.tzOffset.value = String(new Date().getTimezoneOffset());

  /* Fill the host in front of the alias field if the server did not. */
  var hostLabel = form.querySelector('[data-host]');
  if (hostLabel && !hostLabel.textContent.trim()) hostLabel.textContent = window.location.host + '/';

  /* ---- Character counter against the 2048 limit ---- */
  function updateCount() {
    var n = urlInput.value.length;
    counter.textContent = n.toLocaleString('en-US') + ' / ' + MAX_URL.toLocaleString('en-US');
    counter.classList.toggle('is-over', n > MAX_URL);
  }
  urlInput.addEventListener('input', updateCount);
  urlInput.addEventListener('blur', function () { urlInput.value = urlInput.value.trim(); updateCount(); });
  updateCount();

  /* ---- Expiry presets write into the datetime field ---- */
  function pad(n) { return String(n).padStart(2, '0'); }
  function toLocalInput(date) {
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
      'T' + pad(date.getHours()) + ':' + pad(date.getMinutes());
  }

  var HOUR = 3600 * 1000;
  var spans = { '1h': HOUR, '1d': 24 * HOUR, '7d': 7 * 24 * HOUR, '30d': 30 * 24 * HOUR };

  expiresInput.min = toLocalInput(new Date());

  presets.forEach(function (radio) {
    radio.addEventListener('change', function () {
      if (!radio.checked) return;
      expiresInput.value = spans[radio.value] ? toLocalInput(new Date(Date.now() + spans[radio.value])) : '';
    });
  });

  /* Picking a date by hand means none of the presets applies. If the form came back
     with a date from the server, no preset is selected either. */
  function clearPresets() { presets.forEach(function (r) { r.checked = false; }); }
  expiresInput.addEventListener('input', function () {
    if (!expiresInput.value) presets[0].checked = true; else clearPresets();
  });
  if (expiresInput.value) clearPresets();

  /* ---- Prevent double submits (each one would create another link) ---- */
  function resetSubmit() {
    submit.disabled = false;
    submit.textContent = 'Shorten link';
    presets.forEach(function (r) { r.disabled = false; });
  }
  form.addEventListener('submit', function () {
    urlInput.value = urlInput.value.trim();
    setTimeout(function () {
      submit.disabled = true;
      submit.textContent = 'Shortening…';
      presets.forEach(function (r) { r.disabled = true; }); // keep the helper radios out of the POST
    }, 0);
  });
  window.addEventListener('pageshow', resetSubmit); // back button restores a disabled form

  /* ---- Focus: land on the result, or on the field that needs fixing ---- */
  var resultTitle = document.getElementById('result-title');
  var invalid = form.querySelector('[aria-invalid="true"]');

  if (resultTitle) {
    resultTitle.focus({ preventScroll: true });
    resultTitle.parentElement.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
  } else if (invalid) {
    invalid.focus();
  }
})();
