'use strict';
/* Abel Jets Sim Link: reads Microsoft Flight Simulator through SimConnect and passes it to the stream overlay.
   It only reads. It never sends anything to the simulator. */
const fs = require('fs'), path = require('path'), os = require('os'), readline = require('readline');
const { open, Protocol, SimConnectPeriod, SimConnectDataType, SimConnectConstants } = require('node-simconnect');
const { Landing } = require('./landing'), { Relay } = require('./relay');

const DIR = process.env.AJ_DIR || path.join(process.env.APPDATA || os.homedir(), 'AbelJetsSimLink'), CONFIG = path.join(DIR, 'config.json'), LOG = path.join(DIR, 'log.txt');
fs.mkdirSync(DIR, { recursive: true });
try { if (fs.statSync(LOG).size > 1e6) fs.unlinkSync(LOG); } catch (e) {}
const log = t => { try { fs.appendFileSync(LOG, new Date().toISOString() + ' ' + t + '\n'); } catch (e) {} };
const say = t => { console.log('  ' + new Date().toTimeString().slice(0, 5) + '  ' + t); log(t); };

// Every frame, for the landing. Every second, for the top bar and the notices.
const FAST = [['ground', 'SIM ON GROUND', 'bool'], ['vs', 'VERTICAL SPEED', 'feet per minute'], ['touch', 'PLANE TOUCHDOWN NORMAL VELOCITY', 'feet per second'], ['g', 'G FORCE', 'gforce'], ['bank', 'PLANE BANK DEGREES', 'degrees'], ['pitch', 'PLANE PITCH DEGREES', 'degrees'], ['gs', 'GROUND VELOCITY', 'knots'], ['agl', 'PLANE ALT ABOVE GROUND', 'feet']];
const SLOW = [['lat', 'PLANE LATITUDE', 'degrees'], ['lon', 'PLANE LONGITUDE', 'degrees'], ['alt', 'INDICATED ALTITUDE', 'feet'], ['gs', 'GROUND VELOCITY', 'knots'], ['ias', 'AIRSPEED INDICATED', 'knots'], ['vs', 'VERTICAL SPEED', 'feet per minute'], ['hdg', 'PLANE HEADING DEGREES MAGNETIC', 'degrees'], ['trk', 'PLANE HEADING DEGREES TRUE', 'degrees'], ['ground', 'SIM ON GROUND', 'bool'], ['belts', 'CABIN SEATBELTS ALERT SWITCH', 'bool'], ['gear', 'GEAR HANDLE POSITION', 'bool'], ['retract', 'IS GEAR RETRACTABLE', 'bool'], ['flaps', 'FLAPS HANDLE INDEX', 'number'], ['brake', 'BRAKE PARKING POSITION', 'bool'], ['eng', 'GENERAL ENG COMBUSTION:1', 'bool'], ['windDir', 'AMBIENT WIND DIRECTION', 'degrees'], ['wind', 'AMBIENT WIND VELOCITY', 'knots'], ['temp', 'AMBIENT TEMPERATURE', 'celsius'], ['fuel', 'FUEL TOTAL QUANTITY WEIGHT', 'kilograms']];
const FLAGS = new Set(['ground', 'belts', 'gear', 'retract', 'brake', 'eng']);
const skip = new Set();   // values this simulator turned down
const relay = new Relay((process.env.AJ_RELAYS || 'wss://broker.emqx.io:8084/mqtt,wss://broker.hivemq.com:8884/mqtt').split(','));
const RUN = Math.random().toString(36).slice(2, 10);
let sim = '', now = null, nowAt = 0, landing = null, landedAt = 0, n = 0;

const catcher = new Landing(r => {
  landing = { id: Date.now().toString(36), fpm: r.fpm, g: r.g, kts: r.kts, bank: r.bank, bounces: r.bounces }; landedAt = Date.now();
  log('landing ' + JSON.stringify(r)); send(); say('Landing: -' + r.fpm + ' fpm, ' + r.g + ' G' + (r.bounces ? ', ' + r.bounces + (r.bounces > 1 ? ' bounces' : ' bounce') : ''));
});
function send() {
  const fresh = now && Date.now() - nowAt < 5000;
  relay.send({ s: RUN, n: ++n, sim, ...(fresh ? { data: now } : {}), ...(landing && Date.now() - landedAt < 60000 ? { land: { ...landing, age: Date.now() - landedAt } } : {}) });
}
const read = (list, data) => { const o = {}; for (const [k] of list) { const v = data.readFloat64(); o[k] = FLAGS.has(k) ? v !== 0 : v; } return o; };
const tidy = d => { for (const k in d) if (typeof d[k] === 'number') d[k] = k === 'lat' || k === 'lon' ? Math.round(d[k] * 1e5) / 1e5 : Math.round(d[k]); return d; };

