/* Pilot Year in Review: story-style recap.
   Every card is laid out on the 1080x1920 grid of the Abel Jets Instagram poster. In the CSS below:
     48u = 48 poster pixels, scaled to the card
     48k = the same, but shrinks when a text zone would overflow (see fit()) */
(()=>{'use strict';
const ASSETS='./assets/recap/';
const BPM=112,BAR=240/BPM,CARD_SECONDS=BAR*4;   // cards change on musical phrases
const REDUCED=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* Text sits in the sky (top) and on the ground (bottom), clear of the aircraft.
   tone: headline colour that reads on that sky. top: where the sky zone must end. bottom: where the ground zone may start. */
const PHOTOS={
 cover:{src:'photo-24',tone:'plum',top:700,bottom:1290},
 picture:{src:'photo-25',tone:'plum',top:860,bottom:1310},
 countries:{src:'photo-22',tone:'plum',top:740,bottom:1290},
 aircraft:{src:'photo-18',tone:'plum',top:680,bottom:1250},
 distance:{src:'photo-08',tone:'white',top:640,bottom:1330},
 high:{src:'photo-12',tone:'plum',top:620,bottom:1330},
 airport:{src:'photo-01',tone:'plum',top:600,bottom:1270},
 board:{src:'photo-09',tone:'white',top:580,bottom:1150},
 longest:{src:'photo-eminusque',tone:'plum',top:455,bottom:1370},
 story:{src:'photo-14',tone:'plum',top:740,bottom:1290},
 points:{src:'photo-06',tone:'plum',top:660,bottom:1270},
 finale:{src:'photo-17',tone:'plum',top:560,bottom:1270}
};

// Eina is the brand typeface. It is licensed, so it is used where installed; Plus Jakarta Sans is the closest free match.
const FONT='"Eina 01","Eina01","Eina 03","Eina03","Eina","Plus Jakarta Sans"';
const CSS=`
@font-face{font-family:"Twemoji Country Flags";src:url("./assets/TwemojiCountryFlags.woff2") format("woff2");unicode-range:U+1F1E6-1F1FF}
.blbtn.recap-new{position:relative;isolation:isolate;overflow:visible;background:linear-gradient(135deg,rgba(255,190,83,.24),rgba(239,83,112,.22));border-color:rgba(255,190,83,.72);color:#ffe2a5;box-shadow:0 0 18px rgba(255,119,91,.24);font-weight:900}
.blbtn.recap-new:after{content:'NEW';position:absolute;top:-9px;right:-7px;padding:3px 5px;border-radius:5px;background:#ffbd55;color:#351728;font:900 7px "JetBrains Mono",monospace}
#yrOverlay,#yrOverlay *,.yr-export *{box-sizing:border-box}
#yrOverlay{position:fixed;inset:0;z-index:10050;display:none;align-items:center;justify-content:center;background:#1d0817;color:#fff;font-family:${FONT},sans-serif;overflow:hidden;touch-action:manipulation;-webkit-user-select:none;user-select:none}
#yrOverlay.open{display:flex}
.yr-glow{position:absolute;inset:-80px;background-size:cover;background-position:center;filter:blur(46px) brightness(.42) saturate(1.2);transition:background-image .6s}
.yr-shell{position:relative;display:flex;flex-direction:column;gap:8px;width:100%;height:100dvh;padding:max(8px,env(safe-area-inset-top)) 8px max(8px,env(safe-area-inset-bottom));align-items:center;justify-content:center}
.yr-bar,.yr-segs{display:flex;align-items:center;gap:6px;width:var(--w,100%);flex:none}
.yr-segs{gap:4px;height:4px}
.yr-segs i{flex:1;height:3px;border-radius:3px;background:#ffffff45;overflow:hidden}
.yr-segs b{display:block;height:100%;width:0;background:#fff;border-radius:3px}
.yr-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-width:40px;height:40px;padding:0 13px;border:1px solid #ffffff3d;border-radius:99px;background:#ffffff1c;color:#fff;font:700 12px ${FONT},sans-serif;cursor:pointer;white-space:nowrap}
.yr-btn:hover{background:#ffffff33}
.yr-btn:focus-visible,.yr-choice:focus-visible,.yr-start:focus-visible{outline:3px solid #ffbd55;outline-offset:2px}
.yr-btn:disabled{opacity:.35;cursor:default}
.yr-btn.main{flex:1;background:#fff;color:#811F5E;border-color:#fff}
.yr-btn svg{width:16px;height:16px}
.yr-live{background:linear-gradient(95deg,#D83064,#BF8E11);border-color:transparent}
.yr-eq{display:flex;align-items:flex-end;gap:2px;height:13px}
.yr-eq i{width:3px;height:4px;background:#fff;border-radius:2px}
.yr-live.play .yr-eq i{height:13px;transform-origin:bottom;animation:yrEq .54s ease-in-out infinite alternate}
.yr-eq i:nth-child(2){animation-delay:-.2s!important}.yr-eq i:nth-child(3){animation-delay:-.38s!important}
.yr-space{flex:1}
.yr-stage{position:relative;flex:none;overflow:hidden;border-radius:16px;box-shadow:0 20px 70px #0008;cursor:pointer}
.yr-fx{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:5}
.yr-wipe{position:absolute;inset:-5% -60%;z-index:4;display:flex;transform:translateX(-130%) skewX(-14deg);pointer-events:none}
.yr-wipe i{flex:1}
.yr-wipe.go{animation:yrWipe .72s cubic-bezier(.6,0,.3,1)}

.yr-card{position:absolute;inset:0;overflow:hidden;visibility:hidden;color:#fff;background:#811F5E}
.yr-card.on,.yr-card.still{visibility:visible}
.yr-ph,.yr-shade{position:absolute;left:0;top:0;width:100%;height:100%}
.yr-ph{background-size:cover;background-position:center}
.yr-shade{background:linear-gradient(180deg,rgba(255,255,255,.5) 0%,rgba(255,255,255,.4) 26%,rgba(255,255,255,0) 40%,rgba(48,9,38,0) 54%,rgba(48,9,38,.76) 73%,rgba(48,9,38,.9) 100%)}
.yr-card.white .yr-shade{background:linear-gradient(180deg,rgba(48,9,38,.62) 0%,rgba(48,9,38,.5) 24%,rgba(48,9,38,0) 38%,rgba(48,9,38,0) 50%,rgba(48,9,38,.78) 70%,rgba(48,9,38,.9) 100%)}
.yr-arc{position:absolute;left:-420u;top:1669u;width:1920u;height:1920u;border-radius:50%;background:rgba(217,217,217,.12)}
.yr-lion{position:absolute;left:60u;top:0;width:118u;height:132u;border-radius:0 0 13u 13u;background:linear-gradient(180deg,#D42C65,#811F5E);display:flex;align-items:center;justify-content:center}
.yr-lion img{width:76u;height:81u}
.yr-tab{position:absolute;left:220u;top:0;height:72u;max-width:620u;display:flex;border-radius:0 0 11u 11u;overflow:hidden;background:#811F5E;font-size:30u;line-height:72u;font-weight:600;white-space:nowrap}
.yr-tab i{width:66u;height:72u;background:#fff;display:flex;align-items:center;justify-content:center}
.yr-tab i:before{content:"";width:34u;height:34u;border-radius:50%;background:#811F5E}
.yr-tab span{padding:0 28u 0 24u}
.yr-aj{position:absolute;right:52u;top:18u;width:118u;height:118u}
.yr-aj img{width:100%;height:100%}
.yr-top{position:absolute;left:60u;right:60u;top:196u}
.yr-bot{position:absolute;left:60u;right:60u;bottom:312u}
.yr-card.plum .yr-top{color:#811F5E}
.yr-l{font-size:60k;line-height:1.14;font-weight:800;text-transform:uppercase;letter-spacing:-.01em;overflow-wrap:anywhere}
.yr-l small,.yr-l em{font-size:1em;font-style:normal;font-weight:400}
.yr-l.xl{font-size:92k;line-height:1.04}
.yr-rule{height:7u;border-radius:4u;margin:20k 0;background:linear-gradient(90deg,#fff,rgba(255,255,255,0));transform-origin:left}
.yr-num{font:700 176k/1.04 "Unbounded",sans-serif;letter-spacing:-.05em;white-space:nowrap}
.yr-num small{font:800 52k/1 ${FONT},sans-serif;letter-spacing:0;margin-left:.35em}
.yr-sub{font-size:38k;line-height:1.42;font-weight:600}
.yr-top .yr-sub{margin-top:14k}
.yr-bot .yr-sub b{font-weight:800}
.yr-quote{font-size:46k;line-height:1.38;font-weight:700;overflow-wrap:anywhere}
.yr-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:30k 26u}
.yr-stats div{border-top:5u solid rgba(255,255,255,.85);padding-top:14k;min-width:0}
.yr-stats b{display:block;font-size:54k;line-height:1.15;font-weight:800;overflow-wrap:anywhere}
.yr-stats div>span{display:block;font-size:29k;line-height:1.3;font-weight:500;margin-top:4k;color:#f7e6f0}
.yr-flags{display:grid;grid-template-columns:repeat(3,1fr);gap:20k 22u;margin-top:6k}
.yr-flags div{display:flex;align-items:center;gap:14u;font-size:30k;line-height:1.15;font-weight:600;min-width:0}
.yr-flags.wall{display:flex;flex-wrap:wrap;gap:12k 18u}
.yr-flag{font:400 58k/1.1 "Twemoji Country Flags","Apple Color Emoji","Segoe UI Emoji",sans-serif;flex:none}
.yr-flags.wall .yr-flag{font-size:74k}
.yr-rank{display:grid;gap:18k}
.yr-rank .row{display:flex;justify-content:space-between;gap:20u;font-size:36k;line-height:1.25;font-weight:700}
.yr-rank .row span{font-weight:500;white-space:nowrap}
.yr-rank .meter{height:9u;border-radius:5u;background:rgba(255,255,255,.25);margin-top:8k;overflow:hidden}
.yr-rank .meter i{display:block;height:100%;border-radius:5u;background:linear-gradient(90deg,#E23661,#FF7E00);transform-origin:left}
.yr-choices{display:grid;gap:18k}
.yr-choice{width:100%;border:3u solid #fff;border-radius:18u;background:rgba(129,31,94,.88);color:#fff;font:700 40k/1.2 ${FONT},sans-serif;padding:24k 28u;text-align:left;cursor:pointer}
.yr-choice:hover{background:#C1236B}
.yr-quiz .after,.yr-quiz.done .before{display:none}
.yr-quiz.done .after{display:block}
.yr-track{position:relative;height:84u;margin:0 44u}
.yr-track .line,.yr-track .fill{position:absolute;left:0;top:40u;height:6u;border-radius:3u;background:rgba(255,255,255,.32);width:100%}
.yr-track .fill{background:linear-gradient(90deg,#E23661,#FF7E00);transform-origin:left}
.yr-track .go{position:absolute;left:0;top:0;height:84u}
.yr-track .go img{position:absolute;right:-42u;top:0;width:84u;height:84u}
.yr-ends{display:flex;justify-content:space-between;font-size:32k;line-height:1.3;font-weight:700;margin-bottom:26k}
.yr-row{display:grid;grid-template-columns:150u 230u 1fr auto;gap:18u;font:700 31k/1.3 "JetBrains Mono",monospace;padding:9k 0;border-top:2u solid rgba(255,255,255,.28)}
.yr-row.h{font:600 28k/1.3 ${FONT},sans-serif;border:0;color:#f7e6f0}
.yr-row span{white-space:nowrap;overflow:hidden}
.yr-badges{display:grid;grid-template-columns:1fr 1fr;gap:26k 30u;margin-top:26k}
.yr-badges div{border-left:6u solid #FF7E00;padding-left:20u;font-size:36k;line-height:1.2;font-weight:800}
.yr-badges span{display:block;font-size:28k;line-height:1.3;font-weight:500;margin-top:4k;color:#f7e6f0}
.yr-year{position:absolute;left:60u;top:1722u;height:46u;font:500 46u/46u "Unbounded",sans-serif}
.yr-year img{height:46u;width:197u;display:block}
.yr-who{position:absolute;left:60u;top:1790u;font-size:29u;line-height:40u;font-weight:600;max-width:560u;white-space:nowrap;overflow:hidden}
.yr-insp{position:absolute;right:60u;top:1722u;width:300u;height:104u}
.yr-insp img{width:100%;height:100%}

.yr-pick{position:absolute;inset:0;z-index:3;background:#811F5E;overflow:auto;cursor:default}
.yr-pick .in{position:relative;min-height:100%;display:flex;flex-direction:column;justify-content:space-between;gap:24px;padding:196u 60u 80u}
.yr-pick h2{font-size:92u;line-height:1.04;font-weight:800;text-transform:uppercase;color:#811F5E;margin:0}
.yr-pick h2+p{font-size:max(13px,38u);line-height:1.4;font-weight:600;color:#811F5E;margin:20u 0 0}
.yr-form{display:grid;grid-template-columns:1fr auto;gap:10px}
.yr-form label{font-size:12px;font-weight:700;display:grid;gap:5px;min-width:0}
.yr-form select{width:100%;height:46px;padding:0 10px;border:0;border-radius:10px;background:#fff;color:#811F5E;font:700 16px ${FONT},sans-serif}
.yr-start{grid-column:1/-1;height:52px;border:0;border-radius:12px;background:linear-gradient(95deg,#E23661,#D9560B);color:#fff;font:800 16px ${FONT},sans-serif;cursor:pointer}
.yr-start:disabled{opacity:.5}
#yrStatus{grid-column:1/-1;font-size:13px;line-height:1.45;margin:0}
#yrStatus:empty{display:none}

@media(prefers-reduced-motion:no-preference){
.yr-card.on .yr-ph{animation:yrZoom 13s ease-out both}
.yr-card.on .yr-lion,.yr-card.on .yr-tab{animation:yrDrop .7s cubic-bezier(.2,1.3,.4,1) .3s both}
.yr-card.on .yr-tab{animation-delay:.42s}
.yr-card.on .yr-aj,.yr-card.on .yr-insp,.yr-card.on .yr-year,.yr-card.on .yr-who{animation:yrFade .8s ease .7s both}
.yr-card.on .yr-arc{animation:yrRise .9s ease .3s both}
.yr-card.on .a{animation:yrRise .65s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(.42s + var(--i,0)*.11s)}
.yr-card.on .yr-rule,.yr-card.on .meter i,.yr-card.on .yr-track .fill{animation:yrGrow 1.1s cubic-bezier(.3,0,.1,1) .8s both}
.yr-card.on .yr-track .go{animation:yrFly 2.4s cubic-bezier(.4,0,.1,1) .8s both}
.yr-card.on .yr-row{animation:yrFlip .38s ease both;animation-delay:calc(.6s + var(--i,0)*.1s);transform-origin:top}
}
@keyframes yrZoom{from{transform:scale(1.09)}to{transform:scale(1)}}
@keyframes yrDrop{from{transform:translateY(-110%)}to{transform:none}}
@keyframes yrFade{from{opacity:0}to{opacity:1}}
@keyframes yrRise{from{opacity:0;transform:translateY(26px)}to{opacity:1;transform:none}}
@keyframes yrGrow{from{transform:scaleX(0)}to{transform:none}}
@keyframes yrFly{from{width:0}}
@keyframes yrFlip{from{opacity:0;transform:perspective(400px) rotateX(-85deg)}to{opacity:1;transform:none}}
@keyframes yrWipe{from{transform:translateX(-130%) skewX(-14deg)}to{transform:translateX(130%) skewX(-14deg)}}
@keyframes yrEq{from{transform:scaleY(.25)}to{transform:none}}
#yrOverlay.paused .yr-card *{animation-play-state:paused!important}
.yr-card.still *{animation:none!important}
`.replace(/(-?\d*\.?\d+)([uk])\b/g,(m,n,s)=>s==='u'?`calc(var(--u)*${n})`:`calc(var(--u)*var(--k,1)*${n})`);
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:CSS}));

