'use strict';
/* The same encrypted route the control panel uses: two public MQTT relays that only see scrambled data. */
const { EventEmitter } = require('events');
const enc = new TextEncoder(), hash = t => crypto.subtle.digest('SHA-256', enc.encode(t));
const str = t => { const b = enc.encode(t); return [b.length >> 8, b.length & 255, ...b]; };
function packet(type, body) { const n = []; let l = body.length; do { let d = l % 128; l >>= 7; if (l) d |= 128; n.push(d); } while (l); return Uint8Array.from([type, ...n, ...body]); }
class Relay extends EventEmitter {
  constructor(urls) { super(); this.urls = urls; this.links = []; this.key = null; this.topic = ''; }
  get up() { return this.links.some(l => l.up); }
  async join(code) {
    this.close();
    this.key = await crypto.subtle.importKey('raw', await hash('abeljets-ife-key:' + code), 'AES-GCM', false, ['encrypt']);
    this.topic = 'abeljets/ife/' + [...new Uint8Array(await hash('abeljets-ife-topic:' + code))].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
    this.links = this.urls.map(u => this.open(u));
  }
  open(url) {
    const l = { up: false, wait: 2000, closed: false, ws: null };
    const go = () => {
      if (l.closed) return;
      let ws; try { ws = l.ws = new WebSocket(url, 'mqtt'); } catch (e) { return; }
      ws.binaryType = 'arraybuffer';
      ws.onopen = () => ws.send(packet(0x10, [...str('MQTT'), 4, 2, 0, 60, ...str('ajs' + Math.random().toString(36).slice(2, 14))]));
      ws.onmessage = e => { const b = new Uint8Array(e.data); if (b[0] >> 4 === 2 && !l.up) { if (b[3]) return ws.close(); l.up = true; l.wait = 2000; this.emit('change'); } };
      ws.onerror = () => {};
      ws.onclose = () => { const was = l.up; l.up = false; clearInterval(l.ping); if (was) this.emit('change'); if (!l.closed) { l.timer = setTimeout(go, l.wait); l.wait = Math.min(60000, l.wait * 2); } };
      clearInterval(l.ping); l.ping = setInterval(() => { if (l.up) ws.send(Uint8Array.from([0xC0, 0])); }, 30000);
    };
    go(); return l;
  }
  async send(o) {
    if (!this.key || !this.up) return;
    const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, enc.encode(JSON.stringify(o))));
    const p = packet(0x30, [...str(this.topic + '/sim'), ...iv, ...c]);
    for (const l of this.links) if (l.up) try { l.ws.send(p); } catch (e) {}
  }
  close() { for (const l of this.links) { l.closed = true; clearTimeout(l.timer); clearInterval(l.ping); if (l.ws) l.ws.close(); } this.links = []; }
}
module.exports = { Relay };
