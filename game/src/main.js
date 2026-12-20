// Aurora Courier — game state, flight model, ring/landing logic, input.
// Keyboard and mouse, three routes, deterministic ?seed= and ?shot= scenes.

import { COURSES, PLANE, SCORE } from './config.js';
import { buildCourse, terrainHeight } from './world.js';
import { drawWorld } from './render.js';
import { drawTitle, drawPaused, drawResults } from './screens.js';
import { SoundBank } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const shot = params.get('shot');
const sound = new SoundBank();

const state = {
  phase: 'title', courseIndex: 0, course: COURSES[0], world: null,
  x: 0, y: 150, z: 0, heading: 0, pitch: 0, roll: 0,
  speed: 44, throttle: 0.72, boost: false,
  hull: 100, fuel: 100, score: 0, timeLeft: 150,
  nextRing: 0, ringsDone: 0, centres: 0, starsGot: 0,
  message: '', messageT: 0, won: false, resultLine: '',
  best: [0, 0, 0], paused: false, hurtCooldown: 0, windPhase: 0,
};
try {
  const saved = JSON.parse(localStorage.getItem('aurora-courier-best') ?? '[]');
  if (Array.isArray(saved)) state.best = [saved[0] | 0, saved[1] | 0, saved[2] | 0];
} catch { /* private mode */ }

function reset(courseIndex) {
  state.courseIndex = courseIndex;
  state.course = COURSES[courseIndex];
  state.world = buildCourse(state.course, seed + courseIndex * 101);
  Object.assign(state, {
    x: 0, y: 150, z: -160, heading: 0, pitch: 0, roll: 0,
    speed: 46, throttle: 0.74, hull: 100, fuel: 100, score: 0,
    timeLeft: state.course.timeLimit, nextRing: 0, ringsDone: 0,
    centres: 0, starsGot: 0, message: '', messageT: 0,
    won: false, paused: false, hurtCooldown: 0,
  });
}

function startRoute(courseIndex) {
  reset(courseIndex);
  state.phase = 'fly';
  say(`${state.course.name} — follow the gold arrow!`);
  sound.ensure();
}

function say(text) { state.message = text; state.messageT = 2.6; }

const keys = new Set();
let mouseSteer = null;
addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  keys.add(e.code);
  sound.ensure();
  if (e.code === 'KeyM') { sound.muted = !sound.muted; say(sound.muted ? 'Sound off' : 'Sound on'); }
  if (state.phase === 'title') {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') selectCourse(state.courseIndex - 1);
    if (e.code === 'ArrowRight' || e.code === 'KeyD') selectCourse(state.courseIndex + 1);
    if (e.code === 'Enter' || e.code === 'Space') startRoute(state.courseIndex);
  } else if (state.phase === 'results') {
    if (e.code === 'Enter') {
      startRoute(state.won && state.courseIndex < COURSES.length - 1
        ? state.courseIndex + 1 : state.courseIndex);
    }
    if (e.code === 'KeyR') startRoute(state.courseIndex);
    if (e.code === 'Escape') toTitle();
  } else {
    if (e.code === 'KeyP') state.paused = !state.paused;
    if (e.code === 'KeyR') startRoute(state.courseIndex);
    if (e.code === 'Escape') toTitle();
  }
});
addEventListener('keyup', (e) => keys.delete(e.code));

function selectCourse(i) {
  const idx = Math.max(0, Math.min(COURSES.length - 1, i));
  reset(idx);
  state.phase = 'title';
}
function toTitle() { reset(state.courseIndex); state.phase = 'title'; state.paused = false; }

canvas.addEventListener('pointermove', (e) => {
  const r = canvas.getBoundingClientRect();
  mouseSteer = {
    x: ((e.clientX - r.left) / r.width - 0.5) * 2,
    y: ((e.clientY - r.top) / r.height - 0.5) * 2,
  };
});
canvas.addEventListener('pointerdown', (e) => {
  sound.ensure();
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width * 1280;
  const y = (e.clientY - r.top) / r.height * 720;
  if (state.phase === 'title') {
    for (let i = 0; i < COURSES.length; i++) {
      const cx = 640 - 470 + i * 325;
      if (x >= cx && x <= cx + 295 && y >= 238 && y <= 406) {
        if (state.courseIndex === i) startRoute(i); else selectCourse(i);
        return;
      }
    }
    if (y > 430 && y < 510) startRoute(state.courseIndex);
  } else if (state.phase === 'results') {
    startRoute(state.won && state.courseIndex < COURSES.length - 1
      ? state.courseIndex + 1 : state.courseIndex);
  }
});