/* ---------- helpers ---------- */
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>Math.round(n).toLocaleString('en-US');
const plural=(n,one,many)=>n+' '+(n===1?one:many||one+'s');
const ranked=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]);
function dateYear(p){const d=new Date(p._rawTimestamp||p.date||'');return Number.isNaN(d.getTime())?null:d.getUTCFullYear();}
const ICONS={
 plane:'<path d="M3 12l18-8-5 16-4-7-9-1z"/>',
 pause:'<path d="M8 5v14M16 5v14"/>',play:'<path d="M7 4l13 8-13 8z"/>',
 close:'<path d="M5 5l14 14M19 5L5 19"/>',share:'<path d="M12 15V3M7 8l5-5 5 5M5 13v7h14v-7"/>'
};
const icon=n=>'<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICONS[n]+'</svg>';
const JET='<img src="'+ASSETS+'plane.svg" alt="">';
const AJ_LOGO='<div class="yr-aj"><img src="./assets/aj-logo.png" alt="Abel Jets logo"></div>';
// Airport data stores ISO codes (ID, TH...), older data may hold names.
const NAME_TO_ISO={'united states':'US','usa':'US','united kingdom':'GB','uk':'GB','south korea':'KR','uae':'AE'};
let regionNames=null;try{regionNames=new Intl.DisplayNames(['en'],{type:'region'});}catch(e){}
function isoOf(n){const k=String(n||'').trim();return NAME_TO_ISO[k.toLowerCase()]||(/^[A-Za-z]{2}$/.test(k)?k.toUpperCase():'');}
function countryName(n){const c=isoOf(n);if(!c)return n;try{return regionNames.of(c)||c;}catch(e){return c;}}
function flag(n){const c=isoOf(n);return c?'<span class="yr-flag" role="img" aria-label="'+esc(countryName(n))+'" title="'+esc(countryName(n))+'">'+String.fromCodePoint(...[...c].map(x=>127397+x.charCodeAt(0)))+'</span>':'';}
const shortAirport=n=>String(n||'').replace(/\s*\b(international|intl\.?|airport)\b/gi,'').replace(/\s{2,}/g,' ').trim()||String(n||'');
function clip(s,max){s=String(s).trim().replace(/\s+/g,' ');return s.length<=max?s:s.slice(0,max).replace(/\s+\S*$/,'')+'…';}

