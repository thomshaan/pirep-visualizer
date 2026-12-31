'use strict';
/* A stand-in for the simulator: speaks enough SimConnect to answer the app. listen on {port} or a Windows pipe path. */
const net = require('net');
module.exports = function fakeSim(where, { refuse = [], hz = 30, name = 'KittyHawk' } = {}) {
  const state = {}, socks = new Set(), asked = [];
  const msg = (type, body) => { const b = Buffer.alloc(12 + body.length); b.writeInt32LE(b.length, 0); b.writeInt32LE(4, 4); b.writeInt32LE(type, 8); body.copy(b, 12); return b; };
  const server = net.createServer(s => {
    socks.add(s); let buf = Buffer.alloc(0); const defs = {}, timers = []; s.on('error', () => {}); s.on('close', () => { socks.delete(s); timers.forEach(clearInterval); });
    s.on('data', d => {
      buf = Buffer.concat([buf, d]);
      while (buf.length >= 16 && buf.length >= buf.readInt32LE(0)) {
        const p = buf.subarray(0, buf.readInt32LE(0)); buf = buf.subarray(p.length); const type = p.readUInt32LE(8) & 0xffff, id = p.readUInt32LE(12), text = o => p.toString('latin1', o, o + 256).split('\0')[0];
        if (type === 1) { const o = Buffer.alloc(296); o.write(name, 0, 'latin1'); o.writeUInt32LE(11, 256); s.write(msg(2, o)); }
        else if (type === 0x0c) { const def = p.readUInt32LE(16), n = text(20); asked.push([n, text(276), p.readUInt32LE(532)]); if (refuse.includes(n)) { const e = Buffer.alloc(12); e.writeUInt32LE(7, 0); e.writeUInt32LE(id, 4); s.write(msg(1, e)); } else (defs[def] = defs[def] || []).push(n); }
        else if (type === 0x0e) {
          const req = p.readUInt32LE(16), def = p.readUInt32LE(20), period = p.readUInt32LE(28);
          timers.push(setInterval(() => { const list = defs[def] || [], b = Buffer.alloc(28 + 8 * list.length); b.writeUInt32LE(req, 0); b.writeUInt32LE(1, 4); b.writeUInt32LE(def, 8); b.writeUInt32LE(1, 16); b.writeUInt32LE(1, 20); b.writeUInt32LE(list.length, 24); list.forEach((n, i) => b.writeDoubleLE(+state[n] || 0, 28 + 8 * i)); s.write(msg(8, b)); }, period === 4 ? 1000 : 1000 / hz));
        }
      }
    });
  }).listen(where);
  return { state, asked, stop() { socks.forEach(s => s.destroy()); server.close(); } };
};
