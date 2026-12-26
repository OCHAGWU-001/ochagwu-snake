/* Tests for snake-core.js — run: node tests/test_core.js */
'use strict';
const assert = require('assert');
const C = require('../snake-core.js');
let n = 0;
function t(name, fn) { fn(); n++; console.log('ok -', name); }
const rng0 = () => 0; // deterministic: first free cell

t('new game spawns centred, alive, with food off the snake', () => {
  const g = C.createGame({ rng: rng0 });
  assert.strictEqual(g.snake.length, 3);
  assert.deepStrictEqual(g.snake[0], { x: 10, y: 10 });
  assert.ok(g.food && !g.snake.some(s => s.x === g.food.x && s.y === g.food.y));
  assert.strictEqual(g.level, 1); assert.strictEqual(g.score, 0);
});

t('step moves the head and keeps length', () => {
  const g = C.createGame({ rng: rng0 }); g.food = { x: 0, y: 0 };
  assert.strictEqual(C.step(g, rng0), 'move');
  assert.deepStrictEqual(g.snake[0], { x: 11, y: 10 });
  assert.strictEqual(g.snake.length, 3);
});

t('180-degree turn is rejected', () => {
  const g = C.createGame({ rng: rng0 });
  assert.strictEqual(C.setDirection(g, 'left'), false);
  assert.strictEqual(C.setDirection(g, 'up'), true);
});

t('hitting a wall kills (walls mode)', () => {
  const g = C.createGame({ rng: rng0 }); g.food = { x: 0, y: 0 };
  g.snake = [{ x: 20, y: 10 }, { x: 19, y: 10 }];
  assert.strictEqual(C.step(g, rng0), 'die'); assert.strictEqual(g.alive, false);
});

t('wrap mode wraps around the edge', () => {
  const g = C.createGame({ rng: rng0, wrap: true }); g.food = { x: 5, y: 5 };
  g.snake = [{ x: 20, y: 10 }, { x: 19, y: 10 }];
  assert.strictEqual(C.step(g, rng0), 'move');
  assert.deepStrictEqual(g.snake[0], { x: 0, y: 10 });
});

t('eating food grows, scores and respawns food', () => {
  const g = C.createGame({ rng: rng0 }); g.food = { x: 11, y: 10 };
  assert.strictEqual(C.step(g, rng0), 'eat');
  assert.strictEqual(g.snake.length, 4); assert.strictEqual(g.score, 10);
  assert.ok(g.food && !(g.food.x === 11 && g.food.y === 10));
});

t('biting yourself kills', () => {
  const g = C.createGame({ rng: rng0 }); g.food = { x: 0, y: 0 };
  g.snake = [{x:10,y:10},{x:10,y:11},{x:11,y:11},{x:11,y:10},{x:12,y:10}];
  g.dir = 'right'; g.pendingDir = 'right';
  assert.strictEqual(C.step(g, rng0), 'die');
});

t('moving into the vacating tail cell is allowed', () => {
  const g = C.createGame({ rng: rng0 }); g.food = { x: 0, y: 0 };
  g.snake = [{x:10,y:10},{x:9,y:10},{x:9,y:11},{x:10,y:11}];
  g.dir = 'down'; g.pendingDir = 'down';
  assert.strictEqual(C.step(g, rng0), 'move');
});

t('levels rise every 5 foods and speed increases', () => {
  assert.strictEqual(C.levelForFoods(0), 1);
  assert.strictEqual(C.levelForFoods(5), 2);
  assert.strictEqual(C.levelForFoods(12), 3);
  assert.ok(C.speedForLevel(2) < C.speedForLevel(1));
  assert.ok(C.speedForLevel(99) >= 70);
});

t('obstacles appear from level 2 and grow with level', () => {
  assert.strictEqual(C.obstaclesForLevel(1).length, 0);
  assert.ok(C.obstaclesForLevel(2).length > 0);
  assert.ok(C.obstaclesForLevel(5).length > C.obstaclesForLevel(2).length);
  assert.ok(!C.obstaclesForLevel(5).some(o => o.x === 10 && o.y === 10));
});

t('hitting an obstacle kills', () => {
  const g = C.createGame({ rng: rng0 }); g.food = { x: 0, y: 0 };
  g.obstacles = [{ x: 11, y: 10 }];
  assert.strictEqual(C.step(g, rng0), 'die');
});

