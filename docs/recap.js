/* Pilot Year in Review.
   Card sizes below are written for a 416px wide card; every "px" in CARD_CSS is scaled by --u,
   so cards look the same on a phone, on desktop and in the exported image. */
(()=>{'use strict';
const ASSETS='./assets/recap/';
const BPM=112,BAR=240/BPM,DESIGN_W=416;
const REDUCED=matchMedia('(prefers-reduced-motion:reduce)').matches;
// Eina is the brand typeface. It is licensed, so it is used where installed; Plus Jakarta Sans is the closest free match.
const FONT='"Eina 01","Eina01","Eina 03","Eina03","Eina","Plus Jakarta Sans",sans-serif',MONO='"JetBrains Mono",monospace';

const SHELL_CSS=`
@font-face{font-family:"Twemoji Country Flags";src:url("./assets/TwemojiCountryFlags.woff2") format("woff2");unicode-range:U+1F1E6-1F1FF}
.blbtn.recap-new{position:relative;isolation:isolate;overflow:visible;background:linear-gradient(135deg,rgba(255,190,83,.24),rgba(239,83,112,.22));border-color:rgba(255,190,83,.72);color:#ffe2a5;box-shadow:0 0 18px rgba(255,119,91,.24);font-weight:900}
.blbtn.recap-new:after{content:'NEW';position:absolute;top:-9px;right:-7px;padding:3px 5px;border-radius:5px;background:#ffbd55;color:#351728;font:900 7px ${MONO}}
#yrOverlay,#yrOverlay *,.yr-export *{box-sizing:border-box}
#yrOverlay{position:fixed;inset:0;z-index:10050;display:none;align-items:center;justify-content:center;padding:12px;overflow:hidden;background:radial-gradient(circle at 50% 5%,#713b8a77,transparent 45%),#080712ed;backdrop-filter:blur(18px);color:#fff;font-family:${FONT}}
#yrOverlay.open{display:flex}
.yr-shell{position:relative;width:min(100%,460px);height:min(94dvh,900px);max-height:100%;min-height:0;display:flex;flex-direction:column;gap:9px}
.yr-bar{display:flex;align-items:center;justify-content:space-between;gap:7px}
.yr-title{flex:1;font:700 10px ${MONO};letter-spacing:.12em;color:#f8d9ff}
.yr-btn{display:inline-flex;align-items:center;gap:6px;border:1px solid #ffffff40;background:#ffffff15;color:#fff;border-radius:99px;padding:0 13px;height:36px;font:700 11px ${MONO};cursor:pointer;white-space:nowrap}
.yr-btn svg{width:15px;height:15px}
.yr-btn:hover{background:#ffffff2b}
.yr-btn:focus-visible,.yr-start:focus-visible,.yr-choice:focus-visible{outline:3px solid #ffc76a;outline-offset:2px}
.yr-btn:disabled{opacity:.3;cursor:default}
.yr-btn.on{background:linear-gradient(95deg,#D83064,#BF8E11);border-color:transparent}
.yr-progress{height:3px;background:#ffffff2b;border-radius:9px;overflow:hidden;flex:1}
.yr-progress span{display:block;height:100%;width:0;background:linear-gradient(90deg,#E23661,#FF7E00);transition:width .4s}
#yrCounter{font-size:13px;white-space:nowrap}
.yr-track{position:relative;flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;gap:12px;overflow-y:auto;overscroll-behavior:contain;scroll-snap-type:y mandatory;scrollbar-width:none;border-radius:21px}
.yr-track::-webkit-scrollbar{display:none}
.yr-fx{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:5}
.yr-picker{width:min(100%,390px);margin:auto;padding:28px;border:1px solid #ffffff35;border-radius:22px;background:linear-gradient(145deg,#21153e,#502653 62%,#9d496a);box-shadow:0 30px 100px #0009}
.yr-picker h2{font:800 28px "Unbounded",sans-serif;line-height:1.1;margin:12px 0}
.yr-picker p{font-size:13px;line-height:1.6;color:#ffffffd0;margin:0 0 18px}
.yr-picker p:empty{display:none}
.yr-picker .yr-kick,.yr-picker label{display:block;font:700 11px ${MONO};letter-spacing:.12em;color:#ffffffd0}
.yr-picker label{margin:14px 0 7px}
.yr-picker select{width:100%;padding:13px;border:1px solid #ffffff45;border-radius:10px;background:#241b3e;color:#fff;font:600 16px ${FONT}}
.yr-start{width:100%;margin-top:18px;padding:15px;border:0;border-radius:11px;background:linear-gradient(90deg,#ffc76a,#ff7c91);color:#301b38;font:900 12px ${MONO};letter-spacing:.12em;cursor:pointer}
.yr-start:disabled{opacity:.45}
@media(max-width:600px){#yrOverlay{padding:7px}.yr-shell{height:calc(100dvh - 14px)}}
`;
const CARD_CSS=`
.yr-card{position:relative;isolation:isolate;overflow:hidden;flex:none;scroll-snap-align:start;border-radius:16px;display:flex;flex-direction:column;padding:21px;color:#fff;background:#14243a}
.yr-ph{position:absolute;left:0;top:0;width:100%;height:100%;z-index:-1;background-size:cover;background-position:center}
.yr-lion{position:absolute;right:21px;top:0;width:46px;height:57px;border-radius:0 0 7px 7px;background:linear-gradient(180deg,#D42C65,#811F5E);display:flex;align-items:center;justify-content:center}
.yr-lion img{width:30px;height:32px}
.yr-eyebrow{flex:none;display:flex;align-items:center;height:36px;padding-right:58px;font:700 11px ${MONO};letter-spacing:.16em;color:#b8d9eb}
.yr-head{font-size:43px;line-height:1.04;letter-spacing:-.045em;font-weight:800;margin-top:10px;overflow-wrap:anywhere}
.yr-big{font:900 64px/1.05 "Unbounded",sans-serif;letter-spacing:-.04em;margin-top:10px;white-space:nowrap}
.yr-big small{font:700 17px ${FONT};letter-spacing:0;margin-left:.3em}
.yr-copy{font-size:15px;line-height:1.5;color:#f0f5f9;margin-top:10px}
.yr-low{margin-top:auto;padding-top:14px}
.yr-low>*+*{margin-top:12px}
.yr-foot{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;flex:none;height:44px;margin-top:10px;font:700 10px/1.45 ${MONO};letter-spacing:.08em;color:#d5e3ec}
.yr-pill{display:inline-flex;align-items:center;gap:6px;border:1px solid rgba(255,255,255,.4);background:rgba(2,10,20,.55);padding:8px 12px;border-radius:99px;font:700 11px/1.3 ${MONO};letter-spacing:.05em}
.yr-pill svg{width:14px;height:14px}
.yr-art{display:flex;justify-content:flex-end;color:#d8efff}
.yr-art svg{width:96px;height:96px;stroke-width:1.15}
.yr-kpi,.yr-badges,.yr-final{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.yr-kpi div,.yr-badges>div,.yr-final>div,.yr-panel{min-width:0;padding:11px 13px;border:1px solid rgba(255,255,255,.24);border-radius:13px;background:rgba(2,10,20,.68)}
.yr-kpi strong{display:block;font-size:29px;line-height:1.15}
.yr-kpi div>span,.yr-final div>span{display:block;margin-top:3px;font:700 10px/1.4 ${MONO};letter-spacing:.07em;color:#c7e3f1}
.yr-feature{border-left:3px solid rgba(255,255,255,.7);padding:3px 0 3px 14px;font-size:15px;line-height:1.55;overflow-wrap:anywhere}
.yr-quote{font-size:18px;line-height:1.5;font-weight:600}
.yr-row{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:14px;font-weight:700}
.yr-row span{font:700 11px ${MONO};color:#dbe9f3;white-space:nowrap}
.yr-meter{height:5px;border-radius:3px;background:rgba(255,255,255,.2);margin:6px 0 11px;overflow:hidden}
.yr-meter:last-child{margin-bottom:2px}
.yr-meter i{display:block;height:100%;border-radius:3px;background:linear-gradient(90deg,#E23661,#FF7E00);transform-origin:left}
.yr-flights{padding:9px 13px}
.yr-flights div{display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-top:1px solid rgba(255,255,255,.14);font:700 12px/1.35 ${MONO}}
.yr-flights div:first-child{border:0;font-size:10px;color:#b8d9eb}
.yr-flights span{font-weight:400;white-space:nowrap}
.yr-countries{display:grid;grid-template-columns:1fr 1fr;gap:7px}
.yr-countries div{display:flex;align-items:center;gap:9px;min-width:0;padding:8px 11px;border:1px solid rgba(255,255,255,.26);border-radius:11px;background:rgba(3,12,24,.66);font-size:13px;line-height:1.2;font-weight:700}
.yr-flag{font:400 22px/1.15 "Twemoji Country Flags","Apple Color Emoji","Segoe UI Emoji",sans-serif;flex:none}
.yr-wall{display:flex;flex-wrap:wrap;gap:6px 8px}
.yr-wall .yr-flag{font-size:29px}
.yr-choice{display:block;width:100%;margin-top:9px;padding:14px;border:1px solid rgba(255,255,255,.55);border-radius:13px;background:rgba(2,10,20,.72);color:#fff;font:700 15px/1.25 ${FONT};text-align:left;cursor:pointer}
.yr-choice:hover{background:#811F5E}
.yr-quiz:not(.done) .after,.yr-quiz.done .before{display:none}
.yr-badges b{display:block;font-size:13px;line-height:1.25}
.yr-badges small{display:block;margin-top:4px;font-size:11px;line-height:1.35;color:#dbe9f3}
.yr-badges i{display:block;color:#ffbd55;height:20px;margin-bottom:4px}
.yr-badges svg{width:20px;height:20px}
.yr-total{display:flex;align-items:baseline;gap:11px;margin-top:10px}
.yr-total strong{font:900 72px/1 "Unbounded",sans-serif;letter-spacing:-.07em}
.yr-total>span{font:700 12px ${MONO};letter-spacing:.08em;color:#c7e3f1}
.yr-final b{display:block;font-size:18px;line-height:1.2;overflow-wrap:anywhere}
.yr-final small{display:block;margin-top:4px;font-size:11px;line-height:1.3;color:#e0eaf0}
.yr-final .yr-flag{display:inline;font-size:16px;margin:0 3px 0 0}
.yr-off{font:900 21px "Unbounded",sans-serif;letter-spacing:.02em}
.yr-big{font-size:calc(var(--u)*64*var(--big,1))}
`.replace(/(\d*\.?\d+)px/g,'calc(var(--u)*$1)');
const MOTION_CSS=`
@media(prefers-reduced-motion:no-preference){
.yr-card:not(.still) .a{opacity:0}
.yr-card.live .a{animation:yrRise .65s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(.12s + var(--i,0)*.12s)}
.yr-card.live .yr-ph{animation:yrZoom 9s ease-out both}
.yr-card.live .yr-meter i{animation:yrGrow 1s cubic-bezier(.3,0,.1,1) .6s both}
.yr-card.live .yr-flights div,.yr-card.live .yr-countries div,.yr-card.live .yr-wall .yr-flag{animation:yrRise .4s ease both;animation-delay:calc(.35s + var(--n,0)*.05s)}
.yr-card.live .yr-plane svg{animation:yrTakeoff 1.5s cubic-bezier(.2,.7,.2,1) .4s both}
.yr-card.live .yr-lion{animation:yrDrop .6s cubic-bezier(.2,1.3,.4,1) both}
}
@keyframes yrRise{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:none}}
@keyframes yrZoom{from{transform:scale(1.1)}to{transform:none}}
@keyframes yrGrow{from{transform:scaleX(0)}to{transform:none}}
@keyframes yrDrop{from{transform:translateY(-100%)}to{transform:none}}
@keyframes yrTakeoff{from{opacity:0;transform:translate(-190%,90%) rotate(14deg)}to{opacity:1;transform:none}}
`;
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:SHELL_CSS+CARD_CSS+MOTION_CSS}));