/* ---------- music: an original loop synthesised in the browser, so there is nothing to license or download ---------- */
function makeMusic(ctx,out){
 const hz=m=>440*2**((m-69)/12);
 const CHORDS=[[53,57,60,64],[55,59,62,64],[57,60,64,67],[52,55,59,62]],BASS=[41,43,45,40];
 const LEAD=[[[0,76],[1.5,79],[2.5,76]],[[0,74],[1.5,76],[3,71]],[[0,72],[1.5,76],[2.5,79],[3.5,76]],[[0,74],[2,71]]];
 const beat=60/BPM;
 const comp=ctx.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=4;comp.connect(out);
 const pump=ctx.createGain();pump.connect(comp);
 const echo=ctx.createDelay(1),fb=ctx.createGain(),wet=ctx.createGain();echo.delayTime.value=beat*.75;fb.gain.value=.36;wet.gain.value=.4;
 echo.connect(fb);fb.connect(echo);echo.connect(wet);wet.connect(pump);
 const noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),nd=noise.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
 function tone(type,m,t,len,vol,dests,opt={}){
  const o=ctx.createOscillator(),g=ctx.createGain(),f=ctx.createBiquadFilter();
  o.type=type;o.frequency.value=hz(m);o.detune.value=opt.detune||0;f.type='lowpass';f.frequency.value=opt.cut||3000;
  const at=opt.attack||.006;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+at);
  if(opt.hold){g.gain.setValueAtTime(vol,t+len);g.gain.linearRampToValueAtTime(.0001,t+len+.35);}else g.gain.exponentialRampToValueAtTime(.0001,t+len);
  o.connect(f);f.connect(g);dests.forEach(d=>g.connect(d));o.start(t);o.stop(t+len+.4);
 }
 function hiss(t,len,vol,type,freq,to){
  const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noise;f.type=type;f.frequency.setValueAtTime(freq,t);if(to)f.frequency.exponentialRampToValueAtTime(to,t+len);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(f);f.connect(g);g.connect(comp);s.start(t,Math.random()*.3);s.stop(t+len);
 }
 function kick(t){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(44,t+.11);g.gain.setValueAtTime(.55,t);g.gain.exponentialRampToValueAtTime(.0001,t+.3);o.connect(g);g.connect(comp);o.start(t);o.stop(t+.32);}
 return{
  // level 0 = pad and plucks, 1 = + kick and bass, 2 = + clap and hats, 3 = + lead melody
  bar(i,t,level){
   const c=CHORDS[i%4];
   c.forEach(m=>[-7,7].forEach(d=>tone('sawtooth',m,t,BAR-.05,.022,[pump],{detune:d,cut:700+level*260,attack:.25,hold:true})));
   [0,2,3,1,2,3,1,2].forEach((n,s)=>tone('triangle',c[n]+12,t+s*beat/2,.34,.085,[pump,echo],{cut:4200}));
   for(let b=0;b<4;b++){
    const at=t+b*beat;
    if(level>=1){kick(at);pump.gain.setValueAtTime(.55,at);pump.gain.linearRampToValueAtTime(1,at+beat*.7);tone('triangle',BASS[i%4],at+beat/2,beat*.45,.3,[comp],{cut:600});}
    if(level>=2){if(b%2)hiss(at,.16,.16,'bandpass',1700);hiss(at+beat/2,.05,.07,'highpass',8000);}
   }
   if(level>=3)LEAD[i%4].forEach(([b,m])=>tone('square',m,t+b*beat,.5,.034,[pump,echo],{cut:2300}));
  },
  whoosh(t){hiss(t,.6,.1,'bandpass',500,3800);},
  chime(t){tone('sine',76,t,1.3,.16,[comp,echo]);tone('sine',72,t+.42,1.7,.16,[comp,echo]);},
  win(t){[72,76,79,84].forEach((m,i)=>tone('triangle',m,t+i*.08,.6,.12,[comp,echo]));}
 };
}
const sound={
 on:true,ctx:null,
 start(){
  try{this.on=localStorage.getItem('ajRecapSound')!=='off';}catch(e){}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  if(!this.ctx){this.ctx=new AC();this.master=this.ctx.createGain();this.master.gain.value=0;this.master.connect(this.ctx.destination);this.music=makeMusic(this.ctx,this.master);}
  this.ctx.resume();this.bar=0;this.next=this.ctx.currentTime+1.1;this.volume();if(this.next)this.music.chime(this.ctx.currentTime+.08);
  clearInterval(this.timer);this.timer=setInterval(()=>this.tick(),90);
 },
 tick(){const c=this.ctx;if(c.state!=='running')return;if(this.next<c.currentTime)this.next=c.currentTime+.05;while(this.next<c.currentTime+.4){this.music.bar(this.bar++,this.next,idx<1?0:idx<2?1:idx<4?2:3);this.next+=BAR;}},
 volume(){if(!this.ctx)return;this.master.gain.cancelScheduledValues(this.ctx.currentTime);this.master.gain.setTargetAtTime(this.on?1:0,this.ctx.currentTime,.06);},
 fx(n){if(this.ctx&&this.on&&this.ctx.state==='running')this.music[n](this.ctx.currentTime+.01);},
 hold(p){if(this.ctx)p?this.ctx.suspend():this.ctx.resume();},
 toggle(){this.on=!this.on;try{localStorage.setItem('ajRecapSound',this.on?'on':'off');}catch(e){}this.volume();},
 stop(){clearInterval(this.timer);if(this.ctx){this.master.gain.setTargetAtTime(0,this.ctx.currentTime,.08);setTimeout(()=>{if(!playing)this.ctx.suspend();},450);}}
};

