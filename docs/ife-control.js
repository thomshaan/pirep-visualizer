/* Control panel for the in-flight entertainment screen: works as an OBS dock, in a browser tab, or on a phone (as a pager). */
(()=>{'use strict';
const $=id=>document.getElementById(id),{esc,span,level}=IFE,base=location.origin+location.pathname.replace(/[^/]*$/,'');
let pilots=[],me=null,ok=false,ours=new Map(),rung={},audio=null;
const address=k=>base+(k==='control'?'ife-control.html':'ife.html')+'#r='+IFELink.room;
const S=()=>IFE.state,mates=()=>S().team,change=(id,c)=>IFE.set({team:mates().map(m=>m.id===id?{...m,...c}:m)});

/* ---------- chime: three soft notes ---------- */
function wake(){try{audio=audio||new AudioContext();if(audio.state==='suspended')audio.resume();}catch(e){}}
document.addEventListener('pointerdown',wake);document.addEventListener('keydown',wake);
function chime(){wake();if(!audio)return;[659,523,784].forEach((f,i)=>{const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.42;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.4,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+1.5);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+1.6);});if(navigator.vibrate)navigator.vibrate([200,100,200]);}
let lock=null;async function stayAwake(){try{if(S().away&&!lock&&navigator.wakeLock){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>{lock=null;});}else if(!S().away&&lock)lock.release();}catch(e){}}

/* ---------- status ---------- */
function status(){
 const e=$('status'),c=S().callsign,a=S().away,late=a&&Date.now()>=a.until,soon=me&&me.toDescent!==null&&me.toDescent<=5&&me.left>120;let t,x='',k='';
 if(late){k='call';t='Time to go back';x='Press "I\'m back" when you are in the cockpit.';}
 else if(soon&&a){k='call';t='Descent in about '+Math.max(1,Math.round(me.toDescent))+' min';x='Go back to the cockpit.';}
 else if(!c)t='Enter your callsign';
 else if(!ok&&!me)t='Connecting to VATSIM…';
 else if(!me){t=c.toUpperCase()+' is not on VATSIM';x='The screen shows "Boarding soon" until you connect.';}
 else{k='good';t=(me.fromCode||'No plan')+' to '+(me.toCode||'unknown')+(me.ground?', on the ground':', '+level(me));x=me.minutes!==null?'About '+span(me.minutes)+' to go'+(me.toDescent!==null?', descent in about '+span(me.toDescent):'')+'.':'';if(me.toCode&&!me.to)x='The destination '+me.toCode+' is not in the airport list, so some screens stay hidden.';}
 e.className=k;const h='<b>'+esc(t)+'</b>'+esc(x);if(e.dataset.h!==h){e.dataset.h=h;e.innerHTML=h;}
 const left=a?Math.max(0,Math.ceil((a.until-Date.now())/1000)):0;$('away').textContent=a?(left?Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):'0:00'):'';
 if(!S().chime)return;
 const ring=(key,every)=>{if(!rung[key]||every&&Date.now()-rung[key]>every){rung[key]=Date.now();chime();}};
 if(late)ring('late'+a.start,45000);if(soon&&me)ring('descent'+me.callsign+me.logon,a?60000:0);
}

