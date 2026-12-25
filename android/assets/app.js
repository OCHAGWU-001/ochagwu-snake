/* OCHAGWU Snake — UI layer. Game rules live in snake-core.js.
   Author: Isaac Ochagwu Ijachi */
(function () {
  'use strict';
  var C = window.SnakeCore;
  var canvas = document.getElementById('board');
  var ctx = canvas.getContext('2d');
  var CELL = canvas.width / C.COLS;
  var $ = function (id) { return document.getElementById(id); };

  var game = null, timer = null, running = false, paused = false;
  var reviveUsed = false;
  function isPremium() { return !!(window.OchagwuPremium && window.OchagwuPremium.state.premium); }
  var wrap = localStorage.getItem('snake-wrap') === '1';
  var sound = localStorage.getItem('snake-sound') !== '0';
  var speedMode = localStorage.getItem('snake-speed') || 'normal';
  if (!C.SPEED_MODES[speedMode]) speedMode = 'normal';
  var best = parseInt(localStorage.getItem('snake-best') || '0', 10) || 0;
  var audio = null;
  var christmas = C.isChristmasSeason();
  if (christmas) document.body.classList.add('christmas');

  function buzz(pattern) {
    if (sound && navigator.vibrate) { try { navigator.vibrate(pattern); } catch (e) {} }
  }
  function beep(freq, ms) {
    if (!sound) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      var o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = freq; o.type = 'sine';
      g.gain.setValueAtTime(0.12, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + ms / 1000);
      o.connect(g); g.connect(audio.destination);
      o.start(); o.stop(audio.currentTime + ms / 1000);
    } catch (e) { /* sound is optional */ }
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function draw() {
    var i, x, y;
    ctx.fillStyle = '#0a1f13'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (y = 0; y < C.ROWS; y++) for (x = 0; x < C.COLS; x++)
      if ((x + y) % 2 === 0) ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
    if (christmas) { // falling snow, deterministic per frame time
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (var si = 0; si < 70; si++) {
        var sx = (si * 97 + (Date.now() / 28) * (1 + (si % 3) * 0.4)) % canvas.width;
        var sy = (si * 57 + Date.now() / 16 * (1 + (si % 4) * 0.3)) % canvas.height;
        ctx.beginPath(); ctx.arc(sx, sy, 1.6 + (si % 3), 0, Math.PI * 2); ctx.fill();
      }
    }
    if (!game) return;

    ctx.fillStyle = '#3f6212';
    game.obstacles.forEach(function (o) {
      roundRect(o.x * CELL + 2, o.y * CELL + 2, CELL - 4, CELL - 4, 6); ctx.fill();
      ctx.fillStyle = '#65a30d';
      roundRect(o.x * CELL + 6, o.y * CELL + 5, CELL - 12, 5, 3); ctx.fill();
      ctx.fillStyle = '#3f6212';
    });

    if (game.food) { // apple
      var fx = game.food.x * CELL + CELL / 2, fy = game.food.y * CELL + CELL / 2;
      ctx.fillStyle = '#ff5470';
      ctx.shadowColor = 'rgba(255,84,112,.8)'; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(fx, fy + 2, CELL * 0.36, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#a16207'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(fx, fy - CELL * 0.3); ctx.lineTo(fx + 3, fy - CELL * 0.48); ctx.stroke();
      ctx.fillStyle = '#34e07a';
      ctx.beginPath(); ctx.ellipse(fx + 8, fy - CELL * 0.42, 7, 4, -0.6, 0, Math.PI * 2); ctx.fill();
    }
    if (game.bonus) { // golden fruit, pulsing as it expires
      var bx = game.bonus.x * CELL + CELL / 2, by = game.bonus.y * CELL + CELL / 2;
      var pulse = 1 + 0.18 * Math.sin(Date.now() / 90);
      ctx.fillStyle = '#ffd23f';
      ctx.shadowColor = 'rgba(255,210,63,.95)'; ctx.shadowBlur = 20;
      ctx.beginPath(); ctx.arc(bx, by, CELL * 0.38 * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#92400e'; ctx.font = 'bold ' + Math.round(CELL * 0.5) + 'px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(christmas ? '🎁' : '★', bx, by + 1);
    }

    for (i = game.snake.length - 1; i >= 0; i--) {
      var s = game.snake[i], t = game.snake.length > 1 ? i / (game.snake.length - 1) : 0;
      var pad = 1.5 + t * 4;
      ctx.fillStyle = isPremium() /* Premium Golden Crown skin */
        ? (i === 0 ? '#ffe066' : 'rgb(' + Math.round(245 - t * 60) + ',' + Math.round(197 - t * 70) + ',40)')
        : (i === 0 ? '#b6f34d' : 'rgb(' + Math.round(52 - t * 20) + ',' +
          Math.round(224 - t * 90) + ',' + Math.round(122 - t * 40) + ')');
      if (i === 0) { ctx.shadowColor = 'rgba(182,243,77,.8)'; ctx.shadowBlur = 16; }
      roundRect(s.x * CELL + pad, s.y * CELL + pad, CELL - pad * 2, CELL - pad * 2, 9);
      ctx.fill(); ctx.shadowBlur = 0;
      if (i === 0) { // eyes look toward travel direction
        var d = C.DIRS[game.dir];
        var ex = s.x * CELL + CELL / 2 + d.x * 5, ey = s.y * CELL + CELL / 2 + d.y * 5;
        var px = d.y !== 0 ? 6 : 0, py = d.x !== 0 ? 6 : 0;
        ctx.fillStyle = '#04150a';
        [[ex - px, ey - py], [ex + px, ey + py]].forEach(function (e) {
          ctx.beginPath(); ctx.arc(e[0], e[1], 3.4, 0, Math.PI * 2); ctx.fill();
        });
        if (isPremium()) { ctx.font = Math.round(CELL * 0.8) + 'px sans-serif';
          ctx.textAlign = 'center'; ctx.fillText('👑', s.x * CELL + CELL / 2, s.y * CELL - 2); }
      }
    }
    $('score').textContent = game.score;
    $('best').textContent = Math.max(best, game.score);
    $('level').textContent = game.level + ' · ' + C.levelName(game.level);
    $('length').textContent = game.snake.length;
  }

  function showToast() {
    var t = $('toast'); if (!t) return;
    t.textContent = (christmas ? '🎄 ' : '') + 'Level ' + game.level + ' — ' + C.levelName(game.level) + '!';
    t.classList.add('show'); setTimeout(function(){ t.classList.remove('show'); }, 1600);
  }
  function showOverlay(title, text, btn) {
    $('overlay-title').textContent = title;
    $('overlay-text').innerHTML = text;
    $('overlay-btn').textContent = btn;
    $('overlay').classList.remove('hidden');
  }
  function hideOverlay() { $('overlay').classList.add('hidden'); }

  function schedule() {
    clearInterval(timer);
    timer = setInterval(tick, C.speedForLevel(game.level, speedMode));
  }
  function tick() {
    if (!running || paused) return;
    var ev = C.step(game);
    if (ev === 'eat') { beep(660, 90); buzz(18); }
    else if (ev === 'bonus') { buzz([30, 40, 30]); beep(990, 140); setTimeout(function () { beep(1320, 140); }, 90); }
    else if (ev === 'levelup') { showToast(); beep(523, 110); setTimeout(function () { beep(784, 160); }, 100); schedule(); }
    draw();
    if (ev === 'die' && isPremium() && !reviveUsed) { // Premium Second Chance, once per game
      reviveUsed = true;
      game.alive = true;
      game.snake = [{x:10,y:10},{x:9,y:10},{x:8,y:10}];
      game.dir = 'right'; game.pendingDir = 'right';
      var t2 = $('toast'); if (t2) { t2.textContent = '👑 Premium Second Chance — you are back!'; t2.classList.add('show');
        setTimeout(function(){ t2.classList.remove('show'); }, 1800); }
      beep(880, 160); draw(); return;
    }
    if (ev === 'die' || ev === 'win') gameOver(ev === 'win');
  }

  function start() {
    game = C.createGame({ wrap: wrap }); reviveUsed = false;
    try { // Rewarded-ad Golden Boost: start with a golden fruit (+50)
      var boost = JSON.parse(localStorage.getItem('ochagwu_golden_boost') || '{}');
      if (boost.count > 0) {
        boost.count--; localStorage.setItem('ochagwu_golden_boost', JSON.stringify(boost));
        game.bonus = C.placeFood(game); game.bonusTicksLeft = game.bonus ? 90 : 0;
      }
    } catch (e) {}
    running = true; paused = false;
    $('pause-btn').textContent = '⏸ Pause';
    hideOverlay(); draw(); schedule();
  }
  function gameOver(won) {
    running = false; clearInterval(timer);
    beep(won ? 1046 : 180, won ? 300 : 350); buzz(won ? [60, 60, 120] : 220);
    var isBest = game.score > best;
    if (isBest) { best = game.score; localStorage.setItem('snake-best', String(best)); }
    draw();
    showOverlay(won ? '🏆 You filled the board!' : '💀 Game over',
      'Score <strong>' + game.score + '</strong> · Level ' + game.level +
      ' · Length ' + game.snake.length +
      (isBest ? '<br>🎉 New personal best!' : '<br>Best: ' + best),
      '▶ Play again');
    if (window.OchagwuAds) window.OchagwuAds.naturalBreak(); // sparse interstitial, free only
  }
  function togglePause() {
    if (!running) return;
    paused = !paused;
    $('pause-btn').textContent = paused ? '▶ Resume' : '⏸ Pause';
    if (paused) showOverlay('⏸ Paused', 'Take a breath. The snake waits.', '▶ Resume');
    else hideOverlay();
  }

  function turn(dir) { if (game && running && !paused) C.setDirection(game, dir); }

  document.addEventListener('keydown', function (e) {
    var map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
                w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
    if (map[e.key]) { e.preventDefault(); turn(map[e.key]); }
    else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (!running) start(); else togglePause();
    } else if (e.key === 'p' || e.key === 'P') togglePause();
  });

  document.querySelectorAll('.dpad button').forEach(function (b) {
    b.addEventListener('touchstart', function (e) { e.preventDefault(); turn(b.dataset.dir); }, { passive: false });
    b.addEventListener('mousedown', function () { turn(b.dataset.dir); });
  });

  var touchStart = null;
  canvas.addEventListener('touchstart', function (e) {
    touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });
  canvas.addEventListener('touchmove', function (e) {
    if (!touchStart) return;
    var dx = e.touches[0].clientX - touchStart.x, dy = e.touches[0].clientY - touchStart.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });

  $('overlay-btn').addEventListener('click', function () { paused && running ? togglePause() : start(); });
  $('pause-btn').addEventListener('click', togglePause);
  $('restart-btn').addEventListener('click', start);
  function syncToggles() {
    $('wrap-btn').textContent = wrap ? '🌀 Wrap' : '🧱 Walls';
    $('wrap-btn').setAttribute('aria-pressed', String(wrap));
    $('sound-btn').textContent = sound ? '🔊 Sound' : '🔇 Muted';
    $('speed-btn').textContent = { chill: '🐢 Chill', normal: '🐍 Normal', turbo: '🚀 Turbo' }[speedMode];
    $('speed-btn').setAttribute('aria-label', 'Speed mode: ' + speedMode + '. Tap to change.');
    $('sound-btn').setAttribute('aria-pressed', String(sound));
  }
  $('wrap-btn').addEventListener('click', function () {
    wrap = !wrap; localStorage.setItem('snake-wrap', wrap ? '1' : '0');
    if (game) game.wrap = wrap;
    if (christmas) {
    document.querySelector('h1').innerHTML = '🎄 OCHAGWU <span>Snake</span> 🎅';
    document.querySelector('.tag').textContent = 'Merry Christmas! Eat, level up, grab the golden gift 🎁';
    $('overlay-text').innerHTML = 'Christmas theme until Dec 27.<br>Golden gift = +50, but it vanishes fast!';
  }
  syncToggles();
  });
  $('speed-btn').addEventListener('click', function () {
    speedMode = C.nextSpeedMode(speedMode);
    localStorage.setItem('snake-speed', speedMode);
    if (christmas) {
    document.querySelector('h1').innerHTML = '🎄 OCHAGWU <span>Snake</span> 🎅';
    document.querySelector('.tag').textContent = 'Merry Christmas! Eat, level up, grab the golden gift 🎁';
    $('overlay-text').innerHTML = 'Christmas theme until Dec 27.<br>Golden gift = +50, but it vanishes fast!';
  }
  syncToggles();
    if (running && !paused) schedule();
  });
  $('sound-btn').addEventListener('click', function () {
    sound = !sound; localStorage.setItem('snake-sound', sound ? '1' : '0'); syncToggles();
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && running && !paused) togglePause();
  });

  if (christmas) {
    document.querySelector('h1').innerHTML = '🎄 OCHAGWU <span>Snake</span> 🎅';
    document.querySelector('.tag').textContent = 'Merry Christmas! Eat, level up, grab the golden gift 🎁';
    $('overlay-text').innerHTML = 'Christmas theme until Dec 27.<br>Golden gift = +50, but it vanishes fast!';
  }
  syncToggles();
  game = C.createGame({ wrap: wrap });
  draw();
})();
