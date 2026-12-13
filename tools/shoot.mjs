// shoot.mjs — captures the game's ?shot= scenes as 1280x720 JPEGs in
// screenshots/, using headless Chromium over the DevTools protocol.
// Node standard library only; the screenshots are unedited renders.
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('..', import.meta.url));
const gameDir = join(repo, 'game');
const shotsDir = join(repo, 'screenshots');
const CHROME = process.env.CHROME
  || `${process.env.HOME}/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell`;

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const server = createServer((req, res) => {
  const path = normalize(join(gameDir, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (!path.startsWith(gameDir)) { res.writeHead(403); res.end(); return; }
  try {
    const body = readFileSync(path === gameDir ? join(gameDir, 'index.html') : path);
    res.writeHead(200, { 'content-type': MIME[extname(path)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404); res.end();
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}/index.html`;

const profile = join(repo, 'tools', '.chrome-profile');
rmSync(profile, { recursive: true, force: true });
const debugPort = 9300 + Math.floor(Math.random() * 400);
const chrome = spawn(CHROME, [
  '--headless', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`,
  '--window-size=1280,720', 'about:blank',
], { stdio: ['ignore', 'pipe', 'pipe'] });
let chromeLog = '';
chrome.stderr.on('data', (d) => { chromeLog += d; });

async function waitForTarget() {
  for (let i = 0; i < 100; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Chromium did not start.\n${chromeLog}`);
}

const ws = new WebSocket(await waitForTarget());
await new Promise((resolve, reject) => {
  ws.addEventListener('open', resolve, { once: true });
  ws.addEventListener('error', reject, { once: true });
});

let nextId = 1;
const pending = new Map();
const problems = [];
let loadWaiter = null;
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
  } else if (msg.method === 'Page.loadEventFired' && loadWaiter) {
    loadWaiter();
    loadWaiter = null;
  } else if (msg.method === 'Runtime.exceptionThrown') {
    problems.push(`exception: ${msg.params.exceptionDetails.text} ${msg.params.exceptionDetails.exception?.description || ''}`);
  } else if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
    problems.push(`console: ${msg.params.entry.text}`);
  } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    problems.push(`console: ${msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ')}`);
  }
});
function send(method, params = {}) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');
await send('Emulation.setDeviceMetricsOverride', {
  width: 1280, height: 720, deviceScaleFactor: 1, mobile: false,
});

mkdirSync(shotsDir, { recursive: true });
const shots = JSON.parse(readFileSync(join(repo, 'shots.json'), 'utf8'));
for (const shot of shots) {
  const loaded = new Promise((resolve) => { loadWaiter = resolve; });
  await send('Page.navigate', { url: base + shot.query });
  await Promise.race([loaded, new Promise((r) => setTimeout(r, 8000))]);
  await new Promise((r) => setTimeout(r, 700)); // let the first frames paint
  let quality = 86;
  let bytes;
  do {
    const { data } = await send('Page.captureScreenshot', {
      format: 'jpeg', quality, captureBeyondViewport: false,
    });
    bytes = Buffer.from(data, 'base64');
    quality -= 12;
  } while (bytes.length > 250 * 1024 && quality >= 40);
  const out = join(shotsDir, shot.name);
  writeFileSync(out, bytes);
  console.log(`${shot.name}: ${statSync(out).size} bytes`);
}

ws.close();
chrome.kill();
server.close();
rmSync(profile, { recursive: true, force: true });
if (problems.length) {
  console.error('PAGE PROBLEMS:\n' + problems.join('\n'));
  process.exitCode = 1;
} else {
  console.log('no console errors');
}
