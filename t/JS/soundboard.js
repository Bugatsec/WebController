(function () {
  'use strict';

  var webhookUrl = '';
  var sounds = [];
  var statusEl = document.getElementById('status');
  var gridEl = document.getElementById('grid');
  var emptyEl = document.getElementById('empty');
  var searchEl = document.getElementById('search');

  var DEVICES_KEY = 'wct_devices';
  var ACTIVE_KEY = 'wct_active';

  // One shared player for previews, so only one preview plays at a time
  var preview = new Audio();
  var previewTile = null;

  function setStatus(text, bad) {
    statusEl.textContent = text;
    statusEl.className = 'status' + (bad ? ' bad' : '');
  }

  function soundPath(file) {
    return 'sounds/' + encodeURIComponent(file);
  }

  // Fire-and-forget request to the MacroDroid webhook
  function senddata(query) {
    return fetch(webhookUrl + query, { mode: 'no-cors', cache: 'no-store' });
  }

  function playOnPhone(sound, tile) {
    if (!webhookUrl) {
      setStatus('No device set up yet - add one on the Controller page', true);
      return;
    }
    // The phone downloads this file from the website, so it must be a full link
    var absolute = new URL(soundPath(sound.file), window.location.href).href;
    var query = '?Tempvar=playsound' +
      '&audiourl=' + encodeURIComponent(absolute) +
      '&audioname=' + encodeURIComponent(sound.file);

    senddata(query).then(function () {
      setStatus('Sent “' + sound.name + '” to phone ✓');
      tile.classList.add('sent');
      setTimeout(function () { tile.classList.remove('sent'); }, 700);
    }).catch(function () {
      setStatus('Could not reach the webhook. Check your connection.', true);
    });
  }

  function stopPreview() {
    preview.pause();
    preview.currentTime = 0;
    if (previewTile) {
      previewTile.classList.remove('previewing');
      previewTile.querySelector('.t-preview').textContent = '🎧 Preview';
      previewTile = null;
    }
  }

  function togglePreview(sound, tile) {
    var wasThis = previewTile === tile;
    stopPreview();
    if (wasThis) { return; }

    preview.src = soundPath(sound.file);
    previewTile = tile;
    tile.classList.add('previewing');
    tile.querySelector('.t-preview').textContent = '■ Stop';
    preview.play().catch(function () {
      stopPreview();
      setStatus('Could not play the preview here', true);
    });
  }

  preview.addEventListener('ended', stopPreview);

  function makeTile(sound) {
    var tile = document.createElement('div');
    tile.className = 'tile';
    tile.dataset.name = sound.name.toLowerCase();

    var name = document.createElement('div');
    name.className = 'tile-name';
    name.textContent = sound.name;

    var actions = document.createElement('div');
    actions.className = 'tile-actions';

    var phoneBtn = document.createElement('button');
    phoneBtn.type = 'button';
    phoneBtn.className = 't-phone';
    phoneBtn.textContent = '▶ Phone';
    phoneBtn.addEventListener('click', function () { playOnPhone(sound, tile); });

    var previewBtn = document.createElement('button');
    previewBtn.type = 'button';
    previewBtn.className = 't-preview';
    previewBtn.textContent = '🎧 Preview';
    previewBtn.addEventListener('click', function () { togglePreview(sound, tile); });

    actions.appendChild(phoneBtn);
    actions.appendChild(previewBtn);
    tile.appendChild(name);
    tile.appendChild(actions);
    return tile;
  }

  function render() {
    gridEl.textContent = '';
    sounds.forEach(function (s) { gridEl.appendChild(makeTile(s)); });
    emptyEl.hidden = sounds.length > 0;
  }

  searchEl.addEventListener('input', function () {
    var q = searchEl.value.trim().toLowerCase();
    var shown = 0;
    Array.prototype.forEach.call(gridEl.children, function (tile) {
      var match = !q || tile.dataset.name.indexOf(q) !== -1;
      tile.hidden = !match;
      if (match) { shown++; }
    });
    emptyEl.hidden = shown > 0;
  });

  document.getElementById('stopPhone').addEventListener('click', function () {
    if (!webhookUrl) {
      setStatus('No device set up yet - add one on the Controller page', true);
      return;
    }
    senddata('?Tempvar=stopaudio').then(function () {
      setStatus('Stop sent to phone ✓');
    }).catch(function () {
      setStatus('Could not reach the webhook. Check your connection.', true);
    });
  });

  // Devices (webhook URLs + names) live only in localStorage here - same
  // keys the Controller page (JS/main.js) uses, so this follows whichever
  // device is currently selected there. No server, no /api/config.
  function loadActiveWebhookUrl() {
    var list;
    try {
      list = JSON.parse(localStorage.getItem(DEVICES_KEY) || '[]');
    } catch (e) {
      list = [];
    }
    if (!Array.isArray(list) || !list.length) { return ''; }

    var active = 0;
    try {
      active = parseInt(localStorage.getItem(ACTIVE_KEY), 10);
    } catch (e) {}
    if (!Number.isFinite(active) || active < 0 || active >= list.length) { active = 0; }

    return (list[active] && list[active].url) || '';
  }

  webhookUrl = loadActiveWebhookUrl();
  if (!webhookUrl) {
    setStatus('No device set up yet - add one on the Controller page', true);
  }

  // One-time notice explaining how phone playback works on this static
  // (GitHub Pages) version - shown once per browser, dismissible.
  var NOTICE_KEY = 'wct_sb_notice_dismissed';
  var notice = document.getElementById('sbnotice');
  var noticeOk = document.getElementById('sbnoticeok');
  var alreadySeen = false;
  try { alreadySeen = localStorage.getItem(NOTICE_KEY) === '1'; } catch (e) {}
  if (notice && !alreadySeen) {
    notice.hidden = false;
  }
  if (noticeOk) {
    noticeOk.addEventListener('click', function () {
      notice.hidden = true;
      try { localStorage.setItem(NOTICE_KEY, '1'); } catch (e) {}
    });
  }

  fetch('sounds/sounds.json', { cache: 'no-store' })
    .then(function (r) {
      if (!r.ok) { throw new Error('sounds'); }
      return r.json();
    })
    .then(function (list) { sounds = list; render(); })
    .catch(function () { setStatus('Could not load the sound list', true); });
})();