t('bonus fruit spawns on level-up food and pays 50', () => {
  const g = C.createGame({ rng: rng0 });
  g.foods = 4; g.food = { x: 11, y: 10 };
  assert.strictEqual(C.step(g, rng0), 'levelup');
  assert.strictEqual(g.level, 2); assert.ok(g.bonus);
  g.snake = [{ x: g.bonus.x - 1, y: g.bonus.y }, { x: g.bonus.x - 2, y: g.bonus.y }];
  g.dir = 'right'; g.pendingDir = 'right'; g.obstacles = [];
  const before = g.score;
  assert.strictEqual(C.step(g, rng0), 'bonus');
  assert.strictEqual(g.score, before + 50);
});

t('bonus fruit expires after its ticks', () => {
  const g = C.createGame({ rng: rng0 }); g.food = { x: 0, y: 0 };
  g.bonus = { x: 0, y: 20 }; g.bonusTicksLeft = 1;
  C.step(g, rng0);
  assert.strictEqual(g.bonus, null);
});

t('food never spawns on snake or obstacles (500 tries)', () => {
  const g = C.createGame({});
  g.level = 5; g.obstacles = C.obstaclesForLevel(5);
  for (let i = 0; i < 500; i++) {
    const f = C.placeFood(g, Math.random);
    assert.ok(!g.snake.some(s => s.x === f.x && s.y === f.y));
    assert.ok(!g.obstacles.some(o => o.x === f.x && o.y === f.y));
  }
});

t('speed modes scale the step interval', () => {
  assert.ok(C.speedForLevel(1, 'chill') > C.speedForLevel(1, 'normal'));
  assert.ok(C.speedForLevel(1, 'turbo') < C.speedForLevel(1, 'normal'));
  assert.strictEqual(C.speedForLevel(1, 'normal'), C.speedForLevel(1));
  assert.strictEqual(C.speedForLevel(1, 'bogus'), C.speedForLevel(1));
  assert.ok(C.speedForLevel(99, 'turbo') >= 45);
});

t('nextSpeedMode cycles chill -> normal -> turbo', () => {
  assert.strictEqual(C.nextSpeedMode('chill'), 'normal');
  assert.strictEqual(C.nextSpeedMode('normal'), 'turbo');
  assert.strictEqual(C.nextSpeedMode('turbo'), 'chill');
});


t('v1.3 levels 6-10 add obstacles, no duplicates, centre clear', () => {
  for (let l=6;l<=10;l++) assert.ok(C.obstaclesForLevel(l).length > C.obstaclesForLevel(l-1).length, 'level '+l);
  const o=C.obstaclesForLevel(10), keys=new Set(o.map(p=>p.x+','+p.y));
  assert.strictEqual(keys.size,o.length);
  assert.ok(!o.some(p=>p.x===10&&p.y===10));
  assert.strictEqual(C.levelName(1),'Meadow'); assert.strictEqual(C.levelName(10),'Fortress');
  assert.strictEqual(C.levelName(12),'Fortress +2');
});
t('christmas theme Dec1-27 only, off Dec28', () => {
  assert.ok(C.isChristmasSeason(new Date(2026,11,1)));
  assert.ok(C.isChristmasSeason(new Date(2026,11,25)));
  assert.ok(C.isChristmasSeason(new Date(2026,11,27)));
  assert.ok(!C.isChristmasSeason(new Date(2026,11,28)));
  assert.ok(!C.isChristmasSeason(new Date(2026,10,30)));
  assert.ok(!C.isChristmasSeason(new Date(2027,0,1)));
});

/* --- Edge cases added 23 Dec 2026 --- */

