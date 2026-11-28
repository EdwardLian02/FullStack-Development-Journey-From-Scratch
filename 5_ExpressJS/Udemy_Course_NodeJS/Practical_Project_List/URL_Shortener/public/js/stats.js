/* Stats page: clicks-per-day chart (Chart.js) and the delete confirmation. */
(function () {
  'use strict';

  /* ================= Chart ================= */

  var dataEl = document.getElementById('clicks-data');
  var canvas = document.getElementById('daily-chart');

  if (dataEl && canvas) {
    var rows = [];
    try { rows = JSON.parse(dataEl.textContent) || []; } catch (e) { rows = []; }

    var DAY = 86400000;
    var WINDOW = 30;

    function keyToMs(key) {
      var p = key.split('-');
      return Date.UTC(+p[0], +p[1] - 1, +p[2]);
    }
    function msToKey(ms) { return new Date(ms).toISOString().slice(0, 10); }
    function pad(n) { return String(n).padStart(2, '0'); }

    var counts = {};
    rows.forEach(function (r) { counts[r.day] = (counts[r.day] || 0) + r.count; });

    /* The server only sends days that had clicks. Fill the gaps with zeros so the
       chart shows a continuous timeline ending today (or the latest click day). */
    var now = new Date();
    var todayKey = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
    var lastKey = Object.keys(counts).sort().pop();
    var endMs = keyToMs(lastKey && lastKey > todayKey ? lastKey : todayKey);

    var labels = [];
    var longLabels = [];
    var values = [];
    for (var i = WINDOW - 1; i >= 0; i--) {
      var ms = endMs - i * DAY;
      var d = new Date(ms);
      labels.push(d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' }));
      longLabels.push(d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }));
      values.push(counts[msToKey(ms)] || 0);
    }

    var peakIndex = values.indexOf(Math.max.apply(null, values));
    var summary = document.getElementById('chart-summary');
    var inWindow = values.reduce(function (a, b) { return a + b; }, 0);
    if (summary) {
      summary.textContent = inWindow === 0
        ? 'No clicks in the last 30 days.'
        : 'Last 30 days: ' + inWindow.toLocaleString('en-US') + (inWindow === 1 ? ' click' : ' clicks') +
          '. Busiest day was ' + labels[peakIndex] + ' with ' + values[peakIndex].toLocaleString('en-US') + '.';
    }

    if (window.Chart) {
      var css = getComputedStyle(document.documentElement);
      var cobalt = css.getPropertyValue('--cobalt').trim() || '#2a3df5';
      var ink = css.getPropertyValue('--ink').trim() || '#0f1a30';
      var rule = css.getPropertyValue('--rule').trim() || '#c9d1de';
      var slate = css.getPropertyValue('--slate').trim() || '#566277';
      var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
      Chart.defaults.color = slate;

      new Chart(canvas, {
        type: 'bar',
        data: {
          labels: labels,
          datasets: [{
            data: values,
            backgroundColor: cobalt,
            hoverBackgroundColor: ink,
            borderRadius: 3,
            maxBarThickness: 28,
            minBarLength: 0
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: reduced ? false : { duration: 500 },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: ink,
              padding: 10,
              displayColors: false,
              titleFont: { weight: '700' },
              callbacks: {
                title: function (items) { return longLabels[items[0].dataIndex]; },
                label: function (item) { return item.raw + (item.raw === 1 ? ' click' : ' clicks'); }
              }
            }
          },
          scales: {
            x: {
              grid: { display: false },
              border: { color: ink, width: 2 },
              ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 8 }
            },
            y: {
              beginAtZero: true,
              grid: { color: rule },
              border: { display: false },
              ticks: { precision: 0, maxTicksLimit: 5 }
            }
          }
        }
      });
    } else {
      /* Chart.js did not load (offline, blocked CDN): fall back to the table. */
      var box = document.querySelector('[data-chart-box]');
      var note = document.querySelector('[data-chart-fallback]');
      var details = document.querySelector('[data-daily-table]');
      if (box) box.hidden = true;
      if (note) note.hidden = false;
      if (details) details.open = true;
    }
  }

  /* ================= Delete confirmation ================= */
  /* The form works without JavaScript. With it, the button asks first. */

  var form = document.querySelector('[data-delete-form]');
  var dialog = document.getElementById('delete-dialog');

  if (form && dialog && typeof dialog.showModal === 'function') {
    var codeEl = dialog.querySelector('[data-dialog-code]');
    var body = dialog.querySelector('[data-dialog-body]');
    var clicks = parseInt(form.dataset.clicks, 10) || 0;

    codeEl.textContent = form.dataset.code;
    body.textContent = clicks === 0
      ? 'The short link stops working. This cannot be undone.'
      : 'The short link stops working and its ' + clicks.toLocaleString('en-US') +
        (clicks === 1 ? ' click record is' : ' click records are') + ' removed. This cannot be undone.';

    var confirmed = false;

    form.addEventListener('submit', function (event) {
      if (confirmed) return;
      event.preventDefault();
      dialog.showModal();
      dialog.querySelector('[data-dialog-cancel]').focus(); // safe default
    });

    dialog.querySelector('[data-dialog-cancel]').addEventListener('click', function () { dialog.close(); });
    dialog.querySelector('[data-dialog-confirm]').addEventListener('click', function () {
      confirmed = true;
      form.submit();
    });
    dialog.addEventListener('click', function (event) {
      if (event.target === dialog) dialog.close(); // click on the backdrop
    });
  }
})();
