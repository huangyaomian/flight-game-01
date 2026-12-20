// Title, briefing, pause and results screens drawn over the live scene.

import { VIEW, COURSES } from './config.js';
import { roundRect } from './render.js';

const W = VIEW.width, H = VIEW.height;

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,20,36,.82)';
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(150,210,250,.55)'; ctx.lineWidth = 2; ctx.stroke();
}

export function drawTitle(ctx, state, t) {
  ctx.textAlign = 'center';
  ctx.font = '900 92px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(8,20,36,.5)';
  ctx.fillText('AURORA COURIER', W / 2 + 4, 154);
  const grad = ctx.createLinearGradient(0, 70, 0, 160);
  grad.addColorStop(0, '#fff7dd'); grad.addColorStop(1, '#ffb84d');
  ctx.fillStyle = grad;
  ctx.fillText('AURORA COURIER', W / 2, 150);
  ctx.font = '600 24px system-ui, sans-serif';
  ctx.fillStyle = '#eaf6ff';
  ctx.fillText('Fly the dawn mail over the Lumen Isles — thread every ring, then land.', W / 2, 196);
  // Route cards.
  COURSES.forEach((course, i) => {
    const x = W / 2 - 470 + i * 325, y = 238, w = 295, h = 168;
    const selected = state.courseIndex === i;
    ctx.fillStyle = selected ? 'rgba(24,58,92,.94)' : 'rgba(8,20,36,.78)';
    roundRect(ctx, x, y, w, h, 16); ctx.fill();
    ctx.strokeStyle = selected ? '#ffd24d' : 'rgba(150,210,250,.45)';
    ctx.lineWidth = selected ? 3.5 : 2; ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd24d'; ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.fillText(course.name, x + 22, y + 42);
    ctx.fillStyle = '#dcefff'; ctx.font = '500 16px system-ui, sans-serif';
    wrapText(ctx, course.blurb, x + 22, y + 74, w - 44, 22);
    ctx.fillStyle = '#9fd0ee'; ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText(`${course.rings} rings · ${course.timeLimit}s${course.wind ? ' · gusts' : ''}`, x + 22, y + h - 22);
    if (state.best[i]) {
      ctx.fillStyle = '#57d9a3';
      ctx.fillText(`best ${state.best[i].toLocaleString()}`, x + 150, y + h - 22);
    }
  });
  ctx.textAlign = 'center';
  const pulse = 0.75 + Math.sin(t * 3.2) * 0.25;
  ctx.fillStyle = `rgba(255,210,77,${pulse})`;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click TAKE OFF', W / 2, 478);
  panel(ctx, W / 2 - 470, 512, 940, 128);
  ctx.fillStyle = '#dcefff'; ctx.font = '500 18px system-ui, sans-serif';
  ctx.fillText('← → or A / D bank and turn      ↑ ↓ or W / S climb and dive      mouse steers too', W / 2, 552);
  ctx.fillText('SHIFT / CTRL throttle      SPACE boost      P pause      M mute      R restart', W / 2, 586);
  ctx.fillStyle = '#9fd0ee'; ctx.font = '500 16px system-ui, sans-serif';
  ctx.fillText('Centre a ring for a bonus · grab stars · balloons and terrain hurt · land slow and level', W / 2, 618);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy); line = word; yy += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(6,14,26,.55)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 240, 250, 480, 190);
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff3c4';
  ctx.font = '900 52px system-ui, sans-serif';
  ctx.fillText('PAUSED', W / 2, 330);
  ctx.fillStyle = '#dcefff'; ctx.font = '500 19px system-ui, sans-serif';
  ctx.fillText('P resume · R restart route · Esc title', W / 2, 382);
}

export function drawResults(ctx, state) {
  ctx.fillStyle = 'rgba(6,14,26,.45)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 330, 128, 660, 470);
  ctx.textAlign = 'center';
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.fillStyle = state.won ? '#ffd24d' : '#ff8a75';
  ctx.fillText(state.won ? 'MAIL DELIVERED!' : 'ROUTE FAILED', W / 2, 204);
  ctx.font = '600 21px system-ui, sans-serif'; ctx.fillStyle = '#dcefff';
  ctx.fillText(state.resultLine, W / 2, 244);
  const rows = [
    ['Rings threaded', `${state.ringsDone} / ${state.world.rings.length}`],
    ['Centre bonuses', String(state.centres)],
    ['Stars collected', String(state.starsGot)],
    ['Hull remaining', `${Math.max(0, Math.round(state.hull))}%`],
    ['Time left', `${Math.max(0, Math.floor(state.timeLeft))}s`],
    ['TOTAL SCORE', state.score.toLocaleString()],
  ];
  ctx.font = '500 21px system-ui, sans-serif';
  rows.forEach(([label, value], i) => {
    const y = 300 + i * 42;
    ctx.textAlign = 'left'; ctx.fillStyle = i === rows.length - 1 ? '#ffd24d' : '#bfe2f5';
    ctx.fillText(label, W / 2 - 240, y);
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffffff';
    ctx.font = i === rows.length - 1 ? 'bold 27px system-ui, sans-serif' : '600 21px system-ui, sans-serif';
    ctx.fillText(value, W / 2 + 240, y);
    ctx.font = '500 21px system-ui, sans-serif';
  });
  ctx.textAlign = 'center'; ctx.fillStyle = '#9fd0ee';
  ctx.font = '600 19px system-ui, sans-serif';
  const next = state.won && state.courseIndex < COURSES.length - 1
    ? 'ENTER next route · R fly again · Esc title'
    : 'ENTER / R fly again · Esc title';
  ctx.fillText(next, W / 2, 568);
}