t('wrap mode wraps on all four edges', () => {
  const cases = [
    [{ x: 0, y: 10 }, { x: 1, y: 10 }, 'left', { x: 20, y: 10 }],
    [{ x: 20, y: 10 }, { x: 19, y: 10 }, 'right', { x: 0, y: 10 }],
    [{ x: 10, y: 0 }, { x: 10, y: 1 }, 'up', { x: 10, y: 20 }],
    [{ x: 10, y: 20 }, { x: 10, y: 19 }, 'down', { x: 10, y: 0 }],
  ];
  for (const [head, neck, dir, want] of cases) {
    const g = C.createGame({ rng: rng0, wrap: true }); g.food = { x: 5, y: 5 };
    g.snake = [head, neck]; g.dir = dir; g.pendingDir = dir;
    assert.strictEqual(C.step(g, rng0), 'move', dir);
    assert.deepStrictEqual(g.snake[0], want, dir);
    assert.strictEqual(g.alive, true, dir);
  }
});

t('walls mode kills on all four edges', () => {
  const cases = [
    [{ x: 0, y: 10 }, { x: 1, y: 10 }, 'left'],
    [{ x: 20, y: 10 }, { x: 19, y: 10 }, 'right'],
    [{ x: 10, y: 0 }, { x: 10, y: 1 }, 'up'],
    [{ x: 10, y: 20 }, { x: 10, y: 19 }, 'down'],
  ];
  for (const [head, neck, dir] of cases) {
    const g = C.createGame({ rng: rng0 }); g.food = { x: 5, y: 5 };
    g.snake = [head, neck]; g.dir = dir; g.pendingDir = dir;
    assert.strictEqual(C.step(g, rng0), 'die', dir);
    assert.strictEqual(g.alive, false, dir);
  }
});

t('wrapping into an obstacle or your own body still kills', () => {
  const g = C.createGame({ rng: rng0, wrap: true }); g.food = { x: 5, y: 5 };
  g.snake = [{ x: 20, y: 10 }, { x: 19, y: 10 }]; g.obstacles = [{ x: 0, y: 10 }];
  assert.strictEqual(C.step(g, rng0), 'die');
  const h = C.createGame({ rng: rng0, wrap: true }); h.food = { x: 5, y: 5 };
  h.snake = [{ x: 20, y: 10 }, { x: 19, y: 10 }, { x: 0, y: 10 }, { x: 0, y: 11 }];
  assert.strictEqual(C.step(h, rng0), 'die');
});

t('growing into the tail cell kills (tail does not vacate when eating)', () => {
  const g = C.createGame({ rng: rng0 });
  g.snake = [{x:10,y:10},{x:9,y:10},{x:9,y:11},{x:10,y:11}];
  g.dir = 'down'; g.pendingDir = 'down'; g.food = { x: 10, y: 11 }; // on the tail
  assert.strictEqual(C.step(g, rng0), 'die');
  assert.strictEqual(g.alive, false);
});

t('two quick turns in one tick cannot reverse the snake', () => {
  const g = C.createGame({ rng: rng0 }); g.food = { x: 0, y: 0 };
  assert.strictEqual(C.setDirection(g, 'up'), true);
  assert.strictEqual(C.setDirection(g, 'left'), false); // still committed to 'right'
  assert.strictEqual(C.step(g, rng0), 'move');
  assert.deepStrictEqual(g.snake[0], { x: 10, y: 9 });
  assert.strictEqual(C.setDirection(g, 'left'), true); // legal once heading up
});

t('level-up obstacles never land on the snake, food or bonus fruit', () => {
  // Bonus fruit sitting where the next level's pillars will appear.
  const g = C.createGame({ rng: rng0 });
  g.level = 2; g.foods = 9; g.obstacles = C.obstaclesForLevel(2);
  g.bonus = { x: 5, y: 4 }; g.bonusTicksLeft = 40; // level-3 pillar cell
  g.food = { x: 11, y: 10 };
  assert.strictEqual(C.step(g, rng0), 'levelup');
  assert.strictEqual(g.level, 3);
  assert.ok(!g.obstacles.some(o => o.x === 5 && o.y === 4), 'obstacle on bonus');
  assert.deepStrictEqual(g.bonus, { x: 5, y: 4 });
  assert.ok(!g.obstacles.some(o => g.snake.some(s => s.x === o.x && s.y === o.y)), 'obstacle on snake');
  assert.ok(!g.obstacles.some(o => o.x === g.food.x && o.y === g.food.y), 'obstacle on food');
  // Snake body over a cell the next pattern wants (level-9 arrowhead at 8,10).
  const h = C.createGame({ rng: rng0 });
  h.level = 8; h.foods = 39; h.obstacles = C.obstaclesForLevel(8);
  h.food = { x: 11, y: 10 };
  assert.strictEqual(C.step(h, rng0), 'levelup');
  assert.strictEqual(h.level, 9);
  assert.ok(!h.obstacles.some(o => h.snake.some(s => s.x === o.x && s.y === o.y)), 'obstacle on snake');
  assert.ok(!h.obstacles.some(o => o.x === h.food.x && o.y === h.food.y), 'obstacle on food');
  if (h.bonus) assert.ok(!h.obstacles.some(o => o.x === h.bonus.x && o.y === h.bonus.y), 'obstacle on bonus');
});

