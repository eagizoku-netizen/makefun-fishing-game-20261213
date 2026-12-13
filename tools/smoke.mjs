// smoke.mjs — plays the real game headlessly with synthetic Space presses:
// start, cast, wait for the bite announcement, hook, then reel in bursts
// until the catch (or the escape) is announced. Prints every status change.
import { createServer } from 'node:http';
import { readFileSync, rmSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('..', import.meta.url));
const gameDir = join(repo, 'game');
const CHROME = process.env.CHROME
  || `${process.env.HOME}/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell`;
const MIME = { '.html': 'text/html', '.js': 'text/javascript' };
const server = createServer((req, res) => {
  const path = normalize(join(gameDir, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  try {
    res.writeHead(200, { 'content-type': MIME[extname(path)] || 'text/plain' });
    res.end(readFileSync(path === gameDir ? join(gameDir, 'index.html') : path));
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/index.html?seed=42`;

const profile = join(repo, 'tools', '.smoke-profile');
rmSync(profile, { recursive: true, force: true });
const debugPort = 9700 + Math.floor(Math.random() * 200);
const chrome = spawn(CHROME, [
  '--headless', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`,
  '--window-size=1280,720', 'about:blank',
], { stdio: 'ignore' });

let wsUrl;
for (let i = 0; i < 100 && !wsUrl; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
    wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl;
  } catch { /* retry */ }
  if (!wsUrl) await new Promise((r) => setTimeout(r, 150));
}
const ws = new WebSocket(wsUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let nextId = 1;
const pending = new Map();
const problems = [];
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg.result);
    pending.delete(msg.id);
  } else if (msg.method === 'Runtime.exceptionThrown') {
    problems.push(msg.params.exceptionDetails.exception?.description || 'exception');
  }
});
const send = (method, params = {}) => new Promise((resolve) => {
  const id = nextId++;
  pending.set(id, resolve);
  ws.send(JSON.stringify({ id, method, params }));
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function status() {
  const { result } = await send('Runtime.evaluate', {
    expression: "document.getElementById('status').textContent", returnByValue: true,
  });
  return result.value;
}
async function space(down) {
  await send('Input.dispatchKeyEvent', {
    type: down ? 'keyDown' : 'keyUp', code: 'Space', key: ' ', windowsVirtualKeyCode: 32,
  });
}
async function tap() { await space(true); await sleep(60); await space(false); }

await send('Page.enable');
await send('Runtime.enable');
await send('Page.navigate', { url });
await sleep(900);

let last = '';
async function watch(label) {
  const s = await status();
  if (s !== last) { console.log(`[${label}] ${s}`); last = s; }
  return s;
}

await tap(); // start
await sleep(400);
await watch('start');
await tap(); // cast (needle wherever it is)
let s = '';
for (let i = 0; i < 160; i++) {
  await sleep(120);
  s = await watch('waiting');
  if (s.includes('A bite')) break;
}
if (!s.includes('A bite')) { console.log('FAIL: no bite announced'); process.exitCode = 1; }
await tap(); // hook
await sleep(200);
s = await watch('hooked');
for (let i = 0; i < 40; i++) {
  await space(true);
  for (let slice = 0; slice < 5; slice++) {
    await sleep(140);
    s = await watch('reeling');
    if (s.includes('It runs')) break; // ease off, like a player reading the gauge
  }
  await space(false); await sleep(480);
  s = await watch('reeling');
  if (s.includes('Caught') || s.includes('snapped') || s.includes('slack') || s.includes('spat')) break;
}
console.log('final status:', s);
if (problems.length) { console.log('PAGE PROBLEMS:', problems); process.exitCode = 1; }
ws.close();
chrome.kill();
server.close();
rmSync(profile, { recursive: true, force: true });
