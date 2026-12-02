(function () {
  'use strict';

  var webhookUrl = '';
  var sounds = [];
  var statusEl = document.getElementById('status');
  var gridEl = document.getElementById('grid');
  var emptyEl = document.getElementById('empty');
  var searchEl = document.getElementById('search');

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
      setStatus('Not connected yet, try again in a moment', true);
      return;
    }
    // The phone downloads this file from the website, so it must be a full link
    var absolute = new URL(soundPath(sound.file), window.location.href).href;
    var query = '?Tempvar=playsound' +
      '&audiourl=' + encodeURIComponent(absolute) +
      '&audioname=' + encodeURIComponent(sound.file);

    senddata(query).then(function () {
      setStatus('Sent \u201C' + sound.name + '\u201D to phone \u2713');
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
      previewTile.querySelector('.t-preview').textContent = '\uD83C\uDFA7 Preview';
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
    tile.querySelector('.t-preview').textContent = '\u25A0 Stop';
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
    phoneBtn.textContent = '\u25B6 Phone';
    phoneBtn.addEventListener('click', function () { playOnPhone(sound, tile); });

    var previewBtn = document.createElement('button');
    previewBtn.type = 'button';
    previewBtn.className = 't-preview';
    previewBtn.textContent = '\uD83C\uDFA7 Preview';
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
      setStatus('Not connected yet, try again in a moment', true);
      return;
    }
    senddata('?Tempvar=stopaudio').then(function () {
      setStatus('Stop sent to phone \u2713');
    }).catch(function () {
      setStatus('Could not reach the webhook. Check your connection.', true);
    });
  });

  document.getElementById('logout').addEventListener('click', function () {
    fetch('/api/logout', { method: 'POST' }).finally(function () {
      window.location.replace('/');
    });
  });

  // Webhook URL comes from the server after login (same as the controller page).
  // With more than one device configured, the soundboard follows whichever
  // device is currently selected on the main controller page (no switcher
  // here - keeps this page simple).
  fetch('/api/config', { cache: 'no-store' })
    .then(function (r) {
      if (!r.ok) { throw new Error('config'); }
      return r.json();
    })
    .then(function (d) {
      var urls = (d.webhookUrls && d.webhookUrls.length) ? d.webhookUrls : [d.webhookUrl];
      var active = 0;
      try {
        active = parseInt(localStorage.getItem('wc_active_device'), 10);
      } catch (e) {}
      if (!Number.isFinite(active) || active < 0 || active >= urls.length) { active = 0; }
      webhookUrl = urls[active];
    })
    .catch(function () { window.location.replace('/'); });

  fetch('sounds/sounds.json', { cache: 'no-store' })
    .then(function (r) {
      if (!r.ok) { throw new Error('sounds'); }
      return r.json();
    })
    .then(function (list) { sounds = list; render(); })
    .catch(function () { setStatus('Could not load the sound list', true); });
})();