/* ---------- helpers ---------- */
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>Math.round(n).toLocaleString('en-US');
const plural=(n,one,many)=>n+' '+(n===1?one:many||one+'s');
const ranked=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]);
function dateYear(p){const d=new Date(p._rawTimestamp||p.date||'');return Number.isNaN(d.getTime())?null:d.getUTCFullYear();}
const ICONS={
 plane:'<path d="M3 12l18-8-5 16-4-7-9-1z"/>',
 mountain:'<path d="M3 20l7-14 4 8 3-5 4 11z"/>',award:'<circle cx="12" cy="8" r="5"/><path d="M8 12l-1 9 5-2 5 2-1-9"/>',
 sound:'<path d="M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 0 1 0 6M19.500 6.500a8 8 0 0 1 0 11"/>',mute:'<path d="M4 9v6h4l5 4V5L8 9zM17 9.500l5 5M22 9.500l-5 5"/>'
};
const icon=n=>'<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICONS[n]+'</svg>';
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
 on:true,ctx:null,live:false,
 start(level){
  this.live=true;this.level=level;
  try{this.on=localStorage.getItem('ajRecapSound')!=='off';}catch(e){}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  if(!this.ctx){this.ctx=new AC();this.master=this.ctx.createGain();this.master.gain.value=0;this.master.connect(this.ctx.destination);this.music=makeMusic(this.ctx,this.master);}
  this.ctx.resume();this.bar=0;this.next=this.ctx.currentTime+1.1;this.volume();if(this.next)this.music.chime(this.ctx.currentTime+.08);
  clearInterval(this.timer);this.timer=setInterval(()=>this.tick(),90);
 },
 tick(){const c=this.ctx;if(c.state!=='running')return;if(this.next<c.currentTime)this.next=c.currentTime+.05;while(this.next<c.currentTime+.4){this.music.bar(this.bar++,this.next,this.level());this.next+=BAR;}},
 volume(){if(!this.ctx)return;this.master.gain.cancelScheduledValues(this.ctx.currentTime);this.master.gain.setTargetAtTime(this.on?1:0,this.ctx.currentTime,.06);},
 fx(n){if(this.ctx&&this.on&&this.ctx.state==='running')this.music[n](this.ctx.currentTime+.01);},
 hold(p){if(this.ctx)p?this.ctx.suspend():this.ctx.resume();},
 toggle(){this.on=!this.on;try{localStorage.setItem('ajRecapSound',this.on?'on':'off');}catch(e){}this.volume();},
 stop(){this.live=false;clearInterval(this.timer);if(this.ctx){this.master.gain.setTargetAtTime(0,this.ctx.currentTime,.08);setTimeout(()=>{if(!this.live)this.ctx.suspend();},450);}}
};