/* ---------- markup ---------- */
const launch=document.createElement('button');launch.className='blbtn recap-new';launch.innerHTML='<span class="nav-ico">'+icon('plane')+'</span><span class="nav-label">RECAP</span>';launch.title='Your pilot year in review';launch.setAttribute('aria-label','Yearly recap');
document.querySelector('.blbar')?.appendChild(launch);
const ov=document.createElement('div');ov.id='yrOverlay';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Pilot year in review');
ov.innerHTML=`<div class="yr-glow" id="yrGlow"></div><div class="yr-shell" id="yrShell">
<div class="yr-segs" id="yrSegs"></div>
<div class="yr-bar"><button class="yr-btn yr-live" id="yrSound"><span class="yr-eq"><i></i><i></i><i></i></span><span id="yrSoundLabel">Music on</span></button><button class="yr-btn" id="yrPause" aria-label="Pause">${icon('pause')}</button><span class="yr-space"></span><button class="yr-btn" id="yrClose" aria-label="Close recap">${icon('close')}</button></div>
<div class="yr-stage" id="yrStage"><div id="yrCards"></div>
 <div class="yr-pick" id="yrPicker"><div class="yr-ph" style="background-image:url('${ASSETS}photo-24.webp')"></div><div class="yr-shade"></div><div class="yr-lion"><img src="${ASSETS}lion.svg" alt="Abel Jets"></div><div class="yr-tab"><i></i><span>Year in review</span></div>${AJ_LOGO}
 <div class="in"><div><h2>Your year.<br>Your skies.</h2><p>The Godfather Room presents your flights, routes and stories.</p></div>
 <div class="yr-form"><label>Pilot<select id="yrPilot"></select></label><label>Year<select id="yrYear"></select></label><p id="yrStatus" role="status" aria-live="polite"></p><button class="yr-start" id="yrStart">Start my recap</button></div></div></div>
 <div class="yr-wipe" id="yrWipe">${['#811F5E','#C1236B','#E23661','#F36E4D','#FF7E00'].map(c=>'<i style="background:'+c+'"></i>').join('')}</div><canvas class="yr-fx" id="yrFx"></canvas></div>
<div class="yr-bar" id="yrNav"><button class="yr-btn" id="yrPrev">Back</button><button class="yr-btn main" id="yrShare">${icon('share')}<span id="yrShareLabel">Share this card</span></button><button class="yr-btn" id="yrNext">Next</button></div></div>`;
document.body.appendChild(ov);