t('obstacle patterns stay in bounds, de-duplicated, spawn clear (levels 1-15)', () => {
  let prev = 0;
  for (let l = 1; l <= 15; l++) {
    const o = C.obstaclesForLevel(l);
    assert.ok(o.length >= prev, 'level ' + l + ' shrank'); prev = o.length;
    const keys = new Set(o.map(p => p.x + ',' + p.y));
    assert.strictEqual(keys.size, o.length, 'level ' + l + ' duplicates');
    for (const p of o) assert.ok(p.x >= 0 && p.x < C.COLS && p.y >= 0 && p.y < C.ROWS, 'level ' + l + ' out of bounds');
    assert.ok(!o.some(p => (p.x === 10 && p.y === 10) || (p.x === 9 && p.y === 10)), 'level ' + l + ' blocks spawn');
  }
});

t('bonus expiry boundary: last tick still edible, then gone', () => {
  const g = C.createGame({ rng: rng0 }); g.food = { x: 0, y: 0 };
  g.bonus = { x: 0, y: 20 }; g.bonusTicksLeft = 2;
  C.step(g, rng0);
  assert.deepStrictEqual(g.bonus, { x: 0, y: 20 }); assert.strictEqual(g.bonusTicksLeft, 1);
  C.step(g, rng0);
  assert.strictEqual(g.bonus, null); assert.strictEqual(g.bonusTicksLeft, 0);
  const h = C.createGame({ rng: rng0 }); h.food = { x: 0, y: 0 };
  h.bonus = { x: 11, y: 10 }; h.bonusTicksLeft = 1; // eaten on its final tick
  assert.strictEqual(C.step(h, rng0), 'bonus');
  assert.strictEqual(h.score, 50); assert.strictEqual(h.snake.length, 4);
});

t('active bonus is not replaced or re-timed at the next level-up', () => {
  const g = C.createGame({ rng: rng0 });
  g.level = 2; g.foods = 9; g.obstacles = C.obstaclesForLevel(2);
  g.bonus = { x: 0, y: 20 }; g.bonusTicksLeft = 40; g.food = { x: 11, y: 10 };
  assert.strictEqual(C.step(g, rng0), 'levelup');
  assert.deepStrictEqual(g.bonus, { x: 0, y: 20 });
  assert.strictEqual(g.bonusTicksLeft, 39); // counted down, not reset to 45
});

t('placeFood excludes current food/bonus and returns null on a full board', () => {
  const g = C.createGame({ rng: rng0 });
  g.food = { x: 0, y: 0 }; g.bonus = { x: 1, y: 0 };
  assert.deepStrictEqual(C.placeFood(g, rng0), { x: 2, y: 0 });
  const full = C.createGame({ rng: rng0 });
  full.snake = [];
  for (let y = 0; y < C.ROWS; y++) for (let x = 0; x < C.COLS; x++) full.snake.push({ x, y });
  full.food = null; full.bonus = null;
  assert.strictEqual(C.placeFood(full, rng0), null);
  full.snake = full.snake.filter(c => !(c.x === 20 && c.y === 20));
  assert.deepStrictEqual(C.placeFood(full, () => 0.999), { x: 20, y: 20 });
});

