// Chase-view renderer: gradient sky, parallax ridges, a perspective sea
// and island ground plane, projected rings / balloons / pines, the Puffin
// mail plane in frame, and a lit instrument HUD (altitude, speed, heading).

import { VIEW, PALETTES } from './config.js';
import { groundFeatures, isLand, hash2 } from './world.js';

const W = VIEW.width, H = VIEW.height;

export function project(state, x, y, z) {
  // World -> camera space: forward is +z rotated by heading.
  const dx = x - state.x, dz = z - state.z;
  const sin = Math.sin(-state.heading), cos = Math.cos(-state.heading);
  const rx = dx * cos - dz * sin;
  const rz = dx * sin + dz * cos;
  if (rz < 6) return null;
  const f = 620;
  const horizon = VIEW.horizon + state.pitch * 300;
  return {
    x: W / 2 + (rx / rz) * f - state.roll * 60,
    y: horizon - ((y - state.y) / rz) * f,
    scale: f / rz, depth: rz,
  };
}

function sky(ctx, state, pal, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.horizon + 90);
  g.addColorStop(0, pal.skyTop); g.addColorStop(0.62, pal.skyMid);
  g.addColorStop(1, pal.skyLow);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (state.course.palette === 'aurora') drawAurora(ctx, t);
  // Sun (or moon) with glow, drifting slowly against heading.
  const sx = W * 0.76 - Math.sin(state.heading) * 260;
  const sy = 118 + state.pitch * 160;
  const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 190);
  glow.addColorStop(0, pal.sunGlow); glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow; ctx.fillRect(sx - 200, sy - 200, 400, 400);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sx, sy, 34, 0, 6.29); ctx.fill();
  // Clouds: soft clustered ellipses on a slow parallax layer.
  ctx.fillStyle = pal.cloud;
  for (let i = 0; i < 14; i++) {
    const seed = hash2(i, 77);
    const cx = ((seed * 2600 - state.heading * 420 - t * 4) % 1600 + 1600) % 1600 - 160;
    const cy = 52 + hash2(i, 78) * 190 + state.pitch * 120;
    const s = 0.6 + hash2(i, 79) * 1.1;
    cloud(ctx, cx, cy, s);
  }
}

function cloud(ctx, x, y, s) {
  ctx.beginPath();
  ctx.ellipse(x, y, 74 * s, 20 * s, 0, 0, 6.29);
  ctx.ellipse(x - 44 * s, y + 7 * s, 46 * s, 15 * s, 0, 0, 6.29);
  ctx.ellipse(x + 48 * s, y + 6 * s, 52 * s, 16 * s, 0, 0, 6.29);
  ctx.ellipse(x + 4 * s, y - 14 * s, 44 * s, 17 * s, 0, 0, 6.29);
  ctx.fill();
}

function drawAurora(ctx, t) {
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 32) {
      const y = 66 + band * 34 + Math.sin(x * 0.004 + t * 0.35 + band * 1.6) * 26;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.strokeStyle = ['rgba(90,255,190,.34)', 'rgba(120,200,255,.26)', 'rgba(200,140,255,.2)'][band];
    ctx.lineWidth = 26 - band * 6; ctx.lineCap = 'round'; ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i < 90; i++) {
    const x = hash2(i, 31) * W, y = hash2(i, 32) * 250;
    ctx.fillRect(x, y, hash2(i, 33) > 0.8 ? 2.4 : 1.4, 1.4);
  }
}