/* ---------- markup ---------- */
const launch=document.createElement('button');launch.className='blbtn recap-new';launch.innerHTML='<span class="nav-ico">'+icon('plane')+'</span><span class="nav-label">RECAP</span>';launch.title='Your pilot year in review';launch.setAttribute('aria-label','Yearly recap');
document.querySelector('.blbar')?.appendChild(launch);
const ov=document.createElement('div');ov.id='yrOverlay';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Pilot year in review');
ov.innerHTML='<div class="yr-shell"><div class="yr-bar"><span class="yr-title">PILOT YEAR IN REVIEW</span><button class="yr-btn" id="yrSound"></button><button class="yr-btn" id="yrShare">SHARE</button><button class="yr-btn" id="yrClose">CLOSE</button></div>'
 +'<div class="yr-track" id="yrTrack"><div class="yr-picker" id="yrPicker"><div class="yr-kick">THE GODFATHER ROOM PRESENTS</div><h2>Your year.<br>Your skies.</h2><p>A look back at the flights, routes, aircraft and reports that made your year in the virtual skies.</p><p id="yrStatus" role="status" aria-live="polite"></p><label for="yrPilot">SELECT PILOT OR THE WHOLE GROUP</label><select id="yrPilot"></select><label for="yrYear">RECAP YEAR</label><select id="yrYear"></select><button class="yr-start" id="yrStart">GENERATE MY RECAP →</button></div></div>'
 +'<canvas class="yr-fx" id="yrFx"></canvas><div class="yr-bar"><button class="yr-btn" id="yrPrev">← BACK</button><div class="yr-progress"><span id="yrProgress"></span></div><span id="yrCounter">SELECT</span><button class="yr-btn" id="yrNext">NEXT →</button></div></div>';
document.body.appendChild(ov);

let cards=[],idx=0,pilot='',year=0,data=[],playing=false,party=0;
const GROUP='*group*',isGroup=()=>pilot===GROUP,pick=(p,who)=>who===GROUP||p.pilot===who;
const isOpen=()=>ov.classList.contains('open');