let cards=[],idx=0,pilot='',year=0,data=[],playing=false,paused=false,holding=false,busy=false,elapsed=0,last=0;
const isOpen=()=>ov.classList.contains('open');

/* ---------- picker ---------- */
function open(){
 ov.classList.add('open');showPicker();
 data=typeof PIREPS!=='undefined'&&Array.isArray(PIREPS)?PIREPS:[];
 const names=[...new Set(data.map(p=>p&&p.pilot).filter(Boolean))].sort((a,b)=>a.localeCompare(b)),start=$('yrStart');
 $('yrStatus').textContent=names.length?'':'Flight data is still loading. Close this and try again in a moment.';
 $('yrPilot').innerHTML=names.map(n=>'<option value="'+esc(n)+'">'+esc(n)+'</option>').join('');
 if(typeof activeFilter!=='undefined'&&names.includes(activeFilter))$('yrPilot').value=activeFilter;
 years();if(!names.length)start.disabled=true;else start.focus({preventScroll:true});
 Object.values(PHOTOS).forEach(p=>{new Image().src=ASSETS+p.src+'.webp';});
}
function years(){
 const ys=[...new Set(data.filter(p=>p.pilot===$('yrPilot').value).map(dateYear).filter(Boolean))].sort((a,b)=>b-a);
 $('yrYear').innerHTML=ys.map(y=>'<option>'+y+'</option>').join('');$('yrStart').disabled=!ys.length;
}
function showPicker(){
 playing=false;sound.stop();cards=[];idx=0;$('yrCards').innerHTML='';$('yrSegs').innerHTML='';$('yrPicker').style.display='block';
 $('yrNav').style.visibility='hidden';$('yrSound').style.visibility=$('yrPause').style.visibility='hidden';
 $('yrGlow').style.backgroundImage='url("'+ASSETS+'photo-24.webp")';layout();
}
function close(){playing=false;sound.stop();ov.classList.remove('open');launch.focus({preventScroll:true});}

/* ---------- year statistics ---------- */
const ELEVATIONS={VNLK:2846,LFLJ:2008,LOWI:581,NZQN:357,SEQM:2400,SKBO:2548,ZUDC:4411,ZULS:3600,UTDD:785,VIDP:237,KDEN:1655};
function elevation(code){
 const ft=typeof AIRPORT_COORDS!=='undefined'&&AIRPORT_COORDS[code]?parseFloat(AIRPORT_COORDS[code].elev):NaN;
 return Number.isFinite(ft)?Math.round(ft*.3048):ELEVATIONS[code]??null;
}
function collect(all){
 const s={all,aps:{},countries:[],fleet:{},routes:{},km:0,mins:0,longest:null,highest:null};const seen=new Set();
 all.forEach(p=>{
  const d=typeof routeDistanceKm==='function'?routeDistanceKm(p):0;s.km+=d;s.mins+=typeof airtimeToMinutes==='function'?airtimeToMinutes(p.airtime):0;
  let f=null;try{f=p.reg&&typeof fleetFor==='function'?fleetFor(p.reg):null;}catch(e){}
  const ac=(f&&(f.model||f.type||f.aircraft))||p.aircraft||'Unknown aircraft';s.fleet[ac]=(s.fleet[ac]||0)+1;
  const key=(p.origin?.icao||'?')+' → '+(p.dest?.icao||'?');s.routes[key]=(s.routes[key]||0)+1;
  if(d>0&&(!s.longest||d>s.longest.km))s.longest={p,km:d};
  [p.origin,p.dest].forEach(a=>{
   if(!a||!a.icao)return;const c=a.icao;(s.aps[c]=s.aps[c]||{name:a.name||c,n:0}).n++;
   const co=a.country||(typeof inferCountryFromICAO==='function'?inferCountryFromICAO(c):'');if(co)seen.add(isoOf(co)||co);
   const m=elevation(c);if(m!==null&&(!s.highest||m>s.highest.m))s.highest={code:c,name:a.name||c,m};
  });
 });
 s.countries=[...seen].sort((a,b)=>countryName(a).localeCompare(countryName(b)));
 s.fleetRank=ranked(s.fleet);s.apRank=Object.entries(s.aps).sort((a,b)=>b[1].n-a[1].n);
 s.points=all.reduce((n,p)=>n+(typeof flightPoints==='function'?flightPoints(p):100),0);
 s.tier=typeof pilotRewardTier==='function'?pilotRewardTier(s.points).label:'PILOT';
 try{s.badges=typeof secretAchievements==='function'?secretAchievements(all,s.km,s.fleet,s.aps,s.routes,s.points):[];}catch(e){s.badges=[];}
 s.story=all.filter(p=>String(p.eval||'').trim()).sort((a,b)=>String(b.eval).length-String(a.eval).length)[0];
 s.recent=[...all].sort((a,b)=>new Date(b._rawTimestamp||b.date||0)-new Date(a._rawTimestamp||a.date||0)).slice(0,7);
 return s;
}