function ridges(ctx, state, pal) {
  const horizon = VIEW.horizon + state.pitch * 300;
  const layers = [
    { col: pal.far, amp: 92, par: 150, base: 6 },
    { col: pal.mid, amp: 64, par: 300, base: 22 },
    { col: pal.near, amp: 40, par: 520, base: 40 },
  ];
  for (const L of layers) {
    ctx.fillStyle = L.col;
    ctx.beginPath(); ctx.moveTo(0, horizon + L.base);
    for (let x = 0; x <= W; x += 16) {
      const u = (x + state.heading * L.par) * 0.004;
      const y = horizon + L.base - Math.abs(Math.sin(u) * 0.7 + Math.sin(u * 2.7 + 1.3) * 0.3) * L.amp;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, horizon + L.base + 4); ctx.lineTo(0, horizon + L.base + 4);
    ctx.closePath(); ctx.fill();
    // Snow / light caps on the far ridge.
    if (L.amp > 80) {
      ctx.fillStyle = 'rgba(255,255,255,.5)';
      for (let x = 30; x < W; x += 148) {
        const u = (x + state.heading * L.par) * 0.004;
        const y = horizon + L.base - Math.abs(Math.sin(u) * 0.7 + Math.sin(u * 2.7 + 1.3) * 0.3) * L.amp;
        ctx.beginPath();
        ctx.moveTo(x - 16, y + 15); ctx.lineTo(x, y - 2); ctx.lineTo(x + 16, y + 15);
        ctx.lineTo(x + 5, y + 9); ctx.lineTo(x, y + 14); ctx.lineTo(x - 6, y + 9);
        ctx.closePath(); ctx.fill();
      }
    }
  }
}

function ground(ctx, state, pal) {
  const horizon = VIEW.horizon + state.pitch * 300;
  const sea = ctx.createLinearGradient(0, horizon, 0, H);
  sea.addColorStop(0, pal.seaLight); sea.addColorStop(0.25, pal.sea);
  sea.addColorStop(1, pal.sea);
  ctx.fillStyle = sea; ctx.fillRect(0, horizon, W, H - horizon);
  // Perspective ground strips sampled from the island shape.
  const rows = 26;
  for (let i = rows - 1; i >= 0; i--) {
    const d0 = 30 * Math.pow(1.24, i), d1 = 30 * Math.pow(1.24, i + 1);
    const y0 = horizon + (state.y / d0) * 620 * 0.62;
    const y1 = horizon + (state.y / d1) * 620 * 0.62;
    if (y0 > H + 60) continue;
    const segs = 22;
    for (let sIdx = 0; sIdx < segs; sIdx++) {
      const off = (sIdx / segs - 0.5) * 2.6;
      const wx = state.x + Math.sin(state.heading) * d0 + Math.cos(state.heading) * off * d0;
      const wz = state.z + Math.cos(state.heading) * d0 - Math.sin(state.heading) * off * d0;
      const x0 = W / 2 + off * 620 - state.roll * 60;
      const x1 = W / 2 + ((sIdx + 1) / segs - 0.5) * 2.6 * 620 - state.roll * 60;
      if (isLand(wx, wz)) {
        const checker = (Math.floor(wx / 190) + Math.floor(wz / 190)) % 2 === 0;
        ctx.fillStyle = checker ? pal.land : pal.landDark;
        ctx.beginPath();
        ctx.moveTo(x0, y0); ctx.lineTo(x1, y0);
        ctx.lineTo(W / 2 + (x1 - W / 2) * (d0 / d1), y1);
        ctx.lineTo(W / 2 + (x0 - W / 2) * (d0 / d1), y1);
        ctx.closePath(); ctx.fill();
      }
    }
  }
  // Sun glitter on the water.
  ctx.fillStyle = 'rgba(255,240,200,.35)';
  for (let i = 0; i < 42; i++) {
    const gx = W * 0.76 + (hash2(i, Math.floor(state.z / 90)) - 0.5) * 300;
    const gy = horizon + 14 + hash2(i, 55) * (H - horizon - 30);
    ctx.fillRect(gx, gy, 14 + hash2(i, 56) * 30, 2.2);
  }
}

