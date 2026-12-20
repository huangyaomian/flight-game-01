// World-generation tests for Aurora Courier (node --test tests/world.test.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { COURSES } from '../game/src/config.js';
import { buildCourse, isLand, terrainHeight, groundFeatures } from '../game/src/world.js';

test('every route builds its rings, stars, balloons and a runway', () => {
  for (const course of COURSES) {
    const world = buildCourse(course, 7);
    assert.equal(world.rings.length, course.rings);
    assert.ok(world.stars.length >= course.rings);
    assert.ok(world.balloons.length >= 5);
    assert.ok(world.runway.length > 300);
    for (const ring of world.rings) {
      assert.ok(ring.y >= 50 && ring.y <= 330, `ring altitude ${ring.y}`);
      assert.equal(ring.radius, course.ringRadius);
    }
  }
});

test('course generation is deterministic for a seed', () => {
  const a = buildCourse(COURSES[0], 42);
  const b = buildCourse(COURSES[0], 42);
  assert.deepEqual(a.rings, b.rings);
  const c = buildCourse(COURSES[0], 43);
  assert.notDeepEqual(a.rings, c.rings);
});

test('rings march forward and the runway sits beyond the last ring', () => {
  const world = buildCourse(COURSES[1], 7);
  for (let i = 1; i < world.rings.length; i++) {
    const d = Math.hypot(
      world.rings[i].x - world.rings[i - 1].x,
      world.rings[i].z - world.rings[i - 1].z);
    assert.ok(d > 200 && d < 460, `ring spacing ${d}`);
  }
  const last = world.rings[world.rings.length - 1];
  assert.ok(Math.hypot(world.runway.x - last.x, world.runway.z - last.z) > 400);
});

test('terrain is sea-level off the island and raised on it', () => {
  assert.equal(terrainHeight(9000, 0), 0);
  assert.equal(isLand(9000, 0), false);
  let raised = 0;
  for (let z = 0; z < 6000; z += 300) {
    if (terrainHeight(0, z) > 5) raised++;
  }
  assert.ok(raised > 5);
});

test('ground features only stand on land', () => {
  const features = groundFeatures(0, 2000, 1400);
  assert.ok(features.length > 10);
  for (const f of features) assert.ok(isLand(f.x, f.z));
});
