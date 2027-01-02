/* Control panel for the in-flight entertainment screen: works as an OBS dock, in a browser tab, or on a phone (as a pager). */
(()=>{'use strict';
const $=id=>document.getElementById(id),{esc,span,level}=IFE,base=location.origin+location.pathname.replace(/[^/]*$/,'');
let pilots=[],me=null,ok=false,ours=new Map(),rung={},audio=null;
const address=k=>base+({control:'ife-control.html',music:'ife-music.html'}[k]||'ife.html')+'#r='+IFELink.room;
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
const CUES={opening:['Opening','Logo film, then route and crew. Repeats until you take it away.'],safety:['Safety briefing','Your video on a tablet. It slides away when the video ends.'],closing:['Closing','Thank you, flight summary, crew and the SociaBuzz code. Stays until you take it away.']};
let asking='',asked=0,sentCue=null,cueKey='';
const alive=()=>Date.now()-IFELink.seen.when<50000;
function cues(){
 const n=IFELink.seen,on=alive()&&CUES[n.show]?n.show:'',waiting=sentCue&&Date.now()-sentCue.when<12000&&!(n.at>=sentCue.at);
 if(asking&&Date.now()-asked>8000)asking='';
 const k=[on,asking].join();if(k!==cueKey){cueKey=k;
  $('cues').innerHTML=Object.entries(CUES).map(([c,[t,d]])=>on===c?'<button data-stop>'+(c==='safety'?'Stop the briefing':'Take away '+t.toLowerCase())+'</button>':'<button data-cue="'+c+'" title="'+d+'">'+t+'</button>').join('');
  $('sure').hidden=!asking;if(asking)$('sure').querySelector('b').textContent='Start "'+CUES[asking][0]+'" on your stream?'+(on?' It replaces "'+CUES[on][0]+'".':'');}
 const t=waiting?'Sending to OBS…':on?'"'+CUES[on][0]+'" is on your stream now.'+(n.note?' '+n.note:''):sentCue&&!(n.at>=sentCue.at)?'OBS has not answered. Is the Browser source open?':alive()?n.note||'':'The screen in OBS is not connected, so nothing would show yet.';
 if($('cueNote').textContent!==t)$('cueNote').textContent=t;
}
function cue(kind){IFE.set({cue:{at:Date.now(),kind}});sentCue={at:IFE.state.at,when:Date.now()};cues();}
function held(){const s=S(),who=s.spot&&mates().find(m=>m.id===s.spot);const t=who?who.name+' stays on screen':s.pin?(IFE.SCREENS.find(x=>x[0]===s.pin)||['',''])[1]+' stays on screen':'';$('hold').hidden=!t;$('hold').firstChild.textContent=t;}

/* ---------- is OBS listening? ---------- */
function linked(){
 const e=$('link'),n=IFELink.seen,alive=Date.now()-n.when<50000;let t;
 if(alive)t=n.at>=S().at?'Connected. The screen shows your latest change.':'Connected. Sending your change…';else if(n.when)t='The screen has gone quiet. Is OBS open?';else t=IFELink.online?'Waiting for the screen in OBS.':'Connecting…';
 e.className=alive?'good':'';if(e.textContent!==t)e.textContent=t;
 line($('toObs'),alive,'OBS',alive?'Connected':'Not connected');$('fObs').querySelector('small').textContent=alive?'Connected':'Not connected';
}
const put=(e,h)=>{if(e.dataset.h!==h){e.dataset.h=h;e.innerHTML=h;}},line=(e,good,t,x)=>{e.className=good?'ok':'';put(e,'<b>'+esc(t)+'</b>'+esc(x));};
/* ---------- where the flight data comes from ---------- */
const pct=(d,s)=>String(Math.round(d)%360||360).padStart(3,'0')+'° at '+Math.round(s)+' kts';
function source(){
 const d=IFESim.data,x=IFESim.sim,app=IFESim.app,using=d&&!IFESim.far&&S().callsign!=='DEMO';
 line($('toSim'),!!using,using?'Simulator data':'VATSIM data',using?'Every second':d&&IFESim.far?'Simulator is somewhere else':app?(x?'Simulator has no flight loaded':'Waiting for the simulator'):'About every 15 seconds');
 $('fSim').querySelector('small').textContent=d?'Connected':app?'Waiting for the simulator':'Not running';
 const e=$('simNow');e.className=using?'good':'';put(e,esc(d?(IFESim.far?'Your simulator and your VATSIM flight are far apart, so VATSIM data is used.':'Connected to '+x+'.'):app?(x?'Connected to '+x+'. Load a flight to begin.':'The app is running. Start your simulator.'):'Not running, so everything uses VATSIM data.'));
 const yes=(k,a,b)=>typeof d[k]==='boolean'?[d[k]?a:b]:[];
 $('simData').textContent=d?['Reading: '+[Math.round(d.alt).toLocaleString('en-US')+' ft',Math.round(d.gs)+' kts'].concat(yes('belts','seat belt sign on','seat belt sign off'),d.retract?yes('gear','gear down','gear up'):[],typeof d.flaps==='number'?['flaps '+d.flaps]:[],yes('brake','parking brake set','parking brake off'),typeof d.wind==='number'?['wind '+pct(d.windDir||0,d.wind)]:[],typeof d.temp==='number'?[d.temp+' °C outside']:[],typeof d.fuel==='number'?['fuel '+d.fuel.toLocaleString('en-US')+' kg']:[]).join(', ')+'.']:'';
}
IFESim.on(()=>{const f=IFESim.find(pilots,S().callsign);if(f)me=f;source();});setInterval(source,1000);
/* ---------- what each folded part is set to ---------- */
function sums(){
 const s=S(),low=t=>t.toLowerCase(),on=['moments','landing','belts'].filter(k=>s[k]).length,T={fFlight:[s.callsign,s.captain].filter(Boolean).join(', ')||'Not filled in',fSay:s.message||'No message',
  fLook:s.look==='overlay'?['Overlay','bar '+({top:'on top',bottom:'at the bottom',off:'off'})[s.bar],s.panel?{s:'small',m:'medium',l:'large'}[s.size]+' cards '+s.side:'no cards'].join(', '):s.look==='off'?'Off':'Full screen',
  fAuto:on===3?'All on':on?on+' of 3 on':'All off',fVideo:'Volume '+s.volume+'%',fBlock:s.off?'Off blocks '+s.off:'Automatic',fChime:s.chime?'On':'Off',fMore:(s.music.follow==='dest'?'Destination':'Departure, then destination')+(s.music.shuffle?', shuffled':'')};
 for(const k in T){const e=$(k).querySelector('summary small');if(e.textContent!==T[k])e.textContent=T[k];}
}
/* ---------- music ---------- */
const MU=()=>S().music,music=c=>IFE.set({music:{...MU(),...c}});let placesReady=false,tuneKey='';
IFEPlaces.ready().then(()=>{placesReady=true;tuneKey='';tunes();}).catch(()=>{});
function radio(){
 const r=IFELink.music,live=Date.now()-r.when<25000,m=MU(),e=$('radio');let t,x='';
 if(!live){t='The music page is not open';x='Add it to OBS once: see "Put the music in OBS" below.';}
 else if(!m.on){t='Music is off';}
 else if(r.err){t=r.err;}
 else if(r.playing){t=r.title||'Playing';x='Music for '+r.place;}
 else t='Starting…';
 e.className=live&&m.on&&r.playing?'good':'';if(e.firstChild.textContent!==t)e.firstChild.textContent=t;if(e.lastChild.textContent!==x)e.lastChild.textContent=x;
 const b=m.on?'Pause music':'Play music';if($('mPlay').textContent!==b)$('mPlay').textContent=b;$('mNext').disabled=!(live&&m.on&&r.playing);
 const f=live?'Connected':'Not connected',q=$('fRadio').querySelector('small');if(q.textContent!==f)q.textContent=f;tunes();
}
function tunes(){
 const m=MU(),r=IFELink.music,on=m.on&&Date.now()-r.when<25000?r.id:'',k=JSON.stringify([m.list,m.pick,on,placesReady]),a=document.activeElement;
 if(a!==$('mVol'))$('mVol').value=m.volume;$('mVolNow').textContent=m.volume+'%';$('mFollow').value=m.follow;$('mShuffle').checked=m.shuffle;
 if(k===tuneKey||$('tunes').contains(a)&&a.tagName==='INPUT')return;tuneKey=k;
 $('tunes').innerHTML=m.list.map(i=>{const w=placesReady?IFEPlaces.known(i.where):{good:[],bad:[]},t=w.bad.length?'I do not know "'+w.bad.join('", "')+'". Try a country, city or airport code.':!i.where?'Which place is this for?':'';
  return'<div class="tune" data-tune="'+esc(i.id)+'"><input aria-label="Place" placeholder="Place" maxlength="80" value="'+esc(i.where)+'"><button data-tplay aria-pressed="'+(m.pick===i.id)+'">'+(m.pick===i.id?'Staying':on===i.id?'Playing':'Play')+'</button><button data-tdel aria-label="Remove '+esc(i.where||'playlist')+'">Remove</button>'+(t?'<p class="bad">'+esc(t)+'</p>':'')+'</div>';}).join('')||'<p>No playlists yet. Paste yours below.</p>';
}
IFELink.on(radio);setInterval(radio,1000);
/* ---------- preview: the real screen, small. Only loaded while it is open and this page can be seen ---------- */
const VIEW='ajIfePreview';let viewOff=0;try{$('fView').open=localStorage.getItem(VIEW)!=='off';}catch(e){$('fView').open=true;}
function view(){
 const want=$('fView').open&&!document.hidden,f=$('view').firstChild;clearTimeout(viewOff);
 if(want&&!f){const i=document.createElement('iframe');i.src='./ife.html?preview#r='+IFE.room;i.title='Preview of your overlay';i.tabIndex=-1;$('view').append(i);}
 else if(!want&&f)viewOff=setTimeout(()=>$('view').replaceChildren(),$('fView').open?30000:0);
}
function viewNote(){const n=IFELink.seen,t=!alive()?'OBS is not connected, this is your setup':n.at<S().at?'Sending to OBS…':S().look==='off'?'The look is off':'Same as OBS',e=$('fView').querySelector('small');if(e.textContent!==t)e.textContent=t;}
$('fView').addEventListener('toggle',()=>{try{localStorage.setItem(VIEW,$('fView').open?'on':'off');}catch(e){}view();});document.addEventListener('visibilitychange',view);
view();viewNote();setInterval(viewNote,500);
/* ---------- tabs ---------- */
const TABS=['live','crew','music','setup'],lift=()=>{const u=$('tabs').offsetTop,r=document.documentElement.style;r.setProperty('--up',-u+'px');r.setProperty('--under',$('head').offsetHeight-u+'px');};   // in a short dock only the tabs stay in view
if(window.ResizeObserver)new ResizeObserver(lift).observe($('head'));
function tab(k,focus){if(!TABS.includes(k))k='live';for(const t of TABS){const b=$('t-'+t);$(t).hidden=t!==k;b.setAttribute('aria-selected',t===k);b.tabIndex=t===k?0:-1;}if(focus)$('t-'+k).focus();try{sessionStorage.setItem('ajIfeTab',k);}catch(e){}scrollTo(0,0);now();}
$('tabs').addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){e.preventDefault();tab(TABS[(TABS.findIndex(t=>!$(t).hidden)+d+4)%4],true);}});
// On another tab, what is running on stream can still be ended from the top.
function now(){
 const n=IFELink.seen,on=alive()&&CUES[n.show]&&$('live').hidden,a=S().away&&$('live').hidden,e=$('now'),b=e.querySelector('button');e.hidden=!on&&!a;if(e.hidden)return;
 const t=on?CUES[n.show][0]+' is on your stream':'Back in '+$('away').textContent,l=on?(n.show==='safety'?'Stop':'Take it away'):"I'm back";
 if(e.firstChild.textContent!==t)e.firstChild.textContent=t;if(b.textContent!==l)b.textContent=l;b.toggleAttribute('data-stop',!!on);b.toggleAttribute('data-back',!on);
}
setInterval(now,500);
let first='live';try{first=sessionStorage.getItem('ajIfeTab');}catch(e){}tab(first);if(!S().callsign)$('fFlight').open=true;
IFELink.on(linked);IFELink.on(cues);setInterval(linked,1000);setInterval(cues,500);

