'use strict';
/* Turns simulator frames into one result per landing.
   frame: {t ms, ground, vs fpm, touch ft/s (the simulator's own touchdown speed), g, bank, pitch, gs kt, agl ft}
   - A landing needs a real flight first: 15 s in the air and 50 ft above the ground.
   - Bounces belong to the same landing. The hardest touch counts.
   - The result is given 3 s after the wheels stay down, or at once when the aircraft climbs away again. */
class Landing {
  constructor(done) { this.done = done; this.reset(); }
  reset() { this.last = null; this.up = 0; this.top = 0; this.touches = null; this.touchBefore = 0; }
  frame(f) {
    const p = this.last;
    if (p && (f.t - p.t > 5000 || f.t < p.t)) { this.finish(); this.reset(); }   // paused, loading or reconnected
    this.last = f;
    if (!p || !this.last) { this.up = f.ground ? 0 : f.t; this.top = f.ground ? 0 : f.agl; this.touchBefore = f.touch; return; }
    if (!f.ground) {
      if (p.ground) { this.up = f.t; if (!this.touches) this.top = 0; this.touchBefore = f.touch; }
      this.top = Math.max(this.top, f.agl);
      if (this.touches && f.agl > this.touches.agl + 60) this.finish();             // touch-and-go
      return;
    }
    if (!p.ground) {
      const flew = this.touches || (f.t - this.up >= 15000 && this.top >= 50);
      if (flew) {
        const n = this.touches = this.touches || { list: [], gs: f.gs, bank: f.bank, pitch: f.pitch, agl: f.agl, g: 1 };
        n.list.push({ t: f.t, seen: Math.abs(Math.min(0, p.vs)), sim: 0, before: this.touchBefore });
      }
    }
    if (this.touches) {
      const n = this.touches, c = n.list[n.list.length - 1];
      if (f.t - c.t < 1500) {
        n.g = Math.max(n.g, f.g);
        if (Math.abs(f.touch - c.before) > 1e-4) c.sim = Math.abs(f.touch) * 60;       // the simulator has written its value
      } else if (f.t - c.t >= 3000) this.finish();
    }
  }
  finish() {
    const n = this.touches; this.touches = null; this.top = 0; if (!n) return;
    const speeds = n.list.map(c => c.sim || c.seen), fpm = Math.round(Math.max(...speeds));
    this.done({ fpm, g: Math.round(n.g * 100) / 100, kts: Math.round(n.gs), bank: Math.round(Math.abs(n.bank) * 10) / 10, pitch: Math.round(n.pitch * 10) / 10, bounces: n.list.length - 1, touches: n.list.map((c, i) => ({ sim: Math.round(c.sim), seen: Math.round(c.seen) })) });
  }
}
module.exports = { Landing };