/* ---------- opening, safety briefing, closing: asked twice, so a stray click starts nothing ---------- */
const CUES={opening:['Opening','Logo film, route and crew, then your simulator. About 14 seconds.'],safety:['Safety briefing','Your video on a tablet. It slides away when the video ends.'],closing:['Closing','Thank you, flight summary, crew and the SociaBuzz code. Stays until you take it away.']};
let asking='',asked=0,sentCue=null,cueKey='';
const alive=()=>Date.now()-IFELink.seen.when<50000;
function cues(){
 const n=IFELink.seen,on=alive()&&CUES[n.show]?n.show:'',waiting=sentCue&&Date.now()-sentCue.when<12000&&!(n.at>=sentCue.at);
 if(asking&&Date.now()-asked>8000)asking='';
 const k=[on,asking].join();if(k!==cueKey){cueKey=k;
  $('cues').innerHTML=Object.entries(CUES).map(([c,[t,d]])=>'<div class="cue"><div><b>'+t+'</b>'+d+'</div>'+(on===c?'<button data-stop>'+(c==='safety'?'Stop':'Take it away')+'</button>':'<button data-cue="'+c+'">Start…</button>')+'</div>').join('');
  $('sure').hidden=!asking;if(asking)$('sure').querySelector('b').textContent='Start "'+CUES[asking][0]+'" on your stream?'+(on?' It replaces "'+CUES[on][0]+'".':'');}
 const t=waiting?'Sending to OBS…':on?'"'+CUES[on][0]+'" is on your stream now.'+(n.note?' '+n.note:''):sentCue&&!(n.at>=sentCue.at)?'OBS has not answered. Is the Browser source open?':alive()?n.note||'':'The screen in OBS is not connected, so nothing would show yet.';
 if($('cueNote').textContent!==t)$('cueNote').textContent=t;
}
function cue(kind){IFE.set({cue:{at:Date.now(),kind}});sentCue={at:IFE.state.at,when:Date.now()};cues();}
function held(){const s=S(),who=s.spot&&mates().find(m=>m.id===s.spot),t=who?who.name+' is staying on screen, so the screens do not change.':s.pin?(IFE.SCREENS.find(x=>x[0]===s.pin)||['',''])[1]+' is set to stay on, so the screens do not change.':'';$('hold').hidden=!t;$('hold').querySelector('span').textContent=t;}

/* ---------- is OBS listening? ---------- */
function linked(){
 const e=$('link'),n=IFELink.seen,alive=Date.now()-n.when<50000;let t;
 if(alive)t=n.at>=S().at?'Connected. The screen shows your latest change.':'Connected. Sending your change…';else if(n.when)t='The screen has gone quiet. Is OBS open?';else t=IFELink.online?'Waiting for the screen in OBS.':'Connecting…';
 e.className=alive?'good':'';if(e.textContent!==t)e.textContent=t;
}
IFELink.on(linked);IFELink.on(cues);setInterval(linked,1000);setInterval(cues,500);

