'use strict';
const { Landing } = require('../landing'); let bad = 0; const ok = (n, v) => { if (!v) bad++; console.log((v ? 'ok   ' : 'FAIL ') + n); };
// Flies 30 frames a second: a list of [seconds, from ft, to ft], with the simulator writing its touchdown value one frame late.
function fly(legs, { simValue = true, start = true } = {}) {
  const out = []; const l = new Landing(r => out.push(r)); let t = 1e6, touch = 2.217, pend = null;
  if (start) for (let i = 0; i < 60; i++, t += 33) l.frame({ t, ground: true, vs: 0, touch, g: 1, bank: 0, pitch: 0, gs: 0, agl: 0 });
  for (const [s, a, b, x = {}] of legs) { const k = Math.round(s * 30); for (let i = 1; i <= k; i++, t += 33) { const agl = a + (b - a) * i / k, ground = agl <= 0, vs = ground ? 0 : (b - a) / s * 60; if (pend !== null) { touch = pend; pend = null; } if (ground && x.hit && i === k) pend = simValue ? x.hit / 60 : null; l.frame({ t, ground, vs, touch, g: ground && x.g ? x.g : 1, bank: x.bank || 0, pitch: 3, gs: x.gs ?? 135, agl }); } if (x.gap) t += x.gap; }
  return out;
}
let r = fly([[60, 0, 2000], [300, 2000, 50], [20, 50, 0, { hit: 142, bank: -1.2 }], [10, 0, 0, { g: 1.21 }]]);
ok('normal landing ' + JSON.stringify(r[0]), r.length === 1 && r[0].fpm === 142 && r[0].bounces === 0 && r[0].g === 1.21 && r[0].bank === 1.2 && r[0].kts === 135);
r = fly([[60, 0, 2000], [300, 2000, 50], [20, 50, 0, { hit: 142 }], [10, 0, 0]], { simValue: false }); ok('falls back to the last vertical speed ' + r[0].fpm, r.length === 1 && r[0].fpm === 150);
r = fly([[60, 0, 2000], [200, 2000, 0, { hit: 90 }], [.5, 0, 0], [1, 0, 4], [1, 4, 0, { hit: 310 }], [8, 0, 0]]); ok('bounce counts, hardest touch wins ' + JSON.stringify(r[0]), r.length === 1 && r[0].fpm === 310 && r[0].bounces === 1);
r = fly([[60, 0, 1500], [100, 1500, 0, { hit: 200 }], [2, 0, 0], [60, 0, 1500], [100, 1500, 0, { hit: 120 }], [8, 0, 0]]); ok('touch-and-go gives two results ' + r.map(x => x.fpm), r.map(x => x.fpm).join() === '200,120');
ok('taxi bump gives nothing', fly([[5, 0, 0], [.2, 0, 1], [.2, 1, 0, { hit: 60 }], [8, 0, 0]]).length === 0);
ok('hop on take-off gives nothing', fly([[3, 0, 8], [2, 8, 0, { hit: 200 }], [5, 0, 0], [40, 0, 3000]]).length === 0);
ok('loading onto a runway gives nothing', fly([[20, 0, 3000, { gap: 20000 }], [8, 0, 0]]).length === 0);
r = fly([[60, 3000, 0, { hit: 180 }], [8, 0, 0]], { start: false }); ok('app started in the air', r.length === 1 && r[0].fpm === 180);
r = fly([[60, 0, 400, { gs: 20 }], [40, 400, 0, { hit: 80, gs: 5 }], [8, 0, 0, { gs: 0 }]]); ok('helicopter', r.length === 1 && r[0].fpm === 80);
process.exit(bad ? 1 : 0);
