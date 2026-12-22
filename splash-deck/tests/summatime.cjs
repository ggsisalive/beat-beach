const assert = require('node:assert/strict');
const course = require('../range/summatime/course.js');

function play(index, offset, hz) {
  const imps = course.spawnCourse(index);
  const first = imps[0];
  const distance = Math.hypot(first.x, first.z - 7.2);
  const chain = { count: 0, banks: 0 };
  const popped = [];
  const record = (event, imp) => { if (event === 'pop') popped.push(imp.id); };
  course.hit(first, first.x / distance, (first.z - 7.2) / distance, offset, chain, record);
  for (let frame = 0; frame < hz * 6; frame++) course.update(imps, 1 / hz, record);
  assert.equal(new Set(popped).size, popped.length, 'each imp can pop only once');
  assert.equal(chain.count, popped.length, 'each launched imp must eventually pop');
  return { chain, popped };
}

for (const hz of [60, 120, 144]) {
  for (const [index, offset] of [[0, 0], [1, -0.29], [2, 0.27]]) {
    const { chain, popped } = play(index, offset, hz);
    assert.deepEqual(popped, [0, 1, 2]);
    if (index > 0) assert.ok(chain.banks >= 1, 'bank holes require a bumper on this route');
  }
  assert.ok(play(0, 0.95, hz).popped.length < 3, 'edge shots should travel away from the direct line');
}
console.log('All three one-shot lines, wall banks, directional hits, and unique pops passed.');

const { Armory, BLASTERS } = require('../range/summatime/armory.js');
const events = [];
const armory = new Armory((type, data) => events.push({type, data}));
const tick = (seconds) => {
  for (let i = 0; i < Math.round(seconds * 120); i++) armory.tick(1 / 120);
};
const fired = () => events.filter(event => event.type === 'shot');
for (const slot of [0, 1]) {
  armory.reset(slot); events.length = 0;
  armory.press(); tick(1.1); armory.release();
  assert.equal(fired().length, 1, 'single-squeeze toys fire once while held');
  assert.equal(armory.tank.water, BLASTERS[slot].capacity - 1);
}
armory.reset(2); events.length = 0;
armory.press(); tick(.8); assert.equal(fired().length, 0);
armory.release(); tick(.36); assert.equal(fired().length, 4);
assert.deepEqual(events.filter(e => e.type === 'charge').map(e => e.data), [1, 2, 3, 4]);
armory.select(3); events.length = 0;
armory.press(); tick(.54); assert.equal(fired().length, 0); tick(.25);
assert.ok(fired().length > 0); armory.release();
const shotsBefore = fired().length;
tick(.16); assert.equal(fired().length, shotsBefore);
assert.ok(armory.spin > .8, 'brief releases retain turbine spin');
armory.press(); tick(.2); assert.ok(fired().length > shotsBefore);
armory.select(4); events.length = 0; armory.press(); tick(.9); armory.release();
assert.equal(fired()[0].data.power, 1);
armory.select(2); assert.equal(armory.tank.water, 8);
armory.press(); tick(.55); armory.select(4); armory.release();
assert.equal(armory.tank.water, 4, 'switching discards the previous draw');
armory.refill(); tick(1); assert.equal(armory.tank.water, 5);
armory.select(2); armory.refill(); tick(.3); armory.select(0); tick(1);
armory.select(2); assert.equal(armory.tank.water, 8, 'switching before refill completes preserves the tank');

const practice = course.spawnRange(), returned = [];
for (const [id, time] of [[0, 7], [1, 8.25]]) {
  Object.assign(practice[id], {state:'popped', x:3.99, z:-12, soak:1, returnAt:time+course.RETURN_SECONDS});
}
const updateReturns = now => course.returnTargets(practice, now, imp => returned.push(imp.id));
updateReturns(11.999); assert.deepEqual(returned, []);
updateReturns(12); assert.deepEqual(returned, [0]);
assert.deepEqual([practice[0].x, practice[0].z], course.RANGE_PADS[0]);
assert.equal(practice[0].soak, 0);
updateReturns(13.249); assert.deepEqual(returned, [0]);
updateReturns(13.25); updateReturns(17); assert.deepEqual(returned, [0, 1]);
practice[0].state='popped'; practice[0].returnAt=25;
updateReturns(25); assert.deepEqual(returned,[0,1,0]);
console.log('Five blaster triggers, per-tank switching, interrupted refills and repeat five-second returns passed.');