/* ---------- picker ---------- */
function open(){
 ov.classList.add('open');playing=false;sound.stop();cards.forEach(c=>c.remove());cards=[];idx=0;$('yrPicker').style.display='block';$('yrTrack').scrollTop=0;nav();
 data=typeof PIREPS!=='undefined'&&Array.isArray(PIREPS)?PIREPS:[];
 const names=[...new Set(data.map(p=>p&&p.pilot).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 $('yrStatus').textContent=names.length?'':'Flight data is still loading. Close this window and try again in a moment.';
 $('yrPilot').innerHTML=(names.length>1?'<option value="'+GROUP+'">Abel Jets (everyone)</option>':'')+names.map(n=>'<option value="'+esc(n)+'">'+esc(AJ.pilotName(n))+'</option>').join('');
 const linked=new URLSearchParams(location.search).get('recap');
 if(linked){if(linked==='all'&&names.length>1)$('yrPilot').value=GROUP;else if(names.includes(linked))$('yrPilot').value=linked;}
 else if(typeof activeFilter!=='undefined'&&names.includes(activeFilter))$('yrPilot').value=activeFilter;
 years();
}
function years(){
 const ys=[...new Set(data.filter(p=>pick(p,$('yrPilot').value)).map(dateYear).filter(Boolean))].sort((a,b)=>b-a);
 $('yrYear').innerHTML=ys.map(y=>'<option>'+y+'</option>').join('');$('yrStart').disabled=!ys.length;
}
function close(){playing=false;party++;sound.stop();ov.classList.remove('open');}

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
  const ac=AJ.typeName((f&&(f.model||f.type||f.aircraft))||p.aircraft)||'Unknown aircraft';s.fleet[ac]=(s.fleet[ac]||0)+1;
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
 s.recent=[...all].sort((a,b)=>new Date(b._rawTimestamp||b.date||0)-new Date(a._rawTimestamp||a.date||0)).slice(0,10);
 return s;
}

/* ---------- cards ---------- */
const a=(i,html,cls='',tag='div')=>'<'+tag+' class="a '+cls+'" style="--i:'+i+'">'+html+'</'+tag+'>';
const count=n=>'<span data-n="'+Math.round(n)+'">'+num(n)+'</span>';
const mi=k=>num(k*.621371)+' mi';
const bars=rows=>{const max=rows[0][1];return '<div class="yr-panel">'+rows.map(([n,v,label])=>'<div class="yr-row"><b>'+esc(n)+'</b><span>'+label+'</span></div><div class="yr-meter"><i style="width:'+Math.max(4,v/max*100)+'%"></i></div>').join('')+'</div>';};
// The tint shares a layer with the photo: html2canvas drops it from shared images when it is a separate one.
const TINT='linear-gradient(180deg,rgba(3,12,24,.66) 0%,rgba(3,12,24,.5) 32%,rgba(3,12,24,.1) 48%,rgba(3,12,24,.5) 64%,rgba(3,12,24,.86) 100%)',TINT_FULL='linear-gradient(180deg,rgba(3,12,24,.66) 0%,rgba(3,12,24,.5) 40%,rgba(3,12,24,.62) 60%,rgba(3,12,24,.86) 100%)';
// Headline goes at the top and details at the bottom, so the aircraft in the photo stays visible between them.
function card(photo,label,high,low,foot,cls=''){
 return '<section class="yr-card '+cls+'" aria-label="'+esc(label)+'"><div class="yr-ph" style="background-image:'+(cls==='full'?TINT_FULL:TINT)+',url(\''+ASSETS+'photo-'+String(photo).padStart(2,'0')+'.webp\')"></div>'
  +'<div class="yr-lion"><img src="'+ASSETS+'lion.svg" alt="Abel Jets"></div>'
  +'<div class="yr-eyebrow">'+label+'</div>'+high+'<div class="yr-low">'+low+'</div>'
  +'<div class="yr-foot"><span>'+foot+'</span></div></section>';
}
function build(s){
 const n=s.all.length,nc=s.countries.length,na=Object.keys(s.aps).length,nf=s.fleetRank.length,miles=s.km*.621371,laps=s.km/40075,top=s.fleetRank[0],ap=s.apRank[0],won=s.badges.filter(b=>b.ok),h=[];
 const name=esc(AJ.pilotName(pilot)).replace(/[_.-]|[a-z](?=[A-Z])/g,'$&<wbr>');
 h.push(card(1,'YOUR YEAR IN THE SKIES',a(0,'A year<br>well flown,<br><em>'+name+'</em>.','yr-head'),
  a(1,icon('plane'),'yr-art yr-plane')+a(2,'Your virtual skies, your routes, your stories. Here is what '+year+' looked like from the flight deck.','yr-copy')+a(3,'<span class="yr-pill">'+icon('plane')+plural(n,'LOGGED FLIGHT','LOGGED FLIGHTS')+'</span>'),'ALL FIGURES FROM<br>LOADED PIREP RECORDS'));
 h.push(card(2,'THE BIG PICTURE',a(0,count(n)+'<small>'+(n===1?'flight':'flights')+'</small>','yr-big')+a(1,'You visited <b>'+plural(nc,'country','countries')+'</b>, flew through <b>'+plural(na,'airport')+'</b> and took control of <b>'+plural(nf,'aircraft type')+'</b>.','yr-copy'),
  a(2,[[count(nc),'COUNTRIES'],[count(nf),'AIRCRAFT TYPES'],[count(na),'AIRPORTS'],[count(s.mins/60)+'h','TIME LOGGED']].map(x=>'<div><strong>'+x[0]+'</strong><span>'+x[1]+'</span></div>').join(''),'yr-kpi'),'YOUR YEAR, COUNTED'));
 if(nc)h.push(card(3,'COUNTRIES ON YOUR ROUTE',a(0,'Your world<br>in flight.','yr-head')+a(1,'You touched down in <b>'+plural(nc,'country','countries')+'</b> this year.','yr-copy'),
  a(2,nc<=10?s.countries.map((c,i)=>'<div style="--n:'+i+'">'+flag(c)+'<span>'+esc(countryName(c))+'</span></div>').join(''):s.countries.map((c,i)=>flag(c).replace('<span ','<span style="--n:'+i+'" ')).join(''),nc<=10?'yr-countries':'yr-panel yr-wall'),'COUNTRY LIST FROM<br>LOGGED AIRPORT DATA'));
 const options=s.fleetRank.slice(0,3).map(x=>x[0]).sort((x,y)=>x.localeCompare(y));
 h.push(card(4,'YOUR GO-TO AIRCRAFT','<div class="before">'+a(0,'Which one did<br>you fly most?','yr-head')+a(1,'Take a guess.','yr-copy')+'</div><div class="after">'+a(0,'You had<br>a type.','yr-head yr-say')+a(1,'<b class="yr-best">'+esc(top[0])+'</b> with '+plural(top[1],'flight')+', '+Math.round(top[1]/n*100)+'% of your year.','yr-copy')+'</div>',
  '<div class="before">'+a(2,options.map(o=>'<button class="yr-choice" data-ac="'+esc(o)+'"'+(s.fleet[o]===top[1]?' data-ok="1"':'')+'>'+esc(o)+'</button>').join(''))+'</div><div class="after">'+a(2,bars(s.fleetRank.slice(0,4).map(([k,v])=>[k,v,plural(v,'flight')])))+'</div>','THE FLEET THAT<br>GOT YOU THERE','yr-quiz'+(options.length>1?'':' done')));
 h.push(card(5,'DISTANCE, DISTANCE, DISTANCE',a(0,count(miles)+'<small>mi</small>','yr-big')+a(1,'About <b>'+num(s.km)+' km</b> of great-circle distance across your logged routes.','yr-copy'),
  a(2,laps>=1?'You have flown <b>'+laps.toFixed(1)+' times</b> around the Earth.':'That is <b>'+(laps*100).toFixed(1)+'%</b> of the way around the Earth.','yr-feature yr-quote'),'ESTIMATED FROM<br>AIRPORT COORDINATES'));
 if(s.highest)h.push(card(6,'THE HIGH GROUND',a(0,'Your highest<br>airport.','yr-head')+a(1,count(s.highest.m)+'<small>m</small>','yr-big'),
  a(2,'<b>'+esc(s.highest.name)+' ('+esc(s.highest.code)+')</b><br>'+num(s.highest.m/.3048)+' ft above sea level.','yr-feature'),'AIRPORT ELEVATION<br>REFERENCE'));
 if(ap)h.push(card(7,'MOST VISITED AIRPORT',a(0,'A familiar<br>terminal.','yr-head')+a(1,'<b>'+esc(ap[1].name)+' ('+esc(ap[0])+')</b><br>'+plural(ap[1].n,'arrival / departure','arrivals / departures'),'yr-feature yr-copy'),
  a(2,'<div><b>LAST '+(s.recent.length>1?s.recent.length+' FLIGHTS':'FLIGHT')+'</b><span>ROUTE · TIME</span></div>'+s.recent.map((p,i)=>'<div style="--n:'+(i+1)+'"><b>'+esc(p.flight||'FLIGHT')+'</b><span>'+esc(p.origin?.icao||'--')+' → '+esc(p.dest?.icao||'--')+' · '+esc(p.airtime||'--')+'</span></div>').join(''),'yr-panel yr-flights'),'YOUR MOST FREQUENTLY<br>VISITED AIRPORT','full'));
 const long=s.longest,longRow=long?'<div class="yr-row"><b>Longest flight</b><span>'+mi(long.km)+'</span></div><div class="yr-row"><b>'+esc(long.p.origin.icao)+' → '+esc(long.p.dest.icao)+'</b><span>'+esc(long.p.airtime||'--')+'</span></div>':'';
 if(s.story||long)h.push(card(8,'THE FLIGHT WITH A STORY',a(0,'One for<br>the logbook.','yr-head')+(s.story?a(1,'<span class="yr-pill">'+esc(s.story.flight||'FLIGHT REPORT')+' · '+esc(s.story.origin?.icao||'')+' → '+esc(s.story.dest?.icao||'')+'</span>','yr-copy'):''),
  (s.story?a(2,'“'+esc(clip(s.story.eval,240))+'”','yr-feature yr-quote'):'')+(longRow?a(3,longRow,'yr-panel'):''),'THE STORIES BEHIND<br>THE NUMBERS'));
 h.push(card(9,'POINTS & RECOGNITION',a(0,count(s.points)+'<small>pts</small>','yr-big')+a(1,'<span class="yr-pill">'+icon('award')+esc(s.tier)+'</span>','yr-copy'),
  a(2,won.length?plural(won.length,'achievement')+' unlocked along the way.':'Keep flying to unlock your first achievement.','yr-copy')+(won.length?a(3,won.slice(0,4).map(b=>'<div><i>'+icon('award')+'</i><b>'+esc(b.name)+'</b><small>'+esc(b.desc||'')+'</small></div>').join(''),'yr-badges'):''),'POINTS USE CURRENT<br>PIREP SCORING RULES'));
 const flags=s.countries.slice(0,14).map(flag).join('')+(nc>14?' +'+(nc-14):'');
 h.push(card(10,'YOUR YEAR, IN NUMBERS',a(0,'That was<br>your year.','yr-head')+a(1,'<strong>'+count(n)+'</strong><span>TOTAL '+(n===1?'FLIGHT':'FLIGHTS')+'</span>','yr-total'),
  a(2,'<div><b>'+(long?mi(long.km):'--')+'</b><span>LONGEST FLIGHT</span><small>'+esc(long?long.p.airtime||'':'No distance data')+'</small></div><div><b>'+count(miles)+' mi</b><span>TOTAL DISTANCE</span><small>'+num(s.km)+' km travelled</small></div><div><b>'+count(nc)+'</b><span>COUNTRIES VISITED</span><small>'+flags+'</small></div><div><b>'+esc(top[0])+'</b><span>MOST USED AIRCRAFT</span><small>'+plural(top[1],'flight')+'</small></div>','yr-final')+a(3,'SEE YOU IN '+(year+1)+'!','yr-off'),'ABEL JETS<br>'+esc(AJ.pilotName(pilot))));
 return h;
}
// First and last name: long names have to fit next to a number.
const shortName=n=>{const w=AJ.pilotName(n).split(/\s+/);return w.length>1?w[0]+' '+w[w.length-1]:w[0];};
function buildGroup(s){
 const n=s.all.length,nc=s.countries.length,na=Object.keys(s.aps).length,miles=s.km*.621371,laps=s.km/40075,top=s.fleetRank[0],hub=s.apRank[0],long=s.longest,h=[];
 const crew={},brands={};
 s.all.forEach(p=>{
  const c=crew[p.pilot]=crew[p.pilot]||{name:p.pilot,n:0,km:0,mins:0,aps:new Set(),types:new Set(),countries:new Set()};
  c.n++;c.km+=routeDistanceKm(p)||0;c.mins+=airtimeToMinutes(p.airtime);c.types.add(AJ.typeName(p.aircraft));[p.origin,p.dest].forEach(x=>{c.aps.add(x.icao);if(x.country)c.countries.add(x.country);});
  if(p.subsidiary)brands[p.subsidiary]=(brands[p.subsidiary]||0)+1;
 });
 const list=Object.values(crew).sort((x,y)=>y.n-x.n),brandRank=ranked(brands);
 h.push(card(1,'OUR YEAR IN THE SKIES',a(0,'A year<br>well flown,<br><em>together</em>.','yr-head'),
  a(1,icon('plane'),'yr-art yr-plane')+a(2,'<b>'+plural(list.length,'pilot')+'</b>, one group. Here is what '+year+' looked like from every Abel Jets flight deck.','yr-copy')+a(3,'<span class="yr-pill">'+icon('plane')+plural(n,'LOGGED FLIGHT','LOGGED FLIGHTS')+'</span>'),'ALL FIGURES FROM<br>LOADED PIREP RECORDS'));
 h.push(card(2,'THE BIG PICTURE',a(0,count(n)+'<small>'+(n===1?'flight':'flights')+'</small>','yr-big')+a(1,'Together we reached <b>'+plural(nc,'country','countries')+'</b> and flew <b>'+plural(s.fleetRank.length,'aircraft type')+'</b>.','yr-copy'),
  a(2,[[count(list.length),'PILOTS'],[count(nc),'COUNTRIES'],[count(na),'AIRPORTS'],[count(s.mins/60)+'h','TIME LOGGED']].map(x=>'<div><strong>'+x[0]+'</strong><span>'+x[1]+'</span></div>').join(''),'yr-kpi'),'OUR YEAR, COUNTED'));
 h.push(card(8,'THE CREW',a(0,'The people<br>up front.','yr-head'),a(1,bars(list.slice(0,6).map(c=>[shortName(c.name),c.n,plural(c.n,'flight')]))),'FLIGHTS PER PILOT'));
 if(nc)h.push(card(3,'COUNTRIES ON OUR ROUTES',a(0,'Our world<br>in flight.','yr-head')+a(1,'We touched down in <b>'+plural(nc,'country','countries')+'</b> this year.','yr-copy'),
  a(2,s.countries.map((c,i)=>flag(c).replace('<span ','<span style="--n:'+i+'" ')).join(''),'yr-panel yr-wall'),'COUNTRY LIST FROM<br>LOGGED AIRPORT DATA'));
 const options=s.fleetRank.slice(0,3).map(x=>x[0]).sort((x,y)=>x.localeCompare(y));
 h.push(card(4,'OUR GO-TO AIRCRAFT','<div class="before">'+a(0,'Which one did<br>we fly most?','yr-head')+a(1,'Take a guess.','yr-copy')+'</div><div class="after">'+a(0,'We had<br>a type.','yr-head yr-say')+a(1,'<b class="yr-best">'+esc(top[0])+'</b> with '+plural(top[1],'flight')+'.','yr-copy')+'</div>',
  '<div class="before">'+a(2,options.map(o=>'<button class="yr-choice" data-ac="'+esc(o)+'"'+(s.fleet[o]===top[1]?' data-ok="1"':'')+'>'+esc(o)+'</button>').join(''))+'</div><div class="after">'+a(2,bars(s.fleetRank.slice(0,5).map(([k,v])=>[k,v,plural(v,'flight')])))+'</div>','THE FLEET THAT<br>GOT US THERE','yr-quiz'+(options.length>1?'':' done')));
 if(brandRank.length)h.push(card(26,'OUR COLOURS',a(0,'Every livery<br>has a story.','yr-head')+a(1,'We flew for <b>'+plural(brandRank.length,'Abel Jets brand')+'</b>.','yr-copy'),a(2,bars(brandRank.slice(0,5).map(([k,v])=>[k,v,plural(v,'flight')]))),'FLIGHTS PER BRAND'));
 h.push(card(5,'DISTANCE, DISTANCE, DISTANCE',a(0,count(miles)+'<small>mi</small>','yr-big')+a(1,'About <b>'+num(s.km)+' km</b> of great-circle distance.','yr-copy'),
  a(2,laps>=1?'Together we flew <b>'+laps.toFixed(1)+' times</b> around the Earth.':'That is <b>'+(laps*100).toFixed(1)+'%</b> of the way around the Earth.','yr-feature yr-quote'),'ESTIMATED FROM<br>AIRPORT COORDINATES'));
 if(long)h.push(card(16,'THE LONG HAUL',a(0,'Our longest<br>flight.','yr-head')+a(1,mi(long.km),'yr-big'),
  a(2,'<b>'+esc(AJ.shortAirport(long.p.origin.name))+' ('+esc(long.p.origin.icao)+')</b><br><b>'+esc(AJ.shortAirport(long.p.dest.name))+' ('+esc(long.p.dest.icao)+')</b><br>'+esc(shortName(long.p.pilot))+', '+esc(AJ.typeName(long.p.aircraft))+', '+esc(long.p.airtime||'--'),'yr-feature'),'LONGEST GREAT-CIRCLE<br>DISTANCE'));
 if(s.highest)h.push(card(6,'THE HIGH GROUND',a(0,'Our highest<br>airport.','yr-head')+a(1,count(s.highest.m)+'<small>m</small>','yr-big'),a(2,'<b>'+esc(s.highest.name)+' ('+esc(s.highest.code)+')</b><br>'+num(s.highest.m/.3048)+' ft above sea level.','yr-feature'),'AIRPORT ELEVATION<br>REFERENCE'));
 if(hub)h.push(card(7,'OUR HOME TERMINAL',a(0,'We kept<br>coming back.','yr-head')+a(1,'<b>'+esc(hub[1].name)+' ('+esc(hub[0])+')</b>','yr-feature yr-copy'),a(2,bars(s.apRank.slice(0,5).map(([k,v])=>[k+'  '+AJ.shortAirport(v.name),v.n,plural(v.n,'visit')]))),'ARRIVALS AND<br>DEPARTURES'));
 if(list.length>1){
  // Every award is a true "best of the group". The six shown are picked so as many pilots as possible get one.
  const reg=list.filter(c=>c.n>=5),flightBy=f=>s.all.reduce((x,y)=>f(y)>f(x)?y:x),of=(p,t)=>[shortName(p.pilot),t],dist=p=>routeDistanceKm(p)||0;
  const real=s.all.filter(p=>dist(p)>5),short=real.length?real.reduce((x,y)=>dist(y)<dist(x)?y:x):null,sorted=[...s.all].sort((x,y)=>new Date(x._rawTimestamp)-new Date(y._rawTimestamp));
  const top1=(f,t,from=list)=>{if(!from.length)return null;const c=[...from].sort((x,y)=>f(y)-f(x))[0];return[shortName(c.name),t(c)];};
  const route=p=>esc(p.origin.icao)+' → '+esc(p.dest.icao);
  const tall=flightBy(p=>Math.max(elevation(p.origin.icao)??-999,elevation(p.dest.icao)??-999));
  const pool=[['Most flights',top1(c=>c.n,c=>plural(c.n,'flight'))],['Long-haul specialist',top1(c=>c.km/c.n,c=>mi(c.km/c.n)+' on average',reg)],['Island hopper',top1(c=>-c.km/c.n,c=>mi(c.km/c.n)+' on average',reg)],
   ['Always something new',top1(c=>c.types.size/c.n,c=>plural(c.types.size,'type')+' in '+plural(c.n,'flight'),reg)],['Closest to the sky',of(tall,num(Math.max(elevation(tall.origin.icao)??0,elevation(tall.dest.icao)??0))+' m airport')],['First out of the gate',of(sorted[0],route(sorted[0]))],
   ['Shortest hop',short&&of(short,route(short)+', '+mi(dist(short)))],['Last to land',of(sorted[n-1],route(sorted[n-1]))],['Longest flight',long&&of(long.p,route(long.p))],['Airport explorer',top1(c=>c.aps.size,c=>plural(c.aps.size,'airport'))],['Fleet collector',top1(c=>c.types.size,c=>plural(c.types.size,'aircraft type'))]].filter(x=>x[1]);
  const w=[],wins={};while(w.length<6&&pool.length){let bi=0;pool.forEach((x,i)=>{if((wins[x[1][0]]||0)<(wins[pool[bi][1][0]]||0))bi=i;});const x=pool.splice(bi,1)[0];w.push(x);wins[x[1][0]]=(wins[x[1][0]]||0)+1;}
  h.push(card(9,'CREW AWARDS',a(0,'And the<br>winners are.','yr-head'),a(1,w.map(([t,[who,why]])=>'<div><i>'+icon('award')+'</i><small>'+t+'</small><b>'+esc(who)+'</b><small>'+why+'</small></div>').join(''),'yr-badges'),'FROM EVERY<br>LOGGED FLIGHT'));
 }
 h.push(card(19,'OUR YEAR, IN NUMBERS',a(0,'That was<br>our year.','yr-head')+a(1,'<strong>'+count(n)+'</strong><span>TOTAL FLIGHTS</span>','yr-total'),
  a(2,'<div><b>'+count(miles)+' mi</b><span>TOTAL DISTANCE</span><small>'+num(s.km)+' km travelled</small></div><div><b>'+count(s.mins/60)+' h</b><span>IN THE AIR</span><small>'+plural(list.length,'pilot')+'</small></div><div><b>'+count(nc)+'</b><span>COUNTRIES VISITED</span><small>'+s.countries.slice(0,14).map(flag).join('')+(nc>14?' +'+(nc-14):'')+'</small></div><div><b>'+esc(top[0])+'</b><span>MOST USED AIRCRAFT</span><small>'+plural(top[1],'flight')+'</small></div>','yr-final')+a(3,'SEE YOU IN '+(year+1)+'!','yr-off'),'ABEL JETS<br>VIRTUAL GROUP'));
 return h;
}
function make(){
 pilot=$('yrPilot').value;year=Number($('yrYear').value);
 const all=data.filter(p=>pick(p,pilot)&&dateYear(p)===year);
 if(!all.length){$('yrStatus').textContent='No flights found for this pilot and year.';return;}
 const track=$('yrTrack');$('yrPicker').style.display='none';track.insertAdjacentHTML('beforeend',(isGroup()?buildGroup:build)(collect(all)).join(''));
 cards=[...track.querySelectorAll('.yr-card')];idx=0;playing=true;sizeCards();track.scrollTop=0;sound.start(()=>idx<1?0:idx<2?1:idx<4?2:3);nav();enter(0);
 document.fonts?.ready.then(()=>{if(cards.length)sizeCards();});
}

/* ---------- layout ---------- */
function sizeCards(){
 const track=$('yrTrack');if(!cards.length)return;
 const w=Math.floor(Math.min(track.clientWidth-4,(track.clientHeight-4)*9/16));if(w<=0)return;
 cards.forEach(c=>{c.style.width=w+'px';c.style.height=Math.floor(w*16/9)+'px';fit(c,w/DESIGN_W);});
 track.scrollTo({top:cards[idx].offsetTop-cards[0].offsetTop,behavior:'auto'});
}
// Long names and full lists shrink a little instead of being cut off.
function fit(c,u){
 let k=1;const set=()=>c.style.setProperty('--u',(u*k).toFixed(4)+'px');set();
 const foot=c.querySelector('.yr-foot');  // offsets ignore running animations, scrollHeight does not
 const over=()=>foot.offsetTop+foot.offsetHeight>c.clientHeight-20*u||[...c.querySelectorAll('.yr-head,.yr-flights div,.yr-final b')].some(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1);
 c.querySelectorAll('.yr-big').forEach(e=>{let b=1;e.style.setProperty('--big',1);while(b>.5&&e.scrollWidth>e.clientWidth+1){b-=.05;e.style.setProperty('--big',b.toFixed(2));}});
 while(k>.6&&over()){k-=.03;set();}
}

/* ---------- playback ---------- */
function enter(n){const c=cards[n];if(!c||c.classList.contains('live'))return;c.classList.add('live');if(!REDUCED)countUp(c);if(n===cards.length-1){confetti();sound.fx('win');}}
function nav(){
 const ok=cards.length>0,end=idx===cards.length-1;$('yrPrev').disabled=!ok||idx===0;$('yrNext').disabled=$('yrShare').disabled=!ok;$('yrNext').textContent=ok&&end?'DONE ✓':'NEXT →';
 $('yrCounter').textContent=ok?(idx+1)+' / '+cards.length:'SELECT';$('yrProgress').style.width=ok?(idx+1)/cards.length*100+'%':'0%';
}
function onScroll(){
 if(!cards.length)return;const t=$('yrTrack').getBoundingClientRect().top;let n=0,best=Infinity;
 cards.forEach((c,i)=>{const d=Math.abs(c.getBoundingClientRect().top-t);if(d<best){best=d;n=i;}});
 if(n!==idx){idx=n;party++;nav();sound.fx('whoosh');}enter(n);
}
function go(n){n=Math.max(0,Math.min(cards.length-1,n));if(cards[n])$('yrTrack').scrollTo({top:cards[n].offsetTop-cards[0].offsetTop,behavior:REDUCED?'auto':'smooth'});}
function next(){idx===cards.length-1?close():go(idx+1);}
function soundUi(){try{sound.on=localStorage.getItem('ajRecapSound')!=='off';}catch(e){}const b=$('yrSound');b.innerHTML=icon(sound.on?'sound':'mute')+(sound.on?'MUSIC ON':'MUSIC OFF');b.classList.toggle('on',sound.on);b.setAttribute('aria-pressed',sound.on);}
function reveal(c,choice){
 if(c.classList.contains('done'))return;c.classList.add('done');
 if(choice){const ok=!!choice.dataset.ok;c.querySelector('.yr-say').innerHTML=ok?'Nailed it!<br>You know you.':'Not quite!<br>It was this one.';if(ok){c.querySelector('.yr-best').textContent=choice.dataset.ac;confetti();sound.fx('win');}}
 fit(c,c.clientWidth/DESIGN_W);
}
function countUp(c){
 c.querySelectorAll('[data-n]').forEach(el=>{
  const n=+el.dataset.n,t0=performance.now()+450;
  (function step(t){if(!el.isConnected){el.textContent=num(n);return;}const p=Math.min(1,Math.max(0,(t-t0)/1300));el.textContent=num(n*(1-(1-p)**4));if(p<1)requestAnimationFrame(step);})(performance.now());
 });
}
function confetti(){
 if(REDUCED)return;const cv=$('yrFx'),g=cv.getContext('2d'),W=cv.width=cv.clientWidth,H=cv.height=cv.clientHeight,cols=['#C1236B','#E23661','#F36E4D','#FF7E00','#fff'];
 const ps=Array.from({length:90},(_,i)=>({x:Math.random()*W,y:-Math.random()*H*.5,v:H*(.25+Math.random()*.3),r:Math.random()*6,s:W*(.008+Math.random()*.012),c:cols[i%5]})),t0=performance.now(),id=++party;let p=t0;
 (function f(t){const dt=Math.min(.05,Math.max(0,(t-p)/1000));p=t;g.clearRect(0,0,W,H);if(t-t0>5500||id!==party||!isOpen())return;ps.forEach(q=>{q.y+=q.v*dt;q.r+=dt*5;g.save();g.translate(q.x+Math.sin(q.r)*W*.02,q.y);g.rotate(q.r);g.fillStyle=q.c;g.fillRect(-q.s/2,-q.s/4,q.s,q.s/2);g.restore();});requestAnimationFrame(f);})(t0);
}

/* ---------- share: exports the current card as a 1080x1920 image ---------- */
async function share(){
 if(!cards.length)return;const b=$('yrShare');b.disabled=true;b.textContent='PREPARING…';let box=null,done='SHARE';
 try{
  if(!window.html2canvas)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';s.onload=ok;s.onerror=()=>no(Error('the export tool did not load'));document.head.appendChild(s);});
  const n=idx,src=cards[n];reveal(src,null);await document.fonts?.ready;
  const clone=src.cloneNode(true);clone.classList.remove('live');clone.classList.add('still');clone.querySelectorAll('[data-n]').forEach(e=>{e.textContent=num(+e.dataset.n);});
  clone.style.width='540px';clone.style.height='960px';clone.style.borderRadius='0';
  box=document.createElement('div');box.className='yr-export';box.style.cssText='position:fixed;left:-12000px;top:0;width:540px;height:960px;overflow:hidden';box.style.fontFamily=FONT;
  box.appendChild(clone);document.body.appendChild(box);fit(clone,540/DESIGN_W);
  await Promise.all([...clone.querySelectorAll('img')].map(i=>i.decode().catch(()=>{})));
  const c=await html2canvas(clone,{scale:2,width:540,height:960,windowWidth:540,windowHeight:960,scrollX:0,scrollY:0,backgroundColor:null,useCORS:true,logging:false});
  const blob=await new Promise(r=>c.toBlob(r,'image/png'));if(!blob)throw Error('image capture failed');
  const file=new File([blob],(isGroup()?'abel-jets-recap-':'pilot-recap-')+year+'-'+(n+1)+'.png',{type:'image/png'});
  const save=()=>{const url=URL.createObjectURL(blob),l=document.createElement('a');l.href=url;l.download=file.name;l.click();setTimeout(()=>URL.revokeObjectURL(url),1500);done='SAVED ✓';};
  if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:(isGroup()?'Abel Jets':AJ.pilotName(pilot))+' · '+year+' Flight Recap'});}catch(e){if(e.name!=='AbortError')save();}}else save();
 }catch(e){console.warn('[Yearly Recap]',e);done='TRY AGAIN';}
 finally{box?.remove();b.disabled=false;b.textContent=done;setTimeout(()=>{if(!b.disabled)b.textContent='SHARE';},1800);}
}