t('speed modes: exact intervals, caps, unknown mode falls back to normal', () => {
  assert.strictEqual(C.speedForLevel(1, 'normal'), 170);
  assert.strictEqual(C.speedForLevel(1, 'chill'), 247);
  assert.strictEqual(C.speedForLevel(1, 'turbo'), 116);
  assert.strictEqual(C.speedForLevel(8, 'normal'), 70); // base floor
  assert.strictEqual(C.speedForLevel(99, 'turbo'), 48);
  assert.strictEqual(C.speedForLevel(99, 'chill'), 102);
  for (const mode of ['chill', 'normal', 'turbo']) {
    let prev = Infinity;
    for (let l = 1; l <= 20; l++) {
      const s = C.speedForLevel(l, mode);
      assert.ok(s <= prev && s >= 45, mode + ' level ' + l); prev = s;
    }
  }
  assert.strictEqual(C.nextSpeedMode('bogus'), 'normal');
  assert.strictEqual(C.nextSpeedMode(undefined), 'normal');
});

t('food score scales with level', () => {
  const g = C.createGame({ rng: rng0 });
  g.level = 3; g.foods = 10; g.obstacles = []; g.food = { x: 11, y: 10 };
  assert.strictEqual(C.step(g, rng0), 'eat');
  assert.strictEqual(g.score, 14); // 10 + (3-1)*2
});

t('guards: dead game is a no-op, invalid direction rejected, length-1 may reverse', () => {
  const g = C.createGame({ rng: rng0 }); g.food = { x: 0, y: 0 };
  g.alive = false;
  assert.strictEqual(C.step(g, rng0), 'die');
  assert.strictEqual(g.ticks, 0); assert.strictEqual(g.score, 0);
  assert.strictEqual(C.setDirection(g, 'up'), false);
  const h = C.createGame({ rng: rng0 });
  assert.strictEqual(C.setDirection(h, 'north'), false);
  assert.strictEqual(h.pendingDir, 'right');
  h.snake = [{ x: 10, y: 10 }];
  assert.strictEqual(C.setDirection(h, 'left'), true);
});

t('filling the board wins', () => {
  const g = C.createGame({ rng: rng0 });
  g.snake = [{ x: 10, y: 10 }];
  for (let y = 0; y < C.ROWS; y++) for (let x = 0; x < C.COLS; x++)
    if (!(x === 10 && y === 10) && !(x === 11 && y === 10)) g.snake.push({ x, y });
  g.food = { x: 11, y: 10 };
  assert.strictEqual(C.step(g, rng0), 'win');
  assert.strictEqual(g.won, true); assert.strictEqual(g.alive, false);
  assert.strictEqual(g.snake.length, C.COLS * C.ROWS);
});

t('no room for bonus fruit leaves no dangling bonus timer', () => {
  const g = C.createGame({ rng: rng0 });
  g.snake = [{ x: 10, y: 10 }];
  for (let y = 0; y < C.ROWS; y++) for (let x = 0; x < C.COLS; x++)
    if (!(x === 10 && y === 10) && !(x === 11 && y === 10) && !(x === 0 && y === 0)) g.snake.push({ x, y });
  g.foods = 4; g.food = { x: 11, y: 10 }; // level-up eat; one cell left for food, none for bonus
  assert.strictEqual(C.step(g, rng0), 'levelup');
  assert.deepStrictEqual(g.food, { x: 0, y: 0 });
  assert.strictEqual(g.bonus, null);
  assert.strictEqual(g.bonusTicksLeft, 0);
});

t('placeFood clamps an out-of-range rng instead of returning undefined', () => {
  const g = C.createGame({ rng: rng0 });
  const last = C.placeFood(g, () => 1); // exactly 1 used to index past the end
  assert.ok(last && last.x >= 0 && last.x < C.COLS && last.y >= 0 && last.y < C.ROWS);
  assert.deepStrictEqual(C.placeFood(g, () => NaN), C.placeFood(g, rng0));
  assert.deepStrictEqual(C.placeFood(g, () => -1), C.placeFood(g, rng0));
});
t('corrupt foods/level values cannot produce level 0, NaN speed or undefined name', () => {
  assert.strictEqual(C.levelForFoods(-5), 1);
  assert.strictEqual(C.levelForFoods(NaN), 1);
  assert.strictEqual(C.levelName(0), 'Meadow');
  assert.strictEqual(C.levelName(NaN), 'Meadow');
  assert.ok(Number.isFinite(C.speedForLevel(NaN, 'normal')));
  assert.strictEqual(C.speedForLevel(1, 'normal'), 170);
});
console.log(`\n${n} tests passed`);