/* ---------- cards ---------- */
const a=(i,cls,html,tag='div')=>`<${tag} class="${cls} a" style="--i:${i}">${html}</${tag}>`;
const count=(n,suffix='')=>'<span data-n="'+Math.round(n)+'">'+num(n)+'</span>'+suffix;
const stat=(v,l)=>'<div><b>'+v+'</b><span>'+l+'</span></div>';
const RULE='<div class="yr-rule"></div>';
const bars=rows=>{const max=rows[0]?.[1]||1;return rows.map(([n,v,label])=>'<div><div class="row"><b>'+esc(n)+'</b><span>'+label+'</span></div><div class="meter"><i style="width:'+Math.max(4,v/max*100)+'%"></i></div></div>').join('');};
const track=pct=>'<div class="yr-track"><div class="line"></div><div class="fill" style="width:'+pct+'%"></div><div class="go" style="width:'+pct+'%">'+JET+'</div></div>';
function card(s,photo,tab,top,bottom,cls=''){
 const p=PHOTOS[photo];
 return `<section class="yr-card ${p.tone} ${cls}" data-photo="${photo}" aria-label="${esc(tab)}"><div class="yr-ph" style="background-image:url('${ASSETS}${p.src}.webp')"></div><div class="yr-shade"></div><div class="yr-arc"></div>
 <div class="yr-lion"><img src="${ASSETS}lion.svg" alt="Abel Jets"></div><div class="yr-tab"><i></i><span>${tab}</span></div>${AJ_LOGO}
 <div class="yr-top">${top}</div><div class="yr-bot">${bottom}</div>
 <div class="yr-year">${year===2026?`<img src="${ASSETS}year-2026.svg" alt="2026">`:year}</div><div class="yr-who">${esc(pilot)}</div>${year===2026?'<div class="yr-insp"><img src="./assets/progress-slogan.png" alt="#2026ProgressTo Inspire"></div>':''}</section>`;
}
function build(s){
 const n=s.all.length,nc=s.countries.length,miles=s.km*.621371,laps=s.km/40075,h=[];
 h.push(card(s,'cover','Year in review',a(0,'yr-l xl','A year<br>well flown,')+RULE+a(2,'yr-l xl','<em>'+esc(pilot).replace(/[_.-]|[a-z](?=[A-Z])/g,'$&<wbr>')+'</em>'),
  a(3,'yr-quote',plural(n,'flight')+' in the logbook.<br>Here is '+year+' from the flight deck.')));
 h.push(card(s,'picture','The big picture',a(0,'yr-num',count(n))+RULE+a(2,'yr-l',(n===1?'Flight':'Flights')+' <small>in '+year+'</small>'),
  a(3,'yr-stats',stat(count(nc),nc===1?'country':'countries')+stat(count(Object.keys(s.aps).length),'airports')+stat(count(s.mins/60,'h'),'in the air'))));
 if(nc)h.push(card(s,'countries','Countries',a(0,'yr-l xl','Your world<br>in flight')+RULE+a(2,'yr-l',plural(nc,'country','countries')+' <small>visited</small>'),
  nc<=12?a(3,'yr-flags',s.countries.map(c=>'<div>'+flag(c)+'<span>'+esc(countryName(c))+'</span></div>').join('')):a(3,'yr-flags wall',s.countries.map(flag).join(''))));
 const top=s.fleetRank[0],options=s.fleetRank.slice(0,3).map(x=>x[0]).sort((x,y)=>x.localeCompare(y)),quiz=options.length>1;
 h.push(card(s,'aircraft','Your aircraft',
  '<div class="before">'+a(0,'yr-l xl','Which one<br>did you fly<br>the most?')+'</div><div class="after">'+a(0,'yr-l','Your go-to <small>aircraft</small>')+RULE+a(1,'yr-l xl',esc(top[0]))+a(2,'yr-sub',plural(top[1],'flight')+', '+Math.round(top[1]/n*100)+'% of your year')+'</div>',
  '<div class="before">'+a(3,'yr-choices',options.map(o=>'<button class="yr-choice" data-ac="'+esc(o)+'"'+(s.fleet[o]===top[1]?' data-ok="1"':'')+'>'+esc(o)+'</button>').join(''))+'</div><div class="after">'+a(2,'yr-rank',bars(s.fleetRank.slice(0,3).map(([k,v])=>[k,v,plural(v,'flight')])))+'</div>','yr-quiz'+(quiz?'':' done')));
 h.push(card(s,'distance','Distance',a(0,'yr-num',count(miles)+'<small>mi</small>')+RULE+a(2,'yr-l',num(s.km)+' km <small>flown</small>'),
  track(Math.max(6,laps%1*100))+a(3,'yr-ends','<span>Lap '+(Math.floor(laps)+1)+'</span><span>Once around Earth</span>')+a(4,'yr-quote',laps>=1?'That is '+laps.toFixed(1)+' times around the Earth.':'That is '+(laps*100).toFixed(laps<.1?1:0)+'% of the way around the Earth.')));
 if(s.highest)h.push(card(s,'high','The high ground',a(0,'yr-num',count(s.highest.m)+'<small>m</small>')+RULE+a(2,'yr-l',esc(shortAirport(s.highest.name))+' <small>('+esc(s.highest.code)+')</small>'),
  a(3,'yr-quote','The highest airport you visited, '+num(s.highest.m/.3048)+' ft above sea level.')));
 const ap=s.apRank[0];
 if(ap)h.push(card(s,'airport','Most visited',a(0,'yr-l','A familiar <small>terminal</small>')+RULE+a(1,'yr-l xl',esc(shortAirport(ap[1].name)))+a(2,'yr-l','<small>('+esc(ap[0])+')</small>'),
  a(3,'yr-rank',bars(s.apRank.slice(0,3).map(([k,v])=>[k+'  '+shortAirport(v.name),v.n,plural(v.n,'visit')])))));
 h.push(card(s,'board','Latest flights',a(0,'yr-l xl','Fresh from<br>the logbook'),
  '<div class="yr-row h"><span>Date</span><span>Flight</span><span>Route</span><span>Time</span></div>'+s.recent.map((p,i)=>{const d=new Date(p._rawTimestamp||p.date||'');return '<div class="yr-row" style="--i:'+(i+1)+'"><span>'+(Number.isNaN(d.getTime())?'--':d.toLocaleDateString('en-GB',{day:'2-digit',month:'short',timeZone:'UTC'}).slice(0,6).toUpperCase())+'</span><span>'+esc(p.flight||'--')+'</span><span>'+esc(p.origin?.icao||'--')+' → '+esc(p.dest?.icao||'--')+'</span><span>'+esc(p.airtime||'--')+'</span></div>';}).join('')));
 if(s.longest){const p=s.longest.p,line=x=>esc(shortAirport(x.name))+' <small>('+esc(x.icao)+')</small>';
  h.push(card(s,'longest','Longest flight',a(0,'yr-l',line(p.origin))+RULE+a(2,'yr-l',line(p.dest)),
   track(100)+a(3,'yr-stats',stat(num(s.longest.km*.621371)+' mi','distance')+stat(esc(p.airtime||'--'),'flight time')+stat(esc(p.flight||'--'),'flight'))));}
 if(s.story)h.push(card(s,'story','Pilot report',a(0,'yr-l xl','One for<br>the logbook')+RULE+a(2,'yr-l',esc(s.story.flight||'')+' <small>'+esc(s.story.origin?.icao||'')+' → '+esc(s.story.dest?.icao||'')+'</small>'),
  a(3,'yr-quote','“'+esc(clip(s.story.eval,240))+'”')));
 const won=s.badges.filter(b=>b.ok);
 h.push(card(s,'points','Recognition',a(0,'yr-num',count(s.points))+RULE+a(2,'yr-l','Points <small>'+esc(s.tier)+'</small>'),
  a(3,'yr-quote',won.length?plural(won.length,'achievement')+' unlocked':'Keep flying to unlock your first achievement.')+(won.length?a(4,'yr-badges',won.slice(0,4).map(b=>'<div>'+esc(b.name)+'<span>'+esc(b.desc||'')+'</span></div>').join('')):'')));
 h.push(card(s,'finale','The Godfather Room',a(0,'yr-l xl','That was<br>your '+year)+RULE+a(2,'yr-l','See you <small>in '+(year+1)+'</small>'),
  a(3,'yr-stats',stat(count(n),n===1?'flight':'flights')+stat(count(nc),nc===1?'country':'countries')+stat(count(s.mins/60,'h'),'in the air')+stat(count(miles),'miles flown')+stat(esc(top[0]),'favourite aircraft')+stat(ap?esc(ap[0]):'--','home terminal'))));
 return h;
}

