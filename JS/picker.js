// Visual touch picker: a phone-shaped pad you tap or drag on.
//  - Tap  -> fills X / Y
//  - Drag -> fills SX / SY / EX / EY (a swipe)
// Coordinates are in phone pixels, so set the phone's screen size once (it is remembered).
(function () {
  'use strict';

  var KEY = 'wc_picker';
  var NS = 'http://www.w3.org/2000/svg';
  var DRAG_PX = 12; // finger movement (screen px) that turns a tap into a swipe

  var st = { w: 1080, h: 2400, shot: null, instant: true };
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (saved.w > 0) { st.w = saved.w; }
    if (saved.h > 0) { st.h = saved.h; }
    if (typeof saved.shot === 'string') { st.shot = saved.shot; }
    if (typeof saved.instant === 'boolean') { st.instant = saved.instant; }
  } catch (e) { /* storage unavailable: use defaults */ }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ }
  }

  var overlay, pad, svg, readout, wIn, hIn, instantIn, fileIn;
  var start = null, startClient = null, cur = null, moved = false;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (text) { n.textContent = text; }
    return n;
  }
  function svgEl(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    return n;
  }

  function injectStyles() {
    if (document.getElementById('wcp-css')) { return; }
    var st = document.createElement('style');
    st.id = 'wcp-css';
    st.textContent = 'body.wcp-open{overflow:hidden}\n.wcp-layer{position:fixed;top:0;left:0;right:0;bottom:0;z-index:2147483000;background:rgba(0,0,0,.78);overflow:auto;display:flex;justify-content:center;align-items:flex-start;padding:10px;box-sizing:border-box}\n.wcp-layer.wcp-off{display:none}\n.wcp-box{background:#353526;border:1px solid #fff;border-radius:10px;padding:10px;margin:auto;text-align:center;max-width:100%;box-sizing:border-box;font-family:inherit}\n.wcp-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}\n.wcp-title{color:#fff;font-weight:bold;font-size:20px}\n.wcp-tools{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center;margin-bottom:8px}\n.wcp-lbl,.wcp-check{color:#fff;font-weight:bold;font-size:14px}\n.wcp-num{width:68px;padding:3px;border-radius:3px;border:1px solid transparent;font-size:14px}\n.wcp-btn,.wcp-close{cursor:pointer;border-radius:3px;background:#ff0055;border:1px solid #fff;color:#fff;font-size:15px;font-weight:bold;padding:3px 9px}\n.wcp-close{background:#fff;color:#000}\n.wcp-readout{color:#b8ffcf;font-weight:bold;min-height:20px;margin-bottom:8px;font-size:14px}\n.wcp-pad{position:relative;margin:0 auto;background:#11111a center/100% 100% no-repeat;border:3px solid #fff;border-radius:18px;box-shadow:0 0 14px #00f6fa;touch-action:none;cursor:crosshair;user-select:none;-webkit-user-select:none;overflow:hidden}\n.wcp-svg{position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none}';
    document.head.appendChild(st);
  }

  function build() {
    injectStyles();
    overlay = el('div', 'wcp-layer');
    overlay.classList.add('wcp-off');
    var box = el('div', 'wcp-box');

    var head = el('div', 'wcp-head');
    head.appendChild(el('span', 'wcp-title', 'Pick on screen'));
    var close = el('button', 'wcp-close', '\u2715 Close');
    close.type = 'button';
    close.addEventListener('click', closePicker);
    head.appendChild(close);

    var tools = el('div', 'wcp-tools');
    var sizeLabel = el('span', 'wcp-lbl', 'Phone screen (px):');
    wIn = el('input', 'wcp-num'); wIn.type = 'number'; wIn.min = 100; wIn.inputMode = 'numeric';
    hIn = el('input', 'wcp-num'); hIn.type = 'number'; hIn.min = 100; hIn.inputMode = 'numeric';
    var times = el('span', 'wcp-lbl', '\u00D7');
    wIn.value = st.w; hIn.value = st.h;
    [wIn, hIn].forEach(function (i) {
      i.addEventListener('change', function () {
        var w = parseInt(wIn.value, 10), h = parseInt(hIn.value, 10);
        if (w >= 100 && h >= 100) { st.w = w; st.h = h; save(); fit(); }
        else { wIn.value = st.w; hIn.value = st.h; }
      });
    });
    tools.appendChild(sizeLabel); tools.appendChild(wIn); tools.appendChild(times); tools.appendChild(hIn);

    var tools2 = el('div', 'wcp-tools');
    var shotBtn = el('button', 'wcp-btn', '\uD83D\uDDBC Load screenshot');
    shotBtn.type = 'button';
    fileIn = el('input'); fileIn.type = 'file'; fileIn.accept = 'image/*'; fileIn.hidden = true;
    shotBtn.addEventListener('click', function () { fileIn.click(); });
    fileIn.addEventListener('change', onShot);
    var clearBtn = el('button', 'wcp-btn', 'Clear');
    clearBtn.type = 'button';
    clearBtn.addEventListener('click', function () { st.shot = null; save(); applyShot(); });
    var lab = el('label', 'wcp-check');
    instantIn = el('input'); instantIn.type = 'checkbox'; instantIn.checked = st.instant;
    instantIn.addEventListener('change', function () { st.instant = instantIn.checked; save(); });
    lab.appendChild(instantIn); lab.appendChild(document.createTextNode(' Send instantly'));
    tools2.appendChild(shotBtn); tools2.appendChild(clearBtn); tools2.appendChild(fileIn); tools2.appendChild(lab);

    readout = el('div', 'wcp-readout', 'Tap = click, drag = swipe');

    pad = el('div', 'wcp-pad');
    svg = svgEl('svg', { preserveAspectRatio: 'none' });
    svg.setAttribute('class', 'wcp-svg');
    pad.appendChild(svg);

    pad.addEventListener('pointerdown', onDown);
    pad.addEventListener('pointermove', onMove);
    pad.addEventListener('pointerup', onUp);
    pad.addEventListener('pointercancel', function () { start = null; draw(); });

    box.appendChild(head); box.appendChild(tools); box.appendChild(tools2);
    box.appendChild(readout); box.appendChild(pad);
    overlay.appendChild(box);
    overlay.addEventListener('pointerdown', function (e) { if (e.target === overlay) { closePicker(); } });
    document.body.appendChild(overlay);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !isOff()) { closePicker(); }
    });
    window.addEventListener('resize', function () { if (!isOff()) { fit(); } });
    applyShot();
  }

  // Size the pad to the phone's aspect ratio so it fits on screen
  function fit() {
    var availW = Math.min(window.innerWidth - 40, 420);
    var availH = Math.max(220, window.innerHeight - 290);
    var scale = Math.min(availW / st.w, availH / st.h);
    pad.style.width = Math.round(st.w * scale) + 'px';
    pad.style.height = Math.round(st.h * scale) + 'px';
    svg.setAttribute('viewBox', '0 0 ' + st.w + ' ' + st.h);
    drawGrid();
  }

  function applyShot() {
    pad.style.backgroundImage = st.shot ? 'url(' + st.shot + ')' : 'none';
    pad.classList.toggle('has-shot', !!st.shot);
  }

  // Screenshots from the phone are already its real size: use that as the screen size
  function onShot() {
    var f = fileIn.files && fileIn.files[0];
    if (!f) { return; }
    var url = URL.createObjectURL(f);
    var img = new Image();
    img.onload = function () {
      var nw = img.naturalWidth, nh = img.naturalHeight;
      var c = document.createElement('canvas');
      var s = Math.min(1, 480 / nw);
      c.width = Math.round(nw * s); c.height = Math.round(nh * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      st.shot = c.toDataURL('image/jpeg', 0.7);
      st.w = nw; st.h = nh; wIn.value = nw; hIn.value = nh;
      save(); applyShot(); fit();
      readout.textContent = 'Screenshot loaded (' + nw + '\u00D7' + nh + '). Tap or drag on it.';
      URL.revokeObjectURL(url);
    };
    img.onerror = function () { readout.textContent = 'Could not read that image'; URL.revokeObjectURL(url); };
    img.src = url;
    fileIn.value = '';
  }

  function toPhone(e) {
    // measure inside the border so the edges map exactly to 0 and the screen size
    var r = pad.getBoundingClientRect();
    var x = Math.round((e.clientX - r.left - pad.clientLeft) / pad.clientWidth * st.w);
    var y = Math.round((e.clientY - r.top - pad.clientTop) / pad.clientHeight * st.h);
    return { x: Math.min(st.w - 1, Math.max(0, x)), y: Math.min(st.h - 1, Math.max(0, y)) };
  }

  function drawGrid() {
    // guide lines every 25% so positions are easy to judge without a screenshot
    var old = svg.querySelectorAll('.g');
    Array.prototype.forEach.call(old, function (n) { n.remove(); });
    [0.25, 0.5, 0.75].forEach(function (f) {
      svg.insertBefore(svgEl('line', { class: 'g', x1: st.w * f, y1: 0, x2: st.w * f, y2: st.h, stroke: 'rgba(255,255,255,.25)', 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke' }), svg.firstChild);
      svg.insertBefore(svgEl('line', { class: 'g', x1: 0, y1: st.h * f, x2: st.w, y2: st.h * f, stroke: 'rgba(255,255,255,.25)', 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke' }), svg.firstChild);
    });
  }

  function draw() {
    Array.prototype.forEach.call(svg.querySelectorAll('.m'), function (n) { n.remove(); });
    if (!start) { return; }
    var r = Math.max(st.w, st.h) * 0.014;
    if (moved && cur) {
      svg.appendChild(svgEl('line', { class: 'm', x1: start.x, y1: start.y, x2: cur.x, y2: cur.y, stroke: '#ff0055', 'stroke-width': 4, 'vector-effect': 'non-scaling-stroke' }));
      svg.appendChild(svgEl('circle', { class: 'm', cx: cur.x, cy: cur.y, r: r, fill: '#00f6fa', stroke: '#fff', 'stroke-width': 2, 'vector-effect': 'non-scaling-stroke' }));
    }
    svg.appendChild(svgEl('circle', { class: 'm', cx: start.x, cy: start.y, r: r, fill: '#ff0055', stroke: '#fff', 'stroke-width': 2, 'vector-effect': 'non-scaling-stroke' }));
  }

  function onDown(e) {
    e.preventDefault();
    try { pad.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    start = toPhone(e); cur = start; moved = false;
    startClient = { x: e.clientX, y: e.clientY };
    draw();
    readout.textContent = 'X ' + start.x + '  Y ' + start.y;
  }

  function onMove(e) {
    if (!start) {
      var h = toPhone(e);
      readout.textContent = 'X ' + h.x + '  Y ' + h.y;
      return;
    }
    cur = toPhone(e);
    if (!moved && Math.hypot(e.clientX - startClient.x, e.clientY - startClient.y) > DRAG_PX) { moved = true; }
    draw();
    readout.textContent = moved
      ? 'Swipe  (' + start.x + ', ' + start.y + ') \u2192 (' + cur.x + ', ' + cur.y + ')'
      : 'X ' + start.x + '  Y ' + start.y;
  }

  function setField(id, v) { var f = document.getElementById(id); if (f) { f.value = v; } }
  function showMethod(cls) { if (window.jQuery) { window.jQuery('.' + cls).trigger('click'); } }

  function onUp(e) {
    if (!start) { return; }
    cur = toPhone(e);
    var query, text;
    if (moved) {
      setField('SX', start.x); setField('SY', start.y); setField('EX', cur.x); setField('EY', cur.y);
      showMethod('gesture');
      query = '?SX=' + start.x + '&SY=' + start.y + '&EX=' + cur.x + '&EY=' + cur.y;
      text = 'Swipe (' + start.x + ', ' + start.y + ') \u2192 (' + cur.x + ', ' + cur.y + ')';
    } else {
      setField('X', start.x); setField('Y', start.y);
      showMethod('xy');
      query = '?X=' + start.x + '&Y=' + start.y;
      text = 'Tap X ' + start.x + '  Y ' + start.y;
    }
    start = null;
    if (!st.instant) {
      readout.textContent = text + ' \u2014 values filled in';
      return;
    }
    if (typeof webhookUrl === 'undefined' || !webhookUrl) {
      readout.textContent = text + ' \u2014 not connected yet, try again';
      return;
    }
    // fetch (no cache) so tapping the same spot twice really sends twice
    fetch(webhookUrl + query, { mode: 'no-cors', cache: 'no-store' })
      .then(function () { readout.textContent = text + ' \u2014 sent \u2713'; })
      .catch(function () { readout.textContent = text + ' \u2014 could not reach the webhook'; });
  }

  function isOff() { return overlay.classList.contains('wcp-off'); }

  function closePicker() {
    overlay.classList.add('wcp-off');
    document.body.classList.remove('wcp-open');
    start = null;
  }

  window.__openPicker = function () {
    if (!overlay) { build(); }
    wIn.value = st.w; hIn.value = st.h; instantIn.checked = st.instant;
    overlay.classList.remove('wcp-off');
    document.body.classList.add('wcp-open');
    fit();
    draw();
    // self-check: if the popup is not really showing, say so instead of failing silently
    var cs = window.getComputedStyle(overlay);
    if (cs.position !== 'fixed' || overlay.offsetHeight < 50) {
      closePicker();
      throw new Error('the popup could not be displayed (styles blocked?)');
    }
  };
})();
