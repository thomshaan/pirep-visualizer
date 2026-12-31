'use strict';
/* The whole app against a pretend simulator and a local relay. On Windows it uses the simulator's real pipe name. */
const { spawn } = require('child_process'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), fakeSim = require('./fake-sim');
const aedes = require('aedes')(), { WebSocketServer, createWebSocketStream } = require('ws'), h = http.createServer(); new WebSocketServer({ server: h, handleProtocols: () => 'mqtt' }).on('connection', c => aedes.handle(createWebSocketStream(c)));
let bad = 0; const ok = (n, v) => { if (!v) bad++; console.log((v ? 'ok   ' : 'FAIL ') + n); }, w = ms => new Promise(r => setTimeout(r, ms));
const CODE = 'abcdefghjkmnpqr', win = process.platform === 'win32', where = win ? '\\\\.\\pipe\\Microsoft Flight Simulator\\SimConnect' : 2948;
(async () => {
  await new Promise(r => h.listen(9021, r)); const key = await crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', new TextEncoder().encode('abeljets-ife-key:' + CODE)), 'AES-GCM', false, ['decrypt']);
  const got = []; aedes.on('publish', async (p, c) => { if (!c) return; const b = p.payload; got.push(JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, key, b.subarray(12))))); got.raw = b; });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ajs-')), exe = process.env.AJ_EXE || process.execPath, script = process.env.AJ_APP || path.join(__dirname, '..', 'app.js');
  const app = spawn(exe, [script], { env: { ...process.env, AJ_DIR: dir, AJ_RELAYS: 'ws://127.0.0.1:9021', ...(win ? {} : { AJ_SIM: '{"host":"127.0.0.1","port":2948}' }) } }); let out = ''; app.stdout.on('data', d => out += d); app.stderr.on('data', d => out += d);
  await w(1500); ok('asks for a pairing code', out.includes('pairing code')); app.stdin.write('hello there\n'); app.stdin.write('https://example.test/ife.html#r=' + CODE + '\n'); await w(2500);
  ok('paired, tells the overlay there is no simulator yet', got.length > 0 && got.at(-1).sim === '' && !got.at(-1).data); ok('payload is scrambled', !got.raw.toString('latin1').includes('sim'));
  const sim = fakeSim(where, { refuse: ['AMBIENT TEMPERATURE'] }), S = sim.state; await w(7500);
  ok('main menu gives no position', got.at(-1).sim === 'MSFS 2020' && !got.at(-1).data);
  Object.assign(S, { 'PLANE LATITUDE': -6.12567, 'PLANE LONGITUDE': 106.65432, 'INDICATED ALTITUDE': 3012.4, 'GROUND VELOCITY': 160.4, 'PLANE HEADING DEGREES MAGNETIC': 71.6, 'CABIN SEATBELTS ALERT SWITCH': 1, 'FUEL TOTAL QUANTITY WEIGHT': 5400, 'PLANE ALT ABOVE GROUND': 2900, 'VERTICAL SPEED': -700, 'G FORCE': 1 });
  await w(2300); let d = got.at(-1).data; ok('values, with one refused by the simulator ' + JSON.stringify(d), d && d.lat === -6.12567 && d.alt === 3012 && d.gs === 160 && d.hdg === 72 && d.belts === true && d.gear === false && d.fuel === 5400 && !('temp' in d));
  const a = got.length; await w(3000); ok('about one message a second: ' + (got.length - a) + ' in 3 s', got.length - a >= 2 && got.length - a <= 4);
  await w(9000); Object.assign(S, { 'PLANE ALT ABOVE GROUND': 0, 'SIM ON GROUND': 1, 'VERTICAL SPEED': 0, 'G FORCE': 1.18, 'GROUND VELOCITY': 132 }); await w(40); S['PLANE TOUCHDOWN NORMAL VELOCITY'] = 142 / 60; await w(4500);
  const l = got.at(-1).land; ok('landing ' + JSON.stringify(l), l && l.fpm === 142 && l.g === 1.18 && l.kts === 132 && l.bounces === 0); ok('window shows it', /Landing: -142 fpm/.test(out));
  sim.stop(); await w(2300); ok('simulator closed', got.at(-1).sim === '' && !got.at(-1).data && out.includes('Waiting for it to come back')); ok('pairing code never shown', !out.includes(CODE)); ok('log written', fs.readFileSync(path.join(dir, 'log.txt'), 'utf8').includes('exception'));
  app.kill(); if (bad) console.log(out); process.exit(bad ? 1 : 0);
})();