/* ---------- layout ---------- */
function layout(){
 const shell=$('yrShell'),cs=getComputedStyle(shell),chrome=4+40+40+8*3;
 const availW=shell.clientWidth-parseFloat(cs.paddingLeft)*2,availH=shell.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom)-chrome;
 const w=Math.floor(Math.min(availW,availH*9/16));if(w<=0)return;
 const st=$('yrStage');st.style.width=w+'px';st.style.height=Math.round(w*16/9)+'px';st.style.setProperty('--u',w/1080+'px');shell.style.setProperty('--w',Math.max(w,Math.min(availW,340))+'px');
 cards.forEach(c=>fit(c,w/1080));
}
// Shrink a text zone until it stays inside its part of the photo and nothing runs past the edge.
function fit(c,u){
 const p=PHOTOS[c.dataset.photo];
 [['.yr-top',p.top-196],['.yr-bot',1608-p.bottom]].forEach(([sel,max])=>{
  const z=c.querySelector(sel);let k=1;
  const over=()=>z.scrollHeight>max*u+1||[z,...z.querySelectorAll('.yr-num,.yr-l,.yr-stats b,.yr-row span,.yr-choice')].some(e=>e.scrollWidth>e.clientWidth+1&&e.clientWidth>0);
  z.style.setProperty('--k',1);while(k>.5&&over()){k-=.04;z.style.setProperty('--k',k.toFixed(2));}
 });
}

/* ---------- playback ---------- */
function make(){
 pilot=$('yrPilot').value;year=Number($('yrYear').value);
 const all=data.filter(p=>p.pilot===pilot&&dateYear(p)===year);
 if(!all.length){$('yrStatus').textContent='No flights found for this pilot and year.';return;}
 const html=build(collect(all));
 $('yrCards').innerHTML=html.join('');cards=[...$('yrCards').children];$('yrSegs').innerHTML=html.map(()=>'<i><b></b></i>').join('');
 $('yrNav').style.visibility=$('yrSound').style.visibility=$('yrPause').style.visibility='visible';
 idx=0;playing=true;setPaused(false);sound.start();soundUi();layout();
 document.fonts?.ready.then(()=>{if(cards.length)layout();});
 wipe(()=>{$('yrPicker').style.display='none';show(0);});
 last=performance.now();cancelAnimationFrame(loopId);loopId=requestAnimationFrame(loop);
}
let loopId=0,wipeId=0,party=0;
function loop(t){
 if(!playing||!isOpen())return;
 const dt=Math.min(.1,(t-last)/1000);last=t;
 if(!paused&&!holding&&!busy&&!document.hidden){
  elapsed+=dt;
  const c=cards[idx],guess=c&&c.classList.contains('yr-quiz')&&!c.classList.contains('done');
  if(!REDUCED){if(guess&&elapsed>CARD_SECONDS)reveal(c,null);else if(!guess&&elapsed>=CARD_SECONDS&&idx<cards.length-1)go(idx+1);}
 }
 paintSegs();loopId=requestAnimationFrame(loop);
}
function paintSegs(){[...$('yrSegs').children].forEach((s,i)=>{s.firstChild.style.width=(i<idx||(i===idx&&(REDUCED||idx===cards.length-1))?100:i>idx?0:Math.min(100,elapsed/CARD_SECONDS*100))+'%';});}
function wipe(mid){
 clearTimeout(wipeId);if(REDUCED){mid();return;}
 const w=$('yrWipe');w.classList.remove('go');void w.offsetWidth;w.classList.add('go');sound.fx('whoosh');wipeId=setTimeout(mid,330);
}
function show(n){
 party++;
 cards.forEach((c,i)=>c.classList.toggle('on',i===n));
 const c=cards[n];$('yrGlow').style.backgroundImage='url("'+ASSETS+PHOTOS[c.dataset.photo].src+'.webp")';
 if(!REDUCED)countUp(c);if(n===cards.length-1){confetti();sound.fx('win');}
}
function go(n){
 if(!cards.length||n<0||n>=cards.length||n===idx)return;
 idx=n;elapsed=0;nav();wipe(()=>show(idx));
}
function nav(){$('yrPrev').disabled=idx===0;$('yrNext').textContent=idx===cards.length-1?'Done':'Next';}
function next(){idx===cards.length-1?close():go(idx+1);}
function setPaused(p){paused=p;ov.classList.toggle('paused',p);$('yrPause').innerHTML=icon(p?'play':'pause');$('yrPause').setAttribute('aria-label',p?'Play':'Pause');sound.hold(p);soundUi();nav();}
function soundUi(){const b=$('yrSound');b.classList.toggle('play',sound.on&&!paused);$('yrSoundLabel').textContent=sound.on?'Music on':'Music off';b.setAttribute('aria-pressed',sound.on);}
function countUp(c){
 c.querySelectorAll('[data-n]').forEach(el=>{
  const n=+el.dataset.n,t0=performance.now()+450;
  (function step(t){if(!c.classList.contains('on')||!el.isConnected){el.textContent=num(n);return;}const p=Math.min(1,Math.max(0,(t-t0)/1300));el.textContent=num(n*(1-(1-p)**4));if(p<1)requestAnimationFrame(step);})(performance.now());
 });
}
function reveal(c,choice){
 if(c.classList.contains('done'))return;
 c.classList.add('done');elapsed=0;fit(c,$('yrStage').clientWidth/1080);
 if(choice){const ok=!!choice.dataset.ok;if(ok)c.querySelector('.after .xl').textContent=choice.dataset.ac;c.querySelector('.after .yr-l').innerHTML=ok?'Nailed it! <small>Your go-to</small>':'Not quite! <small>It was the</small>';fit(c,$('yrStage').clientWidth/1080);if(ok){confetti();sound.fx('win');}}
}
function confetti(){
 if(REDUCED)return;const cv=$('yrFx'),g=cv.getContext('2d'),W=cv.width=cv.clientWidth,H=cv.height=cv.clientHeight,cols=['#C1236B','#E23661','#F36E4D','#FF7E00','#fff'];
 const ps=Array.from({length:90},(_,i)=>({x:Math.random()*W,y:-Math.random()*H*.5,v:H*(.25+Math.random()*.3),r:Math.random()*6,s:W*(.008+Math.random()*.012),c:cols[i%5]})),t0=performance.now(),id=++party;let p=t0;
 (function f(t){const dt=Math.min(.05,Math.max(0,(t-p)/1000));p=t;g.clearRect(0,0,W,H);if(t-t0>5500||id!==party||!isOpen())return;ps.forEach(q=>{q.y+=q.v*dt;q.r+=dt*5;g.save();g.translate(q.x+Math.sin(q.r)*W*.02,q.y);g.rotate(q.r);g.fillStyle=q.c;g.fillRect(-q.s/2,-q.s/4,q.s,q.s/2);g.restore();});requestAnimationFrame(f);})(t0);
}