async function connect() {
  let handle, over = false, redo = false; const names = new Map(), again = ms => { if (over) return; over = true; if (sim) say('Flight simulator closed. Waiting for it to come back.'); sim = ''; now = null; catcher.reset(); setTimeout(connect, ms); };
  try {
    const address = process.env.AJ_SIM ? { remote: JSON.parse(process.env.AJ_SIM) } : undefined;
    const r = await open('Abel Jets Sim Link', Protocol.FSX_SP2, address && address.remote); handle = r.handle; sim = r.recvOpen.applicationName || 'Simulator';
    // The simulator introduces itself by its code name.
    sim = sim === 'KittyHawk' ? 'MSFS 2020' : sim === 'SunRise' ? 'MSFS 2024' : sim; say('Connected to ' + sim + '.'); log(JSON.stringify(r.recvOpen));
  } catch (e) { log('no simulator: ' + (e && e.message)); return again(5000); }
  handle.on('error', e => { log('error ' + (e && e.message)); again(5000); });
  handle.on('close', () => again(redo ? 200 : 5000)); handle.on('quit', () => { handle.close(); again(5000); });
  handle.on('exception', x => {
    const v = names.get(x.sendId); log('exception ' + x.exceptionName + ' ' + (v || x.sendId));
    if (v && !skip.has(v)) { skip.add(v); redo = true; sim = ''; handle.close(); again(200); }   // ask again without it, so the others stay in step
  });
  const lists = { 1: FAST.filter(v => !skip.has(v[1])), 2: SLOW.filter(v => !skip.has(v[1])) };
  for (const id of [1, 2]) for (const [, name, unit] of lists[id]) names.set(handle.addToDataDefinition(id, name, unit, SimConnectDataType.FLOAT64), name);
  handle.on('simObjectData', d => {
    if (over) return;
    if (d.requestID === 1) { const f = read(lists[1], d.data); catcher.frame({ t: Date.now(), touch: 0, vs: 0, g: 1, bank: 0, pitch: 0, gs: 0, agl: 0, ...f }); }
    else if (d.requestID === 2) { const s = tidy(read(lists[2], d.data)); if (Math.abs(s.lat) < .05 && Math.abs(s.lon) < .05) { now = null; return; } now = s; nowAt = Date.now(); }   // 0,0 is the main menu
  });
  handle.requestDataOnSimObject(1, 1, SimConnectConstants.OBJECT_ID_USER, SimConnectPeriod.SIM_FRAME);
  handle.requestDataOnSimObject(2, 2, SimConnectConstants.OBJECT_ID_USER, SimConnectPeriod.SECOND);
}

const codeIn = t => (String(t || '').match(/r=([a-z0-9]{10,40})/) || String(t || '').trim().match(/^([a-z0-9]{10,40})$/) || [])[1] || '';
async function pair(code) { await relay.join(code); say('Paired with your control panel.'); }
(async () => {
  console.log('\n  Abel Jets Sim Link ' + require('./package.json').version + '\n  Leave this window open while you fly. It only reads your simulator.\n');
  let code = codeIn(process.env.AJ_CODE); if (!code) try { code = codeIn(JSON.parse(fs.readFileSync(CONFIG, 'utf8')).code); } catch (e) {}
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: false });
  const ask = () => console.log('  In the control panel press "Copy pairing code", then right-click here to paste it, and press Enter:');
  rl.on('line', async l => {
    if (/^(new|code)$/i.test(l.trim())) return ask();
    const c = codeIn(l); if (!c) { if (l.trim()) console.log('  That does not look like a pairing code.'); return; }
    fs.writeFileSync(CONFIG, JSON.stringify({ code: c })); if (process.stdout.isTTY) { readline.moveCursor(process.stdout, 0, -1); readline.clearLine(process.stdout, 0); }   // the code is a key: do not leave it on screen
    await pair(c);
  });
  let was = false; relay.on('change', () => { if (relay.up !== was) { was = relay.up; say(was ? 'Overlay connection is up.' : 'Overlay connection lost. Trying again.'); } });
  if (code) { await pair(code); console.log('         To pair with another control panel, type new and press Enter.'); } else ask();
  say('Waiting for the flight simulator.'); connect(); setInterval(send, 1000);
})();
process.on('uncaughtException', e => { log('crash ' + (e && e.stack)); say('Something went wrong, but it is still running: ' + (e && e.message)); });
process.on('unhandledRejection', e => log('rejection ' + (e && e.stack || e)));
