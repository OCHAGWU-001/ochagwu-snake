/* OCHAGWU Snake — pure game logic, shared by web UI, Android app and Node tests.
   Author: Isaac Ochagwu Ijachi */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SnakeCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var COLS = 21, ROWS = 21;
  var DIRS = { up: {x:0,y:-1}, down: {x:0,y:1}, left: {x:-1,y:0}, right: {x:1,y:0} };
  var OPPOSITE = { up:'down', down:'up', left:'right', right:'left' };
  var FOODS_PER_LEVEL = 5;

  function key(c) { return c.x + ',' + c.y; }

  /* Obstacle patterns unlock as levels rise. Cells stay clear of the centre spawn. */
  function obstaclesForLevel(level) {
    var obs = [], i;
    if (level >= 2) { // four corner blocks
      [[2,2],[3,2],[2,3],[17,2],[18,2],[18,3],[2,17],[2,18],[3,18],[17,18],[18,17],[18,18]]
        .forEach(function (p) { obs.push({x:p[0], y:p[1]}); });
    }
    if (level >= 3) { // side pillars with a centre gap
      for (i = 4; i <= 8; i++) { obs.push({x:5,y:i}); obs.push({x:15,y:20-i}); }
      for (i = 12; i <= 16; i++) { obs.push({x:5,y:i}); obs.push({x:15,y:20-i}); }
    }
    if (level >= 4) { // inner cross arms (gap at centre)
      [[10,5],[10,6],[10,14],[10,15],[5,10],[6,10],[14,10],[15,10]]
        .forEach(function (p) { obs.push({x:p[0], y:p[1]}); });
    }
    if (level >= 5) { // diamond tips
      [[10,2],[2,10],[18,10],[10,18]].forEach(function (p) { obs.push({x:p[0], y:p[1]}); });
    }
    if (level >= 6) { // twin gates
      [[7,7],[7,13],[13,7],[13,13]].forEach(function (p) { obs.push({x:p[0], y:p[1]}); });
    }
    if (level >= 7) { // zigzag sentinels
      [[4,10],[8,4],[12,16],[16,10]].forEach(function (p) { obs.push({x:p[0], y:p[1]}); });
    }
    if (level >= 8) { // inner ring corners
      [[8,8],[12,8],[8,12],[12,12]].forEach(function (p) { obs.push({x:p[0], y:p[1]}); });
    }
    if (level >= 9) { // arrowheads
      [[10,8],[10,12],[8,10],[12,10]].forEach(function (p) { obs.push({x:p[0], y:p[1]}); });
    }
    if (level >= 10) { // fortress posts (levels keep rising past 10, speed capped)
      [[6,6],[14,6],[6,14],[14,14]].forEach(function (p) { obs.push({x:p[0], y:p[1]}); });
    }
    // de-duplicate (patterns overlap at high levels)
    var seen={}, out=[];
    obs.forEach(function(o){var k=o.x+','+o.y; if(!seen[k]){seen[k]=1;out.push(o);}});
    return out;
  }

  var SPEED_MODES = { chill: 1.45, normal: 1, turbo: 0.68 };
  function speedForLevel(level, mode) {
    var lv = (typeof level === 'number' && isFinite(level)) ? Math.max(1, level) : 1;
    var base = Math.max(70, 170 - (lv - 1) * 16); // ms per step, normal mode
    var factor = SPEED_MODES[mode] || 1;
    return Math.max(45, Math.round(base * factor));
  }
  function nextSpeedMode(mode) {
    var order = ['chill', 'normal', 'turbo'];
    var i = order.indexOf(mode);
    if (i < 0) return 'normal'; // unknown/missing mode falls back to normal
    return order[(i + 1) % order.length];
  }
  function levelForFoods(foods) { var f = (typeof foods === 'number' && isFinite(foods) && foods > 0) ? foods : 0; return 1 + Math.floor(f / FOODS_PER_LEVEL); }
  var LEVEL_NAMES = ['Meadow','Corner Blocks','Pillars','Crossroads','Diamond','Twin Gates','Zigzag','Inner Ring','Arrowheads','Fortress'];
  function levelName(level) { var l = (typeof level === 'number' && isFinite(level)) ? Math.max(1, Math.floor(level)) : 1; return l <= 10 ? LEVEL_NAMES[l-1] : 'Fortress +' + (l-10); }
  /* Christmas theme: Dec 1-27, auto-off Dec 28 (3 days after Christmas). */
  function isChristmasSeason(date) {
    var d = date || new Date();
    return d.getMonth() === 11 && d.getDate() >= 1 && d.getDate() <= 27;
  }

  function createGame(opts) {
    opts = opts || {};
    var rng = opts.rng || Math.random;
    var state = {
      cols: COLS, rows: ROWS,
      snake: [{x:10,y:10},{x:9,y:10},{x:8,y:10}],
      dir: 'right', pendingDir: 'right',
      food: null, bonus: null, bonusTicksLeft: 0,
      score: 0, foods: 0, level: 1,
      obstacles: obstaclesForLevel(1),
      wrap: !!opts.wrap, alive: true, won: false, ticks: 0
    };
    state.food = placeFood(state, rng);
    return state;
  }

  function occupied(state, c, ignoreTail) {
    var body = ignoreTail ? state.snake.slice(0, -1) : state.snake;
    for (var i = 0; i < body.length; i++) if (body[i].x === c.x && body[i].y === c.y) return true;
    for (var j = 0; j < state.obstacles.length; j++)
      if (state.obstacles[j].x === c.x && state.obstacles[j].y === c.y) return true;
    return false;
  }

  function placeFood(state, rng) {
    rng = rng || Math.random;
    var free = [];
    for (var y = 0; y < state.rows; y++) for (var x = 0; x < state.cols; x++) {
      var c = {x:x, y:y};
      if (!occupied(state, c, false) &&
          !(state.bonus && state.bonus.x === x && state.bonus.y === y) &&
          !(state.food && state.food.x === x && state.food.y === y)) free.push(c);
    }
    if (!free.length) return null;
    // Clamp the index: an rng returning exactly 1 (or NaN/negative from a
    // stub) used to yield undefined food, which could never be eaten.
    var idx = Math.floor(rng() * free.length);
    if (!(idx >= 0)) idx = 0;
    if (idx >= free.length) idx = free.length - 1;
    return free[idx];
  }

  function setDirection(state, dir) {
    if (!DIRS[dir] || !state.alive) return false;
    if (state.snake.length > 1 && OPPOSITE[state.dir] === dir) return false; // no 180° turn
    state.pendingDir = dir;
    return true;
  }

  /* Advance one step. Returns an event string: move|eat|bonus|levelup|die|win */
  function step(state, rng) {
    if (!state.alive) return 'die';
    rng = rng || Math.random;
    state.dir = state.pendingDir;
    var d = DIRS[state.dir];
    var head = { x: state.snake[0].x + d.x, y: state.snake[0].y + d.y };
    if (state.wrap) {
      head.x = (head.x + state.cols) % state.cols;
      head.y = (head.y + state.rows) % state.rows;
    } else if (head.x < 0 || head.y < 0 || head.x >= state.cols || head.y >= state.rows) {
      state.alive = false; return 'die';
    }
    var eatsFood = state.food && head.x === state.food.x && head.y === state.food.y;
    var eatsBonus = state.bonus && head.x === state.bonus.x && head.y === state.bonus.y;
    var grows = eatsFood || eatsBonus;
    if (occupied(state, head, !grows)) { state.alive = false; return 'die'; }
    state.snake.unshift(head);
    if (!grows) state.snake.pop();
    state.ticks++;

    if (state.bonus && !eatsBonus) {
      state.bonusTicksLeft--;
      if (state.bonusTicksLeft <= 0) state.bonus = null;
    }
    if (eatsBonus) {
      state.score += 50; state.bonus = null; state.bonusTicksLeft = 0;
      return 'bonus';
    }
    if (eatsFood) {
      state.foods++;
      state.score += 10 + (state.level - 1) * 2;
      var newLevel = levelForFoods(state.foods);
      var levelled = newLevel > state.level;
      if (levelled) {
        state.level = newLevel;
        // New obstacles must not land on the snake or on a live bonus fruit
        // (an obstacle over the bonus would make it lethal to collect).
        state.obstacles = obstaclesForLevel(newLevel)
          .filter(function (o) {
            return !state.snake.some(function (s) { return s.x === o.x && s.y === o.y; }) &&
                   !(state.bonus && state.bonus.x === o.x && state.bonus.y === o.y);
          });
      }
      state.food = placeFood(state, rng);
      if (!state.food) { state.won = true; state.alive = false; return 'win'; }
      if (state.foods % FOODS_PER_LEVEL === 0 && !state.bonus) {
        state.bonus = placeFood(state, rng);
        // ~ a few seconds at level speed; no timer if there was no room for it
        state.bonusTicksLeft = state.bonus ? 45 : 0;
      }
      return levelled ? 'levelup' : 'eat';
    }
    return 'move';
  }

  return { COLS: COLS, ROWS: ROWS, DIRS: DIRS, FOODS_PER_LEVEL: FOODS_PER_LEVEL,
           obstaclesForLevel: obstaclesForLevel, speedForLevel: speedForLevel,
           SPEED_MODES: SPEED_MODES, nextSpeedMode: nextSpeedMode,
           levelForFoods: levelForFoods, levelName: levelName, isChristmasSeason: isChristmasSeason, createGame: createGame,
           placeFood: placeFood, setDirection: setDirection, step: step };
});