/* ---------- lists ---------- */
function draw(){
 const s=S();for(const k of['callsign','captain','message','video','off','volume'])if(document.activeElement!==$(k))$(k).value=s[k];$('seconds').value=s.seconds;
 $('pilots').innerHTML=(l=>(l.length>1?l.map((p,i)=>'<button data-room="'+p.room+'" aria-pressed="'+(p.room===IFE.room)+'">'+esc(who(p,i))+'</button>').join(''):''))(IFE.roomList());$('drop').hidden=IFE.roomList().length<2;$('drop').textContent=dropping?'Press again to remove':'Remove this pilot from the panel';
 $('mins').innerHTML=s.away?'<button class="go" data-back>I\'m back</button><button data-more>5 more minutes</button>':[5,10,15,20,30].map(m=>'<button data-min="'+m+'">'+m+' min</button>').join('');
 $('chime').textContent=s.chime?'Chime is on':'Chime is off';$('chime').setAttribute('aria-pressed',s.chime);document.querySelectorAll('[data-flag]').forEach(b=>{b.checked=s[b.dataset.flag];});$('everyone').setAttribute('aria-pressed',s.pin==='crew'&&!s.spot);$('everyone').hidden=!mates().length;
 document.querySelectorAll('[data-look]').forEach(b=>b.setAttribute('aria-pressed',s.look===b.dataset.look));document.querySelectorAll('[data-side]').forEach(b=>b.setAttribute('aria-pressed',(s.panel?s.side:'none')===b.dataset.side));
 $('sides').hidden=s.look!=='overlay';document.querySelectorAll('[data-size]').forEach(b=>b.setAttribute('aria-pressed',s.size===b.dataset.size));document.querySelectorAll('[data-bar]').forEach(b=>b.setAttribute('aria-pressed',s.bar===b.dataset.bar));
 $('lookNote').textContent={off:'Nothing is on your stream. The chime still works.',overlay:'A flight bar and small cards over your own stream.',full:'Covers the whole picture, for when you are away.'}[s.look];
 $('screens').innerHTML=IFE.SCREENS.map(([k,n])=>'<div class="card"><label class="scr"><input type="checkbox" id="c-'+k+'" data-screen="'+k+'"'+(s.screens[k]?' checked':'')+'>'+n+'</label><button data-pin="'+k+'" aria-label="Keep '+n+' on screen" aria-pressed="'+(s.pin===k&&!s.spot)+'">'+(s.pin===k&&!s.spot?'Staying':'Show')+'</button></div>').join('');
 if(!$('team').contains(document.activeElement)||document.activeElement.tagName!=='INPUT')$('team').innerHTML=mates().map(m=>'<div class="mate" data-id="'+m.id+'"><div class="two"><input data-f="name" aria-label="Name" placeholder="Name" value="'+esc(m.name)+'"><input data-f="callsign" aria-label="Callsign" placeholder="Callsign (optional)" autocapitalize="characters" value="'+esc(m.callsign)+'"></div><input data-f="note" aria-label="Something to say about them" placeholder="Something to say about them (optional)" maxlength="90" value="'+esc(m.note)+'"><div class="row"><button data-spot aria-pressed="'+(s.spot===m.id)+'">'+(s.spot===m.id?'On screen now':'Show on screen')+'</button><button data-del>Remove</button></div></div>').join('')||'<p>Add the people flying with you. With a callsign, the screen also shows where they are.</p>';
 $('volumeNow').textContent=s.volume+'%';document.querySelectorAll('[data-pad]').forEach(b=>b.setAttribute('aria-pressed',s.pad===b.dataset.pad));held();cues();
 sums();tunes();online();status();stayAwake();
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
 else if(d.tab)tab(d.tab);
 else if(d.go){tab(d.go);const e=$(b.id==='toSim'?'fSim':'fObs');e.open=true;e.scrollIntoView();}
 else if(b.id==='mPlay')music({on:!MU().on});
 else if(b.id==='mNext')IFE.set({musicNext:{at:Date.now()}});
 else if('tplay' in d){const i=b.closest('.tune').dataset.tune;music(MU().pick===i?{pick:''}:{pick:i,on:true});}
 else if('tdel' in d){const i=b.closest('.tune').dataset.tune;music({list:MU().list.filter(x=>x.id!==i),pick:MU().pick===i?'':MU().pick});}
 else if(b.id==='mAdd'){const f=IFEPlaces.paste($('mPaste').value),l=[...MU().list];let n=0;for(const x of f){const o=l.findIndex(y=>y.list===x.list);if(o>=0){if(x.where)l[o]={...l[o],where:x.where};}else if(l.length<100){l.push({id:id(),...x});n++;}}
  if(f.length){$('mPaste').value='';music({list:l});}$('mNote').textContent=f.length?n+(n===1?' playlist added.':' playlists added.')+(f.length>n?' The others were already there.':''):'I found no playlist link. It should contain "list=".';}
 else if(d.sign)IFE.set({sign:{at:Date.now(),on:d.sign==='on'}});
 else if(b.id==='tryLanding')IFE.set({tryLanding:{at:Date.now()}});
 else if(b.id==='pair')navigator.clipboard.writeText(IFELink.room).then(()=>{$('pairNote').textContent='Copied.';},()=>{$('pairNote').innerHTML='Copy this: <code>'+esc(IFELink.room)+'</code>';});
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
 else if(d.copy){const u=address(d.copy),note=$({control:'note2',music:'note3'}[d.copy]||'note');navigator.clipboard.writeText(u).then(()=>{note.textContent=d.copy==='control'?'Copied. Open it on your phone, or send it to the pilot who will use this overlay. Anyone with this link can change it.':'Copied. Paste it as the URL of the Browser source in OBS.';},()=>{note.innerHTML='Copy this link: <code>'+esc(u)+'</code>';});}
});
let wait=0,pending=null;const later=f=>{clearTimeout(wait);pending=()=>{wait=0;f();};wait=setTimeout(pending,500);};
document.addEventListener('input',e=>{
 const t=e.target,m=t.closest('.mate');
 if(m){const i=m.dataset.id,f=t.dataset.f,v=f==='callsign'?t.value.trim().toUpperCase():t.value;later(()=>change(i,{[f]:v}));}
 else if(t.closest('.tune')){const i=t.closest('.tune').dataset.tune,v=t.value;later(()=>music({list:MU().list.map(x=>x.id===i?{...x,where:v.trim()}:x)}));}
 else if(t.id==='mVol'){$('mVolNow').textContent=t.value+'%';later(()=>music({volume:+t.value}));}
 else if(t.id==='mFollow')music({follow:t.value});
 else if(t.id==='mShuffle')music({shuffle:t.checked});
 else if(t.dataset.screen)IFE.set({screens:{...S().screens,[t.dataset.screen]:t.checked}});
 else if(t.dataset.flag)IFE.set({[t.dataset.flag]:t.checked});
 else if(t.id==='seconds')IFE.set({seconds:+t.value});
 else if(t.id==='callsign')later(()=>{IFE.set({callsign:t.value.trim().toUpperCase(),off:''});load();});
 else if(t.id==='off')later(()=>IFE.set({off:t.value.trim()}));
 else if(t.id==='volume'){$('volumeNow').textContent=t.value+'%';later(()=>IFE.set({volume:+t.value}));}
 else if(t.id==='video')later(()=>IFE.set({video:t.value.trim()}));
 else if(t.id==='captain'||t.id==='message')later(()=>IFE.set({[t.id]:t.value.trimStart()}));
});
document.addEventListener('focusout',e=>{if(e.target.closest('.mate,.tune'))setTimeout(draw,600);});
async function load(){try{pilots=await IFE.feed();ok=true;}catch(e){console.warn('[IFE]',e);}me=IFESim.find(pilots,S().callsign);online();status();source();}
IFE.on(draw);draw();
IFE.loadAirports().catch(()=>{}).then(load);setInterval(load,30000);setInterval(status,1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)stayAwake();});
// Our pilots by VATSIM ID, from the flight log.
fetch('https://opensheet.elk.sh/1BeLTYOaEOn7o8h-VO6N80fe_C7H0z8fhB7nyksqmck4/VATSIM%20Auto%20PIREP').then(r=>r.json()).then(rows=>{rows.forEach(r=>{if(r.CID&&r.Name&&r.Name!=='TEST'){const w=AJ.pilotName(r.Name).split(/\s+/);ours.set(String(r.CID).trim(),w[0]);}});online();}).catch(()=>{});
})();