function drawPine(ctx, p, s) {
  const h = 34 * s;
  ctx.fillStyle = '#5a3d26';
  ctx.fillRect(p.x - 2 * s, p.y - h * 0.22, 4 * s, h * 0.22);
  ctx.fillStyle = '#1e5c3d';
  for (let i = 0; i < 3; i++) {
    const wdt = (26 - i * 6) * s, top = p.y - h * (0.32 + i * 0.26);
    ctx.beginPath();
    ctx.moveTo(p.x - wdt / 2, top + h * 0.3);
    ctx.lineTo(p.x, top - h * 0.12);
    ctx.lineTo(p.x + wdt / 2, top + h * 0.3);
    ctx.closePath(); ctx.fill();
  }
}

function drawHouse(ctx, p, s) {
  ctx.fillStyle = '#f3e6cf';
  ctx.fillRect(p.x - 16 * s, p.y - 20 * s, 32 * s, 20 * s);
  ctx.fillStyle = '#b0483a';
  ctx.beginPath();
  ctx.moveTo(p.x - 20 * s, p.y - 20 * s); ctx.lineTo(p.x, p.y - 36 * s);
  ctx.lineTo(p.x + 20 * s, p.y - 20 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd977';
  ctx.fillRect(p.x - 10 * s, p.y - 14 * s, 6 * s, 7 * s);
  ctx.fillRect(p.x + 5 * s, p.y - 14 * s, 6 * s, 7 * s);
}

function drawLighthouse(ctx, p, s, t) {
  const h = 74 * s;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? '#e8e2d4' : '#c8433c';
    const w0 = (15 - i * 1.6) * s;
    ctx.fillRect(p.x - w0 / 2, p.y - h * (i + 1) / 4, w0, h / 4);
  }
  ctx.fillStyle = '#2c3542';
  ctx.fillRect(p.x - 8 * s, p.y - h - 9 * s, 16 * s, 9 * s);
  const beam = 0.35 + 0.3 * Math.sin(t * 1.4);
  ctx.fillStyle = `rgba(255,240,170,${beam})`;
  ctx.beginPath(); ctx.arc(p.x, p.y - h - 5 * s, 7 * s, 0, 6.29); ctx.fill();
}

