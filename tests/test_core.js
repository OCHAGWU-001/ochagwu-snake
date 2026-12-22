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

console.log(`\n${n} tests passed`);
