/* The show: opening, safety briefing on a tablet, and closing. Each starts only when the control panel says so. */
(()=>{'use strict';
const $=id=>document.getElementById(id),{esc,span}=IFE,full=$('full'),pad=$('pad'),film=$('sFilm').querySelector('video');
let kind='',run=0,player=null,cue=(IFE.state.cue||{}).at||0;
const tell=note=>IFELink.report({show:kind,note:note||''});
const at=(ms,f)=>{const mine=run;IFE.after(ms,()=>{if(mine===run)f();});};   // forgotten once something else starts
const scene=id=>document.querySelectorAll('.scene').forEach(e=>e.classList.toggle('on',e.id===id));

/* ---------- opening and closing ---------- */
function curtain(open){full.classList.remove('shut','open');full.offsetWidth;full.classList.add(open?'open':'shut');}
function uncover(){scene('');curtain(true);at(1300,()=>{full.classList.remove('open');kind='';tell();});}
const crew=()=>[IFE.state.captain,...IfeScreen.mates().map(m=>m.name)].map(n=>String(n||'').trim()).filter((n,i,a)=>n&&a.findIndex(x=>x.toLowerCase()===n.toLowerCase())===i).slice(0,10);
const names=t=>{const c=crew();return c.length?'<div class="names"><small>'+t+'</small><p>'+c.map((n,i)=>'<b style="--i:'+i+'">'+esc(n)+'</b>').join('')+'</p></div>':'';};
const route=f=>'<div class="route"><div><b>'+esc(f.fromCode)+'</b><small>'+esc(f.from.city)+'</small></div><svg viewBox="0 0 900 170"><path class="under" d="M20 140Q450 -60 880 140"/><path class="way" pathLength="100" d="M20 140Q450 -60 880 140"/><g class="jet"><path transform="rotate(90) translate(-32 -32)" d="M32 2l4 9v14l23 15v6L36 39l-1 12 7 6v4l-10-3-10 3v-4l7-6-1-12L5 46v-6l23-15V11z"/></g></svg><div><b>'+esc(f.toCode)+'</b><small>'+esc(f.to.city)+'</small></div></div>';
const flight=()=>IfeScreen.me&&IfeScreen.me.from&&IfeScreen.me.to?IfeScreen.me:IfeScreen.flown;
function opening(){
 curtain(false);at(950,logo);
}
// Logo film, then route and crew, again and again until it is taken away. The flight is read afresh each time.
function logo(){
 scene('sFilm');film.currentTime=0;$('sFilm').classList.remove('still');const p=film.play();if(p)p.catch(()=>$('sFilm').classList.add('still'));
 at(4650,()=>{const f=IfeScreen.me&&IfeScreen.me.from&&IfeScreen.me.to?IfeScreen.me:null;$('sFlight').innerHTML='<h2>'+(f?esc([f.callsign,AJ.typeName(f.type)].filter(Boolean).join(', ')):'Abel Jets')+'</h2>'+(f?route(f):'<h1>Welcome aboard</h1>')+names('Your crew today');scene('sFlight');});
 at(24650,logo);
}
function closing(){
 const f=flight(),m=IfeScreen.blockMinutes(),l=IfeScreen.landing,x=f?[['Flight',f.callsign],['Aircraft',AJ.typeName(f.type)||f.type],['Block time',m?span(m):''],['Distance',Math.round(IFE.km(f.from,f.to)).toLocaleString('en-US')+' km'],['Landing',l?'-'+l.fpm+' fpm':'']].filter(y=>y[1]):[];curtain(false);
 at(950,()=>{$('sCredits').innerHTML='<h1>Thank you for flying with us</h1>'+(f?route(f):'')+(x.length?'<div class="stats">'+x.map(y=>'<div><small>'+y[0]+'</small><b>'+esc(y[1])+'</b></div>').join('')+'</div>':'')+names('Flown by');scene('sCredits');});
 at(12500,()=>{$('sBye').querySelector('canvas').getContext('2d').drawImage($('qr'),0,0);scene('sBye');});   // stays until it is taken away
}

/* ---------- the tablet ---------- */
const youtube=u=>(String(u).match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/)||[])[1]||'';
let api=null;
const loadApi=()=>api=api||new Promise((ok,no)=>{if(window.YT&&YT.Player)return ok();window.onYouTubeIframeAPIReady=ok;const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>{api=null;s.remove();no(Error('YouTube could not be reached.'));};document.head.append(s);IFE.after(15000,()=>{if(!window.YT||!YT.Player){api=null;no(Error('YouTube did not answer.'));}});});
const WHY={2:'The video link is not valid.',5:'YouTube could not play this video here.',100:'The video was removed or is private.',101:'The owner does not allow this video outside YouTube.',150:'The owner does not allow this video outside YouTube.',153:'YouTube refused to play the video in this browser.'};
function kill(){const p=player;player=null;if(p)try{p.stop();}catch(e){}$('player').innerHTML='';}
function putAway(note){pad.classList.remove('in','ready');document.documentElement.classList.remove('padded');const mine=run;IFE.after(900,()=>{if(mine===run)kill();});kind='';tell(note);}
function safety(){
 const url=IFE.state.video,id=youtube(url),direct=/^https:\/\/\S+\.(mp4|webm)(\?\S*)?$/i.test(url),mine=run;kill();
 pad.classList.remove('ready');pad.classList.toggle('corner',IFE.state.pad==='corner');document.documentElement.classList.add('padded');pad.offsetWidth;pad.classList.add('in');
 if(IFE.preview){if(!IFELink.live)at(6000,()=>putAway(''));return;}   // the video itself plays in OBS only
 let started=false;const here=()=>mine===run,on=()=>{if(!here()||started)return;started=true;IFE.after(500,()=>{if(here())pad.classList.add('ready');});tell('');},end=()=>{if(here())putAway('');},fail=t=>{if(here()&&kind)putAway(t);};
 at(60000,()=>{if(!started)fail('The video did not start.');});
 if(direct){
  const v=document.createElement('video');v.src=url;v.playsInline=true;v.volume=IFE.state.volume/100;v.onplaying=on;v.onended=end;v.onerror=()=>fail('The video file could not be played.');$('player').append(v);
  player={stop(){v.pause();v.removeAttribute('src');v.load();},volume(n){v.volume=n/100;}};
  at(1300,()=>v.play().catch(()=>{if(!here())return;v.muted=true;v.play().catch(()=>{});tell('Playing without sound: this browser blocks it.');}));return;
 }
 if(!id){at(1500,()=>fail('Paste a YouTube link, or a link to an MP4 or WebM file.'));return;}
 loadApi().then(()=>{
  if(!here())return;const e=document.createElement('div');$('player').append(e);let silent=false;
  const p=new YT.Player(e,{width:'100%',height:'100%',videoId:id,playerVars:{autoplay:0,controls:0,disablekb:1,fs:0,iv_load_policy:3,rel:0,playsinline:1,origin:location.origin},events:{
   onReady(){if(!here())return;p.setVolume(IFE.state.volume);p.unMute();at(700,()=>p.playVideo());
    at(7000,()=>{if(!started){pad.classList.add('ready');if(p.getPlayerState()===-1||p.getPlayerState()===5){silent=true;p.mute();p.playVideo();}}});},   // the browser may only allow it without sound
   onStateChange(s){if(s.data===1){on();if(silent&&here())tell('Playing without sound: this browser blocks it.');}else if(s.data===0)end();},
   onError(s){fail(WHY[s.data]||'YouTube could not play this video.');}}});
  player={stop(){p.destroy();},volume(n){if(p.setVolume)p.setVolume(n);}};
 },e=>fail(e.message));
}

/* ---------- cues from the control panel ---------- */
function stop(){
 if(kind==='safety')putAway('');
 else if(kind)uncover();
}
function start(k){
 if(k===kind)return;run++;
 if(!k){stop();return;}
 pad.classList.remove('in','ready');document.documentElement.classList.remove('padded');kill();
 if(kind&&kind!=='safety'){scene('');full.classList.remove('shut','open');}
 kind=k;tell();({opening,closing,safety})[k]();
}
let volume=IFE.state.volume;
IFE.on(s=>{
 if(s.volume!==volume){volume=s.volume;if(player)player.volume(volume);}
 if(IFE.preview&&IFELink.live)return;const c=s.cue;if(!c||c.at===cue)return;cue=c.at;if(Math.abs(Date.now()-c.at)<90000&&['','opening','safety','closing'].includes(c.kind))start(c.kind);   // an old cue must not go off when OBS starts
});
if(IFE.preview){let was='';IFE.every(300,()=>{const l=IFELink.live;if(!l)return;const k=l.show||'';if(k!==was){was=k;start(k);}});}   // the preview follows OBS
window.IfeShow={get kind(){return kind;}};
})();