/* ---------- share: exports the current card as a 1080x1920 image ---------- */
async function share(){
 if(!cards.length||busy)return;const label=$('yrShareLabel'),b=$('yrShare');busy=true;b.disabled=true;label.textContent='Preparing…';let box=null,done='Share this card';
 try{
  if(!window.html2canvas)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';s.onload=ok;s.onerror=()=>no(Error('the export tool did not load'));document.head.appendChild(s);});
  const src=cards[idx];if(src.classList.contains('yr-quiz'))reveal(src,null);
  await document.fonts?.ready;
  const clone=src.cloneNode(true);clone.classList.remove('on');clone.classList.add('still');clone.querySelectorAll('[data-n]').forEach(e=>{e.textContent=num(+e.dataset.n);});
  box=document.createElement('div');box.className='yr-export';box.style.cssText='position:fixed;left:-12000px;top:0;width:540px;height:960px;overflow:hidden;font-family:'+FONT+',sans-serif;--u:.5px';
  box.appendChild(clone);document.body.appendChild(box);fit(clone,.5);
  await Promise.all([...clone.querySelectorAll('img')].map(i=>i.decode().catch(()=>{})));
  const c=await html2canvas(clone,{scale:2,width:540,height:960,windowWidth:540,windowHeight:960,scrollX:0,scrollY:0,backgroundColor:null,useCORS:true,logging:false});
  const blob=await new Promise(r=>c.toBlob(r,'image/png'));if(!blob)throw Error('image capture failed');
  const file=new File([blob],'pilot-recap-'+year+'-'+(idx+1)+'.png',{type:'image/png'});
  const save=()=>{const url=URL.createObjectURL(blob),l=document.createElement('a');l.href=url;l.download=file.name;l.click();setTimeout(()=>URL.revokeObjectURL(url),1500);done='Image saved';};
  if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:pilot+' · '+year+' Flight Recap'});}catch(e){if(e.name!=='AbortError')save();}}else save();
 }catch(e){console.warn('[Yearly Recap]',e);done='Export failed, try again';}
 finally{box?.remove();busy=false;b.disabled=false;label.textContent=done;setTimeout(()=>{if(!busy)label.textContent='Share this card';},2200);}
}

/* ---------- input ---------- */
let down=null;const stage=$('yrStage');
stage.addEventListener('pointerdown',e=>{if(!playing||e.target.closest('.yr-choice,.yr-pick'))return;down={x:e.clientX,t:performance.now()};holding=true;});
window.addEventListener('pointerup',e=>{
 if(!down)return;const dx=e.clientX-down.x,held=performance.now()-down.t,r=stage.getBoundingClientRect();down=null;holding=false;
 if(Math.abs(dx)>45){go(idx+(dx<0?1:-1));return;}
 if(held<300)go(idx+(e.clientX<r.left+r.width*.3?-1:1));
});
window.addEventListener('pointercancel',()=>{down=null;holding=false;});
stage.addEventListener('click',e=>{const c=e.target.closest('.yr-choice');if(c)reveal(cards[idx],c);});
launch.addEventListener('click',open);$('yrClose').addEventListener('click',close);$('yrPilot').addEventListener('change',years);$('yrStart').addEventListener('click',make);
$('yrPrev').addEventListener('click',()=>go(idx-1));$('yrNext').addEventListener('click',next);$('yrShare').addEventListener('click',share);
$('yrPause').addEventListener('click',()=>setPaused(!paused));$('yrSound').addEventListener('click',()=>{sound.toggle();soundUi();});
document.addEventListener('visibilitychange',()=>{if(playing)sound.hold(document.hidden||paused);});
window.addEventListener('resize',()=>{if(isOpen())layout();});
document.addEventListener('keydown',e=>{
 if(!isOpen())return;if(e.key==='Escape'){close();return;}if(!playing||/^(SELECT|INPUT)$/.test(e.target.tagName))return;
 if(e.key==='ArrowRight')go(idx+1);else if(e.key==='ArrowLeft')go(idx-1);else if(e.key==='m'||e.key==='M'){sound.toggle();soundUi();}else if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();setPaused(!paused);}
});
window.__openPilotYearlyRecap=open;
})();