function fitCanvas() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(720 * scale)}px`;
}
addEventListener('resize', fitCanvas);
fitCanvas();

function hurt(amount, why) {
  if (state.hurtCooldown > 0) return;
  state.hurtCooldown = 1.1;
  state.hull -= amount;
  say(why);
  sound.thud();
  if (state.hull <= 0) finish(false, 'The Puffin came down in the pines. The mail is damp but safe.');
}

function finish(won, line) {
  if (state.phase === 'results') return;
  state.won = won;
  state.resultLine = line;
  state.phase = 'results';
  if (won) {
    state.score += Math.floor(Math.max(0, state.timeLeft)) * SCORE.secondLeft;
    sound.fanfare();
  }
  if (state.score > state.best[state.courseIndex]) {
    state.best[state.courseIndex] = state.score;
    try { localStorage.setItem('aurora-courier-best', JSON.stringify(state.best)); } catch { /* ignore */ }
  }
  sound.setEngine(0, false);
}

function step(dt, t) {
  if (state.phase === 'title') {
    // Gentle autopilot drift behind the title so the scene lives.
    state.heading = Math.sin(t * 0.07) * 0.35;
    state.roll = Math.sin(t * 0.07 + 0.6) * 0.16;
    state.pitch = Math.sin(t * 0.11) * 0.05;
    state.z += 26 * dt;
    state.y = 150 + Math.sin(t * 0.16) * 16;
    return;
  }
  if (state.phase !== 'fly' && state.phase !== 'land') return;
  if (state.paused) return;

  // --- Controls: keys win, mouse steers when no bank/pitch key is held.
  let bankIn = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0)
    - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
  let pitchIn = (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0)
    - (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0);
  if (bankIn === 0 && mouseSteer) bankIn = Math.max(-1, Math.min(1, mouseSteer.x * 1.4));
  if (pitchIn === 0 && mouseSteer) pitchIn = Math.max(-1, Math.min(1, -mouseSteer.y * 1.2));
  if (keys.has('ShiftLeft') || keys.has('ShiftRight')) state.throttle = Math.min(1, state.throttle + dt * 0.55);
  if (keys.has('ControlLeft') || keys.has('ControlRight')) state.throttle = Math.max(0.12, state.throttle - dt * 0.55);
  state.boost = keys.has('Space') && state.fuel > 1;
  if (state.boost) state.fuel = Math.max(0, state.fuel - dt * 7);

  const targetRoll = bankIn * PLANE.maxRoll;
  const targetPitch = pitchIn * PLANE.maxPitch;
  state.roll += (targetRoll - state.roll) * Math.min(1, dt * 4.2);
  state.pitch += (targetPitch - state.pitch) * Math.min(1, dt * 3.4);

  const targetSpeed = 18 + state.throttle * (PLANE.cruiseSpeed - 18)
    + (state.boost ? 22 : 0) - state.pitch * 17;
  state.speed += (targetSpeed - state.speed) * Math.min(1, dt * 0.9);
  state.heading += Math.sin(state.roll) * PLANE.turnRate * dt
    * Math.min(1.25, state.speed / 46);

  // Wind gusts push the nose around on the harder routes.
  state.windPhase += dt;
  const gust = state.course.wind * Math.sin(state.windPhase * 0.9)
    * Math.sin(state.windPhase * 0.37 + 2);
  state.heading += gust * dt * 0.14;

  const lift = state.speed < PLANE.stallSpeed ? -16 : 0;
  state.y += (state.pitch * PLANE.climbRate + lift + gust * 3) * dt;
  state.y = Math.max(6, Math.min(PLANE.ceiling, state.y));
  state.x += Math.sin(state.heading) * state.speed * dt;
  state.z += Math.cos(state.heading) * state.speed * dt;
  state.fuel = Math.max(0, state.fuel - dt * (0.32 + state.throttle * 0.3));
  state.timeLeft -= dt;
  state.hurtCooldown = Math.max(0, state.hurtCooldown - dt);
  if (state.messageT > 0) state.messageT -= dt;
  sound.setEngine(state.throttle, true);
  if (state.speed < PLANE.stallSpeed && Math.floor(t * 2) !== Math.floor((t - dt) * 2)) sound.warning();

  if (state.timeLeft <= 0) {
    finish(false, 'Out of daylight — the harbour lamps win this round.');
    return;
  }
  if (state.fuel <= 0 && state.y <= terrainHeight(state.x, state.z) + 8) {
    finish(false, 'Dry tanks and a soft field landing. So close!');
    return;
  }

  // Terrain strike.
  const groundY = terrainHeight(state.x, state.z);
  if (state.phase === 'fly' && state.y < groundY + 7) {
    state.y = groundY + 12;
    state.pitch = Math.abs(state.pitch) * 0.5 + 0.18;
    hurt(22, 'Terrain! Climb, climb!');
  }

  // Balloons are soft but they still bend the airframe.
  for (const b of state.world.balloons) {
    const d = Math.hypot(b.x - state.x, b.y - state.y, b.z - state.z);
    if (d < 17) {
      hurt(14, 'Balloon strike! The passengers wave back.');
      state.heading += 0.35;
      b.x += 90;
    }
  }
  // Stars.
  for (const s of state.world.stars) {
    if (s.taken) continue;
    if (Math.hypot(s.x - state.x, s.y - state.y, s.z - state.z) < 20) {
      s.taken = true;
      state.starsGot++;
      state.score += SCORE.star;
      state.fuel = Math.min(100, state.fuel + 4);
      say(`★ +${SCORE.star}`);
      sound.star();
    }
  }

  if (state.phase === 'fly') {
    const ring = state.world.rings[state.nextRing];
    if (ring) {
      const d = Math.hypot(ring.x - state.x, ring.y - state.y, ring.z - state.z);
      if (d < ring.radius + 6) {
        const centre = d < ring.radius * 0.42;
        ring.passed = true;
        state.ringsDone++;
        state.nextRing++;
        state.score += SCORE.ring + (centre ? SCORE.centreBonus : 0);
        state.fuel = Math.min(100, state.fuel + 3);
        say(centre ? `CENTRE! +${SCORE.ring + SCORE.centreBonus}` : `Ring! +${SCORE.ring}`);
        sound.ring(centre);
        if (state.nextRing >= state.world.rings.length) {
          state.phase = 'land';
          say('All rings! Land on the lit strip ahead.');
        }
      }
    }
  } else if (state.phase === 'land') {
    const rw = state.world.runway;
    const dx = state.x - rw.x, dz = state.z - rw.z;
    const along = dx * Math.sin(rw.heading) + dz * Math.cos(rw.heading);
    const side = dx * Math.cos(rw.heading) - dz * Math.sin(rw.heading);
    if (Math.abs(along) < rw.length / 2 && Math.abs(side) < rw.width / 2 && state.y < 26) {
      const smooth = state.speed < 42 && Math.abs(state.roll) < 0.3 && state.pitch > -0.25;
      state.score += SCORE.landing + (smooth ? SCORE.smoothLanding : 0);
      finish(true, smooth
        ? 'A greaser of a landing — the postmaster applauds.'
        : 'Down in one piece, mail and all. A win is a win.');
    } else if (state.y < groundY + 7 && Math.abs(along) < rw.length && Math.abs(side) < rw.width * 2) {
      hurt(18, 'That was grass, not runway. Go around!');
      state.y = groundY + 30;
    }
  }
}

// --- Staged screenshot scenes (?shot=cover|title|aurora|runway).
function stageShot(name) {
  if (name === 'title') { reset(0); state.phase = 'title'; return; }
  if (name === 'aurora') {
    reset(2); state.phase = 'fly';
    const ring = state.world.rings[2];
    state.x = ring.x - Math.sin(ring.heading) * 225;
    state.z = ring.z - Math.cos(ring.heading) * 225;
    state.y = ring.y + 8; state.heading = ring.heading;
    state.roll = 0.34; state.nextRing = 2; state.score = 2450;
    state.ringsDone = 2; state.world.rings[0].passed = true;
    state.world.rings[1].passed = true;
    state.timeLeft = 132; say('CENTRE! +750');
    return;
  }
  if (name === 'runway') {
    reset(0); state.phase = 'land';
    const rw = state.world.runway;
    state.x = rw.x - Math.sin(rw.heading) * 520;
    state.z = rw.z - Math.cos(rw.heading) * 520;
    state.y = 74; state.heading = rw.heading; state.pitch = -0.1;
    state.speed = 38; state.throttle = 0.42; state.score = 8120;
    state.ringsDone = state.world.rings.length;
    state.world.rings.forEach((r) => { r.passed = true; });
    state.timeLeft = 64; say('All rings! Land on the lit strip ahead.');
    return;
  }
  // cover: banking toward the next gold ring over the harbour at dawn.
  reset(0); state.phase = 'fly';
  const ring = state.world.rings[1];
  state.x = ring.x - Math.sin(ring.heading) * 215;
  state.z = ring.z - Math.cos(ring.heading) * 215;
  state.y = ring.y + 14; state.heading = ring.heading - 0.06;
  state.roll = 0.42; state.pitch = 0.08; state.nextRing = 1;
  state.world.rings[0].passed = true; state.ringsDone = 1;
  state.score = 1250; state.timeLeft = 118; say('Ring! +500');
}
if (shot) stageShot(shot); else reset(0);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  if (!shot) step(dt, t);
  else if (state.messageT > 0) state.messageT = 2;
  drawWorld(ctx, state, shot ? 12.5 : t);
  if (state.phase === 'title') drawTitle(ctx, state, shot ? 12.5 : t);
  if (state.paused) drawPaused(ctx);
  if (state.phase === 'results') drawResults(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__aurora = { state, startRoute, reset };