/* ---------- lists ---------- */
function draw(){
 const s=S();for(const k of['callsign','captain','message','video','off','volume'])if(document.activeElement!==$(k))$(k).value=s[k];$('seconds').value=s.seconds;
 $('pilots').innerHTML=(l=>(l.length>1?l.map((p,i)=>'<button data-room="'+p.room+'" aria-pressed="'+(p.room===IFE.room)+'">'+esc(who(p,i))+'</button>').join(''):'')+'<button id="newPilot">Add a pilot</button>')(IFE.roomList());$('drop').hidden=IFE.roomList().length<2;$('drop').textContent=dropping?'Press again to remove':'Remove this pilot from the panel';
 $('mins').innerHTML=s.away?'<button class="go" data-back>I\'m back</button><button data-more>5 more minutes</button>':[5,10,15,20,30].map(m=>'<button data-min="'+m+'">'+m+' min</button>').join('');
 $('chime').textContent=s.chime?'Chime is on':'Chime is off';$('chime').setAttribute('aria-pressed',s.chime);$('everyone').setAttribute('aria-pressed',s.pin==='crew'&&!s.spot);$('everyone').hidden=!mates().length;
 document.querySelectorAll('[data-look]').forEach(b=>b.setAttribute('aria-pressed',s.look===b.dataset.look));document.querySelectorAll('[data-side]').forEach(b=>b.setAttribute('aria-pressed',(s.panel?s.side:'none')===b.dataset.side));
 $('sides').hidden=s.look!=='overlay';document.querySelectorAll('[data-size]').forEach(b=>b.setAttribute('aria-pressed',s.size===b.dataset.size));document.querySelectorAll('[data-bar]').forEach(b=>b.setAttribute('aria-pressed',s.bar===b.dataset.bar));
 $('moments').textContent=s.moments?'Automatic moments are on':'Automatic moments are off';$('moments').setAttribute('aria-pressed',s.moments);
 $('lookNote').textContent={off:'Nothing is on your stream. The chime still works.',overlay:'A flight bar and a small panel over your own stream.',full:'Covers the whole picture, for when you are away.'}[s.look];
 $('screens').innerHTML=IFE.SCREENS.map(([k,n])=>'<div class="scr"><input type="checkbox" id="c-'+k+'" data-screen="'+k+'"'+(s.screens[k]?' checked':'')+'><label for="c-'+k+'">'+n+'</label><button data-pin="'+k+'" aria-pressed="'+(s.pin===k&&!s.spot)+'">'+(s.pin===k?'Staying on':'Stay on')+'</button></div>').join('');
 if(!$('team').contains(document.activeElement)||document.activeElement.tagName!=='INPUT')$('team').innerHTML=mates().map(m=>'<div class="mate" data-id="'+m.id+'"><div class="two"><input data-f="name" aria-label="Name" placeholder="Name" value="'+esc(m.name)+'"><input data-f="callsign" aria-label="Callsign" placeholder="Callsign (optional)" autocapitalize="characters" value="'+esc(m.callsign)+'"></div><input data-f="note" aria-label="Something to say about them" placeholder="Something to say about them (optional)" maxlength="90" value="'+esc(m.note)+'"><div class="row"><button data-spot aria-pressed="'+(s.spot===m.id)+'">'+(s.spot===m.id?'On screen now':'Show on screen')+'</button><button data-del>Remove</button></div></div>').join('')||'<p>Add the people flying with you. With a callsign, the screen also shows where they are.</p>';
 $('volumeNow').textContent=s.volume+'%';document.querySelectorAll('[data-pad]').forEach(b=>b.setAttribute('aria-pressed',s.pad===b.dataset.pad));held();cues();
 online();status();stayAwake();
}
function online(){
 const have=new Set(mates().map(m=>m.callsign.toUpperCase()).concat(S().callsign.toUpperCase())),l=pilots.filter(p=>ours.has(String(p.cid))&&!have.has(p.callsign.toUpperCase()));
 $('online').innerHTML=l.length?'<p style="margin-top:14px">Abel Jets pilots online now:</p><div class="row">'+l.map(p=>'<button data-on="'+esc(p.callsign)+'" data-n="'+esc(ours.get(String(p.cid)))+'">Add '+esc(ours.get(String(p.cid)))+', '+esc(p.callsign)+'</button>').join('')+'</div>':'';
}
const who=(p,i)=>[p.captain.trim().split(/\s+/)[0],p.callsign].filter(Boolean).join(', ')||'Pilot '+(i+1);
let dropping=0;const leave=f=>{if(wait){clearTimeout(wait);pending();}if(S().at)IFELink.push();setTimeout(f,600);};   // let the last change reach OBS first
const id=()=>Math.random().toString(36).slice(2,9);
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset,s=S(),row=b.closest('.mate');
 if(d.room){if(d.room!==IFE.room)leave(()=>IFE.openRoom(d.room));}
 else if(b.id==='newPilot')leave(IFE.addRoom);
 else if(b.id==='drop'){if(dropping)leave(IFE.dropRoom);else{dropping=setTimeout(()=>{dropping=0;draw();},4000);draw();}}
 else if(d.cue){asking=d.cue;asked=Date.now();cues();$('no').focus();}
 else if(b.id==='no'){asking='';cues();}
 else if(b.id==='yes'){if(!asking||Date.now()-asked<400)return;const k=asking;asking='';cue(k);}
 else if('stop' in d)cue('');
 else if(d.pad)IFE.set({pad:d.pad});
 else if(b.id==='resume')IFE.set({pin:'',spot:''});
 else if(d.look)IFE.set({look:d.look});
 else if(d.side)IFE.set(d.side==='none'?{panel:false}:{panel:true,side:d.side});
 else if(d.bar)IFE.set({bar:d.bar});
 else if(d.size)IFE.set({size:d.size});
 else if(b.id==='moments')IFE.set({moments:!s.moments});
 else if(b.id==='play')IFE.set({moment:{at:Date.now(),title:$('mTitle').value.trim()||'Hello from the flight deck',text:$('mText').value.trim()}});
 else if(d.min){const n=Date.now();IFE.set({away:{start:n,until:n+d.min*6e4}});}
 else if('back' in d)IFE.set({away:null});
 else if('more' in d)IFE.set({away:{...s.away,until:Math.min(s.away.start+18e5,Math.max(Date.now(),s.away.until)+3e5)}});
 else if(d.pin)IFE.set({pin:s.pin===d.pin&&!s.spot?'':d.pin,spot:''});
 else if('spot' in d)IFE.set({spot:s.spot===row.dataset.id?'':row.dataset.id});
 else if('del' in d)IFE.set({team:mates().filter(m=>m.id!==row.dataset.id),spot:s.spot===row.dataset.id?'':s.spot});
 else if(d.on)IFE.set({team:[...mates(),{id:id(),name:d.n,callsign:d.on,note:''}]});
 else if(b.id==='add'){IFE.set({team:[...mates(),{id:id(),name:'',callsign:'',note:''}]});$('team').querySelector('.mate:last-child input').focus();}
 else if(b.id==='everyone')IFE.set({pin:s.pin==='crew'&&!s.spot?'':'crew',spot:''});
 else if(b.id==='chime')IFE.set({chime:!s.chime});
 else if(b.id==='try')chime();
 else if(b.id==='demo'){IFE.set({callsign:'DEMO'});load();}
 else if(b.id==='open')window.open(address('obs'),'ajIfeScreen'+IFE.room);
 else if(d.copy){const u=address(d.copy);navigator.clipboard.writeText(u).then(()=>{$('note').textContent=d.copy==='control'?'Copied. Open it on your phone, or send it to the pilot who will use this overlay. Anyone with this link can change it.':'Copied. Paste it as the URL of the Browser source in OBS.';},()=>{$('note').innerHTML='Copy this link: <code>'+esc(u)+'</code>';});}
});
let wait=0,pending=null;const later=f=>{clearTimeout(wait);pending=()=>{wait=0;f();};wait=setTimeout(pending,500);};
document.addEventListener('input',e=>{
 const t=e.target,m=t.closest('.mate');
 if(m){const i=m.dataset.id,f=t.dataset.f,v=f==='callsign'?t.value.trim().toUpperCase():t.value;later(()=>change(i,{[f]:v}));}
 else if(t.dataset.screen)IFE.set({screens:{...S().screens,[t.dataset.screen]:t.checked}});
 else if(t.id==='seconds')IFE.set({seconds:+t.value});
 else if(t.id==='callsign')later(()=>{IFE.set({callsign:t.value.trim().toUpperCase(),off:''});load();});
 else if(t.id==='off')later(()=>IFE.set({off:t.value.trim()}));
 else if(t.id==='volume'){$('volumeNow').textContent=t.value+'%';later(()=>IFE.set({volume:+t.value}));}
 else if(t.id==='video')later(()=>IFE.set({video:t.value.trim()}));
 else if(t.id==='captain'||t.id==='message')later(()=>IFE.set({[t.id]:t.value.trimStart()}));
});
document.addEventListener('focusout',e=>{if(e.target.closest('.mate'))setTimeout(draw,600);});
async function load(){try{pilots=await IFE.feed();ok=true;}catch(e){console.warn('[IFE]',e);}me=IFE.find(pilots,S().callsign);online();status();}
IFE.on(draw);draw();
IFE.loadAirports().catch(()=>{}).then(load);setInterval(load,30000);setInterval(status,1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)stayAwake();});
// Our pilots by VATSIM ID, from the flight log.
fetch('https://opensheet.elk.sh/1BeLTYOaEOn7o8h-VO6N80fe_C7H0z8fhB7nyksqmck4/VATSIM%20Auto%20PIREP').then(r=>r.json()).then(rows=>{rows.forEach(r=>{if(r.CID&&r.Name&&r.Name!=='TEST'){const w=AJ.pilotName(r.Name).split(/\s+/);ours.set(String(r.CID).trim(),w[0]);}});online();}).catch(()=>{});
})();
