// Deterministic world generation: ring courses, stars, balloons and the
// scattered island furniture (pines, houses, lighthouse) the renderer draws.

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildCourse(course, seed) {
  const rng = makeRng(seed * 7919 + course.rings * 131);
  const rings = [];
  let x = 0, z = 520, heading = 0, alt = 150;
  for (let i = 0; i < course.rings; i++) {
    heading += (rng() - 0.5) * 0.85;
    heading = Math.max(-1.15, Math.min(1.15, heading));
    alt += (rng() - 0.48) * 95;
    alt = Math.max(62, Math.min(310, alt));
    x += Math.sin(heading) * course.spacing;
    z += Math.cos(heading) * course.spacing;
    rings.push({ x, y: alt, z, heading, radius: course.ringRadius, passed: false });
  }
  // The landing strip sits beyond the last ring, aligned with its heading.
  const last = rings[rings.length - 1];
  const runway = {
    x: last.x + Math.sin(last.heading) * 620,
    z: last.z + Math.cos(last.heading) * 620,
    heading: last.heading, length: 460, width: 46,
  };
  const stars = [];
  for (let i = 0; i < course.rings * 2; i++) {
    const a = rings[Math.floor(rng() * rings.length)];
    stars.push({
      x: a.x + (rng() - 0.5) * 260, y: 60 + rng() * 240,
      z: a.z + (rng() - 0.5) * 260, taken: false, spin: rng() * 6.28,
    });
  }
  const balloons = [];
  for (let i = 0; i < 5 + course.rings / 4; i++) {
    const a = rings[Math.floor(rng() * rings.length)];
    balloons.push({
      x: a.x + (rng() - 0.5) * 520, y: 90 + rng() * 190,
      z: a.z + (rng() - 0.5) * 520, hue: Math.floor(rng() * 5),
      bob: rng() * 6.28,
    });
  }
  return { rings, runway, stars, balloons };
}

// Island furniture on a fixed grid so it streams past deterministically.
export function groundFeatures(cx, cz, radius) {
  const out = [];
  const cell = 190;
  const x0 = Math.floor((cx - radius) / cell), x1 = Math.floor((cx + radius) / cell);
  const z0 = Math.floor((cz - radius) / cell), z1 = Math.floor((cz + radius) / cell);
  for (let gx = x0; gx <= x1; gx++) {
    for (let gz = z0; gz <= z1; gz++) {
      const h = hash2(gx, gz);
      if (h < 0.34) continue;
      const x = gx * cell + (hash2(gx * 3 + 1, gz) - 0.5) * 120;
      const z = gz * cell + (hash2(gx, gz * 5 + 2) - 0.5) * 120;
      if (!isLand(x, z)) continue;
      const kind = h > 0.93 ? 'house' : h > 0.86 ? 'lighthouse' : 'pine';
      out.push({ x, z, kind, s: 0.8 + hash2(gx + 9, gz + 4) * 0.7 });
    }
  }
  return out;
}

export function hash2(a, b) {
  let n = (a * 374761393 + b * 668265263) | 0;
  n = (n ^ (n >> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >> 16)) >>> 0) / 4294967296;
}

// The Lumen Isles: a winding landmass with a harbour bay, sea all around.
export function isLand(x, z) {
  const coast = Math.sin(z * 0.00045) * 900 + Math.sin(z * 0.0016 + 1.7) * 320;
  return Math.abs(x - coast) < 1150 + Math.sin(z * 0.0009) * 260;
}

export function terrainHeight(x, z) {
  if (!isLand(x, z)) return 0;
  const ridge = Math.max(0, Math.sin(x * 0.0011 + z * 0.0006)) ** 2;
  return 8 + ridge * 46 + hash2(Math.floor(x / 240), Math.floor(z / 240)) * 10;
}
