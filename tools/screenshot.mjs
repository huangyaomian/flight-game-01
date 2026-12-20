// Screenshot and smoke-test tool for Aurora Courier.
// Drives headless Chrome over the CDP pipe, serves game/ from disk via the
// Fetch domain, captures the ?shot= scenes from shots.json at 1280x720 and,
// with --smoke, starts a route with real keyboard input while watching for
// console errors. No dependencies beyond Node and a Chrome binary.

import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const gameRoot = join(root, 'game');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

const sandboxWrapper = '/opt/hatch/bin/hatch-chromium-sandbox';
const chromeCommand = process.env.CHROME
  ?? (existsSync(sandboxWrapper) ? sandboxWrapper : 'google-chrome');
const chrome = spawn(chromeCommand, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  '--remote-debugging-pipe', '--window-size=1280,720', 'about:blank',
], { stdio: ['ignore', 'pipe', 'pipe', 'pipe', 'pipe'] });
chrome.stderr.on('data', () => {});

const cdpWrite = chrome.stdio[3];
const cdpRead = chrome.stdio[4];
let buffer = '', nextId = 1, sessionId = null;
const pending = new Map();
const consoleErrors = [];

function cdp(method, params = {}) {
  const id = nextId++;
  return new Promise((done, fail) => {
    pending.set(id, { done, fail });
    cdpWrite.write(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }) + '\0');
  });
}

function serveFromDisk(params) {
  const url = new URL(params.request.url);
  let pathname = decodeURIComponent(url.pathname);
  if (pathname.endsWith('/')) pathname += 'index.html';
  const file = resolve(join(gameRoot, normalize(pathname)));
  if (file !== gameRoot && !file.startsWith(gameRoot + sep)) {
    cdp('Fetch.fulfillRequest', { requestId: params.requestId, responseCode: 403, body: '' });
    return;
  }
  try {
    const body = readFileSync(file);
    cdp('Fetch.fulfillRequest', {
      requestId: params.requestId, responseCode: 200,
      responseHeaders: [{ name: 'Content-Type', value: MIME[extname(file)] ?? 'application/octet-stream' }],
      body: body.toString('base64'),
    });
  } catch {
    cdp('Fetch.fulfillRequest', { requestId: params.requestId, responseCode: 404, body: '' });
  }
}

cdpRead.on('data', (chunk) => {
  buffer += chunk;
  let index;
  while ((index = buffer.indexOf('\0')) >= 0) {
    const raw = buffer.slice(0, index);
    buffer = buffer.slice(index + 1);
    if (!raw) continue;
    const message = JSON.parse(raw);
    if (message.id && pending.has(message.id)) {
      const { done, fail } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) fail(new Error(JSON.stringify(message.error)));
      else done(message.result);
    } else if (message.method === 'Fetch.requestPaused') {
      serveFromDisk(message.params);
    } else if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
      consoleErrors.push(message.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
    } else if (message.method === 'Runtime.exceptionThrown') {
      consoleErrors.push(message.params.exceptionDetails?.exception?.description ?? 'exception');
    }
  }
});

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

async function evaluate(expression) {
  const result = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? 'evaluate failed');
  return result.result.value;
}

async function navigate(query) {
  await cdp('Page.navigate', { url: `http://aurora.local/${query}` });
  for (let attempt = 0; attempt < 60; attempt++) {
    await sleep(250);
    try {
      if (await evaluate('Boolean(window.__aurora && window.__aurora.state)')) {
        await sleep(400);
        return;
      }
    } catch { /* context replaced during navigation */ }
  }
  throw new Error(`game did not boot for ${query}`);
}

async function key(code, keyName) {
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', code, key: keyName });
  await sleep(120);
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', code, key: keyName });
}

try {
  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
  sessionId = (await cdp('Target.attachToTarget', { targetId, flatten: true })).sessionId;
  await cdp('Page.enable');
  await cdp('Runtime.enable');
  await cdp('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
  await cdp('Emulation.setDeviceMetricsOverride', {
    width: 1280, height: 720, deviceScaleFactor: 1, mobile: false,
  });

  const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
  mkdirSync(join(root, 'screenshots'), { recursive: true });
  for (const shot of shots) {
    await navigate(shot.query);
    let quality = 88, data;
    do {
      ({ data } = await cdp('Page.captureScreenshot', { format: 'jpeg', quality }));
      quality -= 12;
    } while (Buffer.from(data, 'base64').length > 250 * 1024 && quality > 30);
    const bytes = Buffer.from(data, 'base64');
    writeFileSync(join(root, 'screenshots', shot.name), bytes);
    console.log(`captured screenshots/${shot.name} (${bytes.length} bytes)`);
  }

  if (process.argv.includes('--smoke')) {
    await navigate('?seed=7');
    let phase = await evaluate('window.__aurora.state.phase');
    if (phase !== 'title') throw new Error(`expected title, got ${phase}`);
    await key('Enter', 'Enter');
    await sleep(600);
    phase = await evaluate('window.__aurora.state.phase');
    if (phase !== 'fly') throw new Error(`expected fly after Enter, got ${phase}`);
    const before = await evaluate('window.__aurora.state.z');
    await cdp('Input.dispatchKeyEvent', { type: 'keyDown', code: 'ArrowRight', key: 'ArrowRight' });
    await sleep(900);
    await cdp('Input.dispatchKeyEvent', { type: 'keyUp', code: 'ArrowRight', key: 'ArrowRight' });
    await cdp('Input.dispatchKeyEvent', { type: 'keyDown', code: 'ArrowUp', key: 'ArrowUp' });
    await sleep(700);
    await cdp('Input.dispatchKeyEvent', { type: 'keyUp', code: 'ArrowUp', key: 'ArrowUp' });
    const after = await evaluate(`(() => {
      const s = window.__aurora.state;
      return { z: s.z, y: s.y, heading: s.heading, speed: s.speed, phase: s.phase };
    })()`);
    console.log(`smoke: flew z ${Math.round(before)} -> ${Math.round(after.z)}, alt ${Math.round(after.y)}, heading ${after.heading.toFixed(2)}, speed ${Math.round(after.speed)}`);
    if (!(after.z > before + 30)) throw new Error('plane did not move forward');
    if (Math.abs(after.heading) < 0.05) throw new Error('banking did not turn the plane');
  }

  if (consoleErrors.length > 0) {
    console.error('console errors:\n' + consoleErrors.join('\n'));
    process.exitCode = 1;
  } else {
    console.log('console: no errors');
  }
} finally {
  chrome.kill('SIGKILL');
}