/* ---------- input ---------- */
soundUi();
launch.addEventListener('click',open);$('yrClose').addEventListener('click',close);ov.addEventListener('click',e=>{if(e.target===ov)close();});
$('yrPilot').addEventListener('change',years);$('yrStart').addEventListener('click',make);$('yrTrack').addEventListener('scroll',onScroll,{passive:true});
$('yrTrack').addEventListener('click',e=>{const c=e.target.closest('.yr-choice');if(c)reveal(c.closest('.yr-card'),c);});
$('yrPrev').addEventListener('click',()=>go(idx-1));$('yrNext').addEventListener('click',next);$('yrShare').addEventListener('click',share);
$('yrSound').addEventListener('click',()=>{sound.toggle();soundUi();});
document.addEventListener('visibilitychange',()=>{if(playing)sound.hold(document.hidden);});
window.addEventListener('resize',()=>{if(isOpen())sizeCards();});
document.addEventListener('keydown',e=>{
 if(!isOpen())return;if(e.key==='Escape'){close();return;}if(!cards.length)return;
 if(e.key==='ArrowRight'||e.key==='ArrowDown'){e.preventDefault();go(idx+1);}else if(e.key==='ArrowLeft'||e.key==='ArrowUp'){e.preventDefault();go(idx-1);}
});
window.__openPilotYearlyRecap=open;
window.AJMusic={start:l=>sound.start(l),stop:()=>sound.stop(),hold:p=>sound.hold(p),isOn:()=>sound.on,toggle(){sound.toggle();soundUi();}};
// ?recap=all or ?recap=<pilot> opens the start screen as soon as flight data is in.
if(new URLSearchParams(location.search).has('recap')){const t=setInterval(()=>{if(typeof _dbgFallback!=='undefined'&&!_dbgFallback){clearInterval(t);open();}},400);}
})();