function drawRing(ctx, p, ring, active, t) {
  const r = ring.radius * p.scale;
  if (r < 3) return;
  const pulse = active ? 1 + Math.sin(t * 4) * 0.03 : 1;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (active) {
    const glow = ctx.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 1.5);
    glow.addColorStop(0, 'rgba(255,210,90,0)');
    glow.addColorStop(0.75, 'rgba(255,210,90,.34)');
    glow.addColorStop(1, 'rgba(255,210,90,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, r * 1.5, 0, 6.29); ctx.fill();
  }
  ctx.lineWidth = Math.max(2, r * 0.1);
  ctx.strokeStyle = ring.passed ? 'rgba(140,230,170,.55)'
    : active ? '#ffd24d' : 'rgba(160,220,255,.75)';
  ctx.beginPath(); ctx.arc(0, 0, r * pulse, 0, 6.29); ctx.stroke();
  ctx.lineWidth = Math.max(1, r * 0.035);
  ctx.strokeStyle = 'rgba(255,255,255,.9)';
  ctx.beginPath(); ctx.arc(0, 0, r * pulse, -2.4, -0.7); ctx.stroke();
  // Courier chevrons pointing through the hoop.
  ctx.fillStyle = active ? '#fff0b0' : 'rgba(220,245,255,.85)';
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + t * (active ? 0.7 : 0.15);
    const cx = Math.cos(a) * r, cy = Math.sin(a) * r;
    ctx.beginPath(); ctx.arc(cx, cy, Math.max(2, r * 0.07), 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

function drawBalloon(ctx, p, b, t) {
  const s = p.scale * 13;
  if (s < 2) return;
  const bobY = Math.sin(t * 0.8 + b.bob) * 4 * p.scale;
  const hues = ['#e4572e', '#2e9be4', '#7ac74f', '#e4b62e', '#b45fe4'];
  ctx.save(); ctx.translate(p.x, p.y + bobY);
  for (let i = -2; i <= 2; i++) {
    ctx.fillStyle = i % 2 ? '#f7f0dd' : hues[b.hue];
    ctx.beginPath();
    ctx.ellipse(i * s * 0.34, 0, s * 0.36, s * 1.05, 0, 0, 6.29); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(60,40,20,.7)'; ctx.lineWidth = Math.max(1, s * 0.05);
  ctx.beginPath();
  ctx.moveTo(-s * 0.5, s * 0.85); ctx.lineTo(-s * 0.28, s * 1.5);
  ctx.moveTo(s * 0.5, s * 0.85); ctx.lineTo(s * 0.28, s * 1.5); ctx.stroke();
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(-s * 0.34, s * 1.5, s * 0.68, s * 0.5);
  ctx.restore();
}

function drawStar(ctx, p, star, t) {
  const r = Math.min(26, Math.max(2, p.scale * 7)) * (1 + Math.sin(t * 5 + star.spin) * 0.15);
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(t * 1.6 + star.spin);
  ctx.fillStyle = '#ffe066';
  ctx.strokeStyle = '#e8a33d'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.45 : r;
    const a = i * Math.PI / 5 - Math.PI / 2;
    i === 0 ? ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad)
            : ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawRunway(ctx, state) {
  const rw = state.world.runway;
  const corners = [];
  for (const [along, side] of [[-0.5, -0.5], [-0.5, 0.5], [0.5, 0.5], [0.5, -0.5]]) {
    const x = rw.x + Math.sin(rw.heading) * along * rw.length
      + Math.cos(rw.heading) * side * rw.width;
    const z = rw.z + Math.cos(rw.heading) * along * rw.length
      - Math.sin(rw.heading) * side * rw.width;
    corners.push(project(state, x, 2, z));
  }
  if (corners.some((c) => !c)) return;
  ctx.fillStyle = '#39424e';
  ctx.beginPath();
  corners.forEach((c, i) => i === 0 ? ctx.moveTo(c.x, c.y) : ctx.lineTo(c.x, c.y));
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#f5f2e8'; ctx.lineWidth = 3; ctx.stroke();
  // Centreline dashes + threshold stripes.
  ctx.strokeStyle = '#ffd24d'; ctx.lineWidth = 3; ctx.setLineDash([16, 14]);
  ctx.beginPath();
  const a = project(state, rw.x - Math.sin(rw.heading) * rw.length / 2, 2,
    rw.z - Math.cos(rw.heading) * rw.length / 2);
  const b = project(state, rw.x + Math.sin(rw.heading) * rw.length / 2, 2,
    rw.z + Math.cos(rw.heading) * rw.length / 2);
  if (a && b) { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  ctx.setLineDash([]);
  // Edge lights.
  for (let i = 0; i <= 8; i++) {
    for (const side of [-0.55, 0.55]) {
      const along = (i / 8 - 0.5) * rw.length;
      const p = project(state,
        rw.x + Math.sin(rw.heading) * along + Math.cos(rw.heading) * side * rw.width, 3,
        rw.z + Math.cos(rw.heading) * along - Math.sin(rw.heading) * side * rw.width);
      if (!p) continue;
      ctx.fillStyle = '#ffe9a0';
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.6, p.scale * 1.6), 0, 6.29); ctx.fill();
    }
  }
}

export function drawPlane(ctx, state, t) {
  const cx = W / 2, cy = 512 + Math.sin(t * 2.1) * 4 - state.pitch * 46;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.roll * 0.82);
  const bank = Math.sin(state.roll);
  // Tail fin + tailplane.
  ctx.fillStyle = '#c8433c';
  ctx.beginPath();
  ctx.moveTo(-6, 34); ctx.lineTo(0, -6); ctx.lineTo(10, 34); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e4572e';
  ctx.beginPath();
  ctx.moveTo(-64, 46); ctx.lineTo(64, 46); ctx.lineTo(52, 60); ctx.lineTo(-52, 60);
  ctx.closePath(); ctx.fill();
  // Main wings with dihedral that follows the bank.
  for (const dir of [-1, 1]) {
    const grad = ctx.createLinearGradient(0, 0, dir * 210, 0);
    grad.addColorStop(0, '#f2f5f7'); grad.addColorStop(1, '#c9d6de');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(dir * 18, 8);
    ctx.lineTo(dir * 216, 26 + bank * dir * -14);
    ctx.lineTo(dir * 224, 44 + bank * dir * -14);
    ctx.lineTo(dir * 26, 40);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e4572e';
    ctx.fillRect(dir > 0 ? 196 : -224, 24 + bank * dir * -14, 28, 19);
    // Navigation lights: red left, green right, blinking strobe.
    ctx.fillStyle = dir < 0 ? '#ff4444' : '#33e07a';
    ctx.beginPath();
    ctx.arc(dir * 222, 36 + bank * dir * -14, 5, 0, 6.29); ctx.fill();
    if (Math.sin(t * 6) > 0.86) {
      ctx.fillStyle = 'rgba(255,255,255,.95)';
      ctx.beginPath(); ctx.arc(dir * 222, 36 + bank * dir * -14, 9, 0, 6.29); ctx.fill();
    }
  }
  // Fuselage, seen from behind-above.
  const body = ctx.createLinearGradient(-34, 0, 34, 0);
  body.addColorStop(0, '#b9c9d4'); body.addColorStop(0.5, '#ffffff');
  body.addColorStop(1, '#a9bcc9');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(0, 16, 35, 62, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#e4572e';
  ctx.beginPath(); ctx.ellipse(0, 52, 30, 16, 0, 0, 6.29); ctx.fill();
  // Canopy glass with a sky reflection.
  const glass = ctx.createLinearGradient(0, -44, 0, 6);
  glass.addColorStop(0, '#bfe8ff'); glass.addColorStop(1, '#2e6b8f');
  ctx.fillStyle = glass;
  ctx.beginPath(); ctx.ellipse(0, -18, 21, 30, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  ctx.beginPath(); ctx.ellipse(-7, -30, 6, 13, -0.4, 0, 6.29); ctx.fill();
  // Mail sacks strapped behind the canopy.
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath(); ctx.ellipse(-16, 30, 13, 10, 0.3, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(16, 30, 13, 10, -0.3, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#f7f0dd';
  ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('MAIL', 0, 34);
  // Propeller blur disc at the nose.
  ctx.fillStyle = 'rgba(40,50,60,.16)';
  ctx.beginPath(); ctx.ellipse(0, -52, 58, 9, 0, 0, 6.29); ctx.fill();
  ctx.restore();
  // Contrails from the wingtips when pulling hard.
  if (Math.abs(state.roll) > 0.45 || state.boost) {
    ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * 218, cy + 40);
      ctx.quadraticCurveTo(cx + dir * 250, cy + 96, cx + dir * 205, cy + 168);
      ctx.stroke();
    }
  }
}

function gauge(ctx, x, y, r, label, value, frac, colour) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(10,24,40,.78)';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(170,220,255,.65)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = colour; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, 0, r - 7, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * frac)); ctx.stroke();
  ctx.fillStyle = '#eaf6ff'; ctx.textAlign = 'center';
  ctx.font = `bold ${Math.round(r * 0.44)}px system-ui, sans-serif`;
  ctx.fillText(value, 0, 4);
  ctx.font = `600 ${Math.round(r * 0.24)}px system-ui, sans-serif`;
  ctx.fillStyle = '#9fd0ee'; ctx.fillText(label, 0, r * 0.52);
  ctx.restore();
}

function compass(ctx, state) {
  const x = W / 2 - 190, y = 18, w = 380, h = 34;
  ctx.fillStyle = 'rgba(10,24,40,.72)';
  roundRect(ctx, x, y, w, h, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(170,220,255,.5)'; ctx.stroke();
  const deg = ((state.heading * 180 / Math.PI) % 360 + 360) % 360;
  ctx.textAlign = 'center'; ctx.font = 'bold 15px system-ui, sans-serif';
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  for (let d = -60; d <= 60; d += 15) {
    const headingDeg = Math.round(deg / 15) * 15 + d;
    const px = W / 2 + (headingDeg - deg) * 3.1;
    if (px < x + 14 || px > x + w - 14) continue;
    const norm = ((headingDeg % 360) + 360) % 360;
    ctx.fillStyle = names[norm] ? '#ffd24d' : '#bfe2f5';
    ctx.fillText(names[norm] ?? String(Math.floor(norm / 10)), px, y + 22);
  }
  ctx.fillStyle = '#ff6b57';
  ctx.beginPath();
  ctx.moveTo(W / 2 - 7, y + h + 1); ctx.lineTo(W / 2 + 7, y + h + 1);
  ctx.lineTo(W / 2, y + h + 11); ctx.closePath(); ctx.fill();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function hud(ctx, state) {
  compass(ctx, state);
  const knots = Math.round(state.speed * 1.94);
  const feet = Math.round(state.y * 3.28);
  gauge(ctx, 84, 612, 58, 'KNOTS', String(knots), Math.min(1, knots / 160), '#57d9a3');
  gauge(ctx, W - 84, 612, 58, 'ALT FT', String(feet), Math.min(1, feet / 1400), '#57b6e0');
  // Artificial horizon.
  ctx.save(); ctx.translate(W / 2, 636);
  ctx.beginPath(); ctx.arc(0, 0, 46, 0, 6.29); ctx.clip();
  ctx.rotate(-state.roll);
  ctx.fillStyle = '#3d8bc2'; ctx.fillRect(-60, -60 + state.pitch * 60, 120, 60);
  ctx.fillStyle = '#8a5a33'; ctx.fillRect(-60, state.pitch * 60, 120, 60);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-60, state.pitch * 60); ctx.lineTo(60, state.pitch * 60); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(170,220,255,.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(W / 2, 636, 46, 0, 6.29); ctx.stroke();
  ctx.strokeStyle = '#ffd24d'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 26, 636); ctx.lineTo(W / 2 - 8, 636);
  ctx.moveTo(W / 2 + 8, 636); ctx.lineTo(W / 2 + 26, 636); ctx.stroke();
  // Top-left flight card.
  ctx.fillStyle = 'rgba(10,24,40,.72)';
  roundRect(ctx, 18, 18, 252, 104, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(170,220,255,.45)'; ctx.stroke();
  ctx.textAlign = 'left'; ctx.fillStyle = '#eaf6ff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(state.course.name, 34, 46);
  ctx.font = '600 15px system-ui, sans-serif'; ctx.fillStyle = '#bfe2f5';
  const ringText = state.phase === 'land'
    ? 'LAND NOW →'
    : `RING ${Math.min(state.nextRing + 1, state.world.rings.length)} / ${state.world.rings.length}`;
  ctx.fillText(ringText, 34, 72);
  ctx.fillText(`SCORE ${state.score.toLocaleString()}`, 34, 96);
  // Hull + fuel bars.
  bar(ctx, 150, 60, 104, state.hull / 100, '#57d9a3', 'HULL');
  bar(ctx, 150, 84, 104, state.fuel / 100, '#ffd24d', 'FUEL');
  // Timer, top right.
  const left = Math.max(0, state.timeLeft);
  ctx.fillStyle = left < 20 ? 'rgba(120,26,20,.85)' : 'rgba(10,24,40,.72)';
  roundRect(ctx, W - 196, 18, 178, 62, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(170,220,255,.45)'; ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#eaf6ff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`, W - 107, 60);
  ctx.font = '600 12px system-ui, sans-serif'; ctx.fillStyle = '#9fd0ee';
  ctx.fillText('TIME LEFT', W - 107, 76);
  // Next-ring guide arrow + distance.
  const target = state.phase === 'land' ? state.world.runway
    : state.world.rings[state.nextRing];
  if (target) {
    const dx = target.x - state.x, dz = target.z - state.z;
    const dist = Math.round(Math.hypot(dx, dz));
    const bearing = Math.atan2(dx, dz) - state.heading;
    ctx.save(); ctx.translate(W / 2, 128); ctx.rotate(bearing);
    ctx.fillStyle = '#ffd24d';
    ctx.beginPath();
    ctx.moveTo(0, -20); ctx.lineTo(11, 8); ctx.lineTo(0, 2); ctx.lineTo(-11, 8);
    ctx.closePath(); ctx.fill(); ctx.restore();
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(`${dist} m`, W / 2, 168);
  }
  // Centre message + stall warning.
  if (state.message && state.messageT > 0) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(10,24,40,.45)';
    ctx.fillText(state.message, W / 2 + 2, 224);
    ctx.fillStyle = '#fff3c4';
    ctx.fillText(state.message, W / 2, 222);
  }
  if (state.speed < 27 && state.phase === 'fly') {
    ctx.textAlign = 'center'; ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = '#ff6b57';
    ctx.fillText('⚠ STALL — nose down, add throttle', W / 2, 268);
  }
}

function bar(ctx, x, y, w, frac, colour, label) {
  ctx.fillStyle = 'rgba(255,255,255,.18)';
  roundRect(ctx, x, y, w, 10, 5); ctx.fill();
  ctx.fillStyle = frac < 0.25 ? '#ff6b57' : colour;
  if (frac > 0.02) { roundRect(ctx, x, y, w * Math.max(0.04, frac), 10, 5); ctx.fill(); }
  ctx.fillStyle = '#9fd0ee'; ctx.font = '600 10px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.fillText(label, x, y - 3);
}

export function drawWorld(ctx, state, t) {
  const pal = PALETTES[state.course.palette];
  sky(ctx, state, pal, t);
  ridges(ctx, state, pal);
  ground(ctx, state, pal);
  // Project everything, draw far-to-near.
  const items = [];
  for (const f of groundFeatures(state.x, state.z, 1500)) {
    const p = project(state, f.x, 0, f.z);
    if (p && p.depth < 1500) items.push({ p, kind: f.kind, s: f.s });
  }
  state.world.rings.forEach((ring, i) => {
    const p = project(state, ring.x, ring.y, ring.z);
    if (p) items.push({ p, kind: 'ring', ring, active: i === state.nextRing });
  });
  for (const s of state.world.stars) {
    if (s.taken) continue;
    const p = project(state, s.x, s.y, s.z);
    if (p) items.push({ p, kind: 'star', star: s });
  }
  for (const b of state.world.balloons) {
    const p = project(state, b.x, b.y, b.z);
    if (p) items.push({ p, kind: 'balloon', balloon: b });
  }
  items.sort((a, b) => b.p.depth - a.p.depth);
  drawRunway(ctx, state);
  for (const it of items) {
    const s = it.p.scale;
    if (it.kind === 'pine') drawPine(ctx, it.p, s * 1.5 * it.s);
    else if (it.kind === 'house') drawHouse(ctx, it.p, s * 1.5 * it.s);
    else if (it.kind === 'lighthouse') drawLighthouse(ctx, it.p, s * 1.5 * it.s, t);
    else if (it.kind === 'ring') drawRing(ctx, it.p, it.ring, it.active, t);
    else if (it.kind === 'star') drawStar(ctx, it.p, it.star, t);
    else if (it.kind === 'balloon') drawBalloon(ctx, it.p, it.balloon, t);
  }
  drawPlane(ctx, state, t);
  if (state.phase === 'fly' || state.phase === 'land') hud(ctx, state);
  // Vignette.
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(4,12,24,.34)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}
