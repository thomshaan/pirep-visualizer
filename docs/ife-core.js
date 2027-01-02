/* In-flight entertainment, shared by the stream screen (ife.html) and the control panel (ife-control.html):
   settings that both stay in step with, the live VATSIM feed, and flight arithmetic. */
(()=>{'use strict';
const FEED='https://data.vatsim.net/v3/vatsim-data.json',RAD=Math.PI/180;
const SCREENS=[['map','Moving map'],['info','Flight info'],['ticket','Ticket'],['dest','Destination'],['window','Out of the window'],['crew','Flying with us'],['support','SociaBuzz QR code']];
const DEFAULTS={at:0,callsign:'',captain:'',team:[],screens:Object.fromEntries(SCREENS.map(s=>[s[0],true])),seconds:25,pin:'',spot:'',away:null,chime:true,message:'',look:'overlay',side:'right',bar:'top',panel:true,size:'m',moments:true,moment:null,cue:null,video:'https://www.youtube.com/watch?v=Z2S2mEMN1bw',volume:80,pad:'centre',off:'',landing:true,belts:true,tryLanding:null,sign:null,music:{on:false,list:[],follow:'trip',volume:40,shuffle:true,pick:''},musicNext:null};

/* ---------- rooms: every pilot has their own code, and settings are stored per code, so pilots never mix ---------- */
const OLD='ajIfe',ROOM='ajIfeRoom',ROOMS='ajIfeRooms',SCREEN=!!document.getElementById('stage');
// The small copy inside the control panel. It follows the panel it sits in, and never reports, stores or plays sound itself.
const PREVIEW=(()=>{try{return SCREEN&&parent!==self&&location.search==='?preview'&&!!parent.IFE;}catch(e){return false;}})();
const get=(k,o=localStorage)=>{try{return o.getItem(k)||'';}catch(e){return'';}},put=(k,v,o=localStorage)=>{try{o.setItem(k,v);}catch(e){}};
const code=()=>[...crypto.getRandomValues(new Uint8Array(15))].map(b=>'abcdefghjkmnpqrstuvwxyz23456789'[b%31]).join('');
const rooms=()=>{try{const a=JSON.parse(get(ROOMS)||'[]');return Array.isArray(a)?a.filter(r=>/^[a-z0-9]{10,40}$/.test(r)):[];}catch(e){return[];}};
const linkRoom=(location.hash.match(/r=([a-z0-9]{10,40})/)||[])[1]||'',home=get(ROOM);
let room=linkRoom||(SCREEN?'':get(ROOM,sessionStorage))||home||(SCREEN?'':code());
const keyOf=r=>r?OLD+':'+r:OLD,KEY=keyOf(room);
if(room){
 if(!get(KEY)&&get(OLD)&&(!home||home===room)){put(KEY,get(OLD));try{localStorage.removeItem(OLD);}catch(e){}}   // settings from before rooms had their own
 const all=rooms();if(home&&!all.includes(home))all.push(home);if(!all.includes(room))all.push(room);put(ROOMS,JSON.stringify(all));
 if(!home)put(ROOM,room);
 if(!SCREEN){put(ROOM,room,sessionStorage);if(linkRoom)history.replaceState(null,'',location.pathname+location.search);}   // the code is a key: keep it out of the address bar, which may be on stream
}
window.addEventListener('hashchange',()=>location.reload());
if(SCREEN&&!linkRoom)setInterval(()=>{const r=get(ROOM);if(r&&r!==room)location.reload();},1500);   // a screen without a code follows the panel
function openRoom(r){put(ROOM,r);put(ROOM,r,sessionStorage);location.reload();}
function addRoom(){const r=code(),{look,side,bar,panel,size,seconds,chime,moments,screens,video,volume,pad,landing,belts,music}=state;put(keyOf(r),JSON.stringify({look,side,bar,panel,size,seconds,chime,moments,screens,video,volume,pad,landing,belts,music:{...music,on:false},at:Date.now()}));put(ROOMS,JSON.stringify([...rooms(),r]));openRoom(r);}
function dropRoom(){const l=rooms().filter(r=>r!==room);if(!l.length)return;try{localStorage.removeItem(KEY);}catch(e){}put(ROOMS,JSON.stringify(l));openRoom(l[0]);}
const roomList=()=>rooms().map(r=>{let s={};try{s=r===room?state:JSON.parse(get(keyOf(r))||'{}');}catch(e){}return{room:r,captain:s.captain||'',callsign:s.callsign||''};});

/* ---------- settings: localStorage + BroadcastChannel (an OBS dock and an OBS source share both), newest wins ---------- */
const clean=s=>({...DEFAULTS,...s,screens:{...DEFAULTS.screens,...(s&&s.screens)},music:{...DEFAULTS.music,...(s&&s.music),list:Array.isArray(s&&s.music&&s.music.list)?s.music.list.slice(0,100):[]},bar:s&&typeof s.bar==='string'?s.bar:s&&s.bar===false?'off':'top',team:Array.isArray(s&&s.team)?s.team.slice(0,24):[]});
const encode=s=>btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(s)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const decode=t=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));
let state=clean({}),listeners=[];
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s)state=clean(s);}catch(e){}
try{const m=location.hash.match(/s=([\w-]+)/);if(m){const s=clean(decode(m[1]));if(s.at>state.at)state=s;}}catch(e){console.warn('[IFE] The settings in this link could not be read',e);}
const wire='BroadcastChannel' in window?new BroadcastChannel(KEY):null;
const tell=mine=>listeners.forEach(f=>f(state,mine)),save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){}};
function take(s){if(s&&s.at>state.at){state=clean(s);save();if(wire)wire.postMessage(state);tell(false);}}
if(wire)wire.onmessage=e=>{if(e.data==='hello'){if(state.at)wire.postMessage(state);}else take(e.data);};
window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue)try{take(JSON.parse(e.newValue));}catch(x){}});
if(wire)wire.postMessage('hello');
setInterval(()=>{try{const t=localStorage.getItem(KEY);if(t&&t!==JSON.stringify(state))take(JSON.parse(t));}catch(e){}},1500);   // in case a browser delivers neither
function set(change){state=clean({...state,...change,at:Math.max(Date.now(),state.at+1)});save();if(wire)wire.postMessage(state);tell(true);}

/* ---------- geography ---------- */
const vec=(lat,lon)=>{const c=Math.cos(lat*RAD);return[c*Math.cos(lon*RAD),c*Math.sin(lon*RAD),Math.sin(lat*RAD)];};
const geo=v=>[Math.asin(Math.max(-1,Math.min(1,v[2])))/RAD,Math.atan2(v[1],v[0])/RAD];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l);};
const angle=(a,b)=>Math.atan2(Math.hypot(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]),dot(a,b));
const km=(a,b)=>angle(vec(a.lat,a.lon),vec(b.lat,b.lon))*6371;
function along(a,b,t){const u=vec(a.lat,a.lon),v=vec(b.lat,b.lon),w=angle(u,v);if(w<1e-6)return{lat:a.lat,lon:a.lon};const s=Math.sin(w),p=Math.sin((1-t)*w)/s,q=Math.sin(t*w)/s,g=geo([0,1,2].map(i=>p*u[i]+q*v[i]));return{lat:g[0],lon:g[1]};}
const bearing=(a,b)=>{const d=(b.lon-a.lon)*RAD,y=Math.sin(d)*Math.cos(b.lat*RAD),x=Math.cos(a.lat*RAD)*Math.sin(b.lat*RAD)-Math.sin(a.lat*RAD)*Math.cos(b.lat*RAD)*Math.cos(d);return(Math.atan2(y,x)/RAD+360)%360;};
function sun(at=Date.now()){const d=(at-Date.UTC(2000,0,1,12))/864e5,g=(357.529+.98560028*d)*RAD,l=(280.459+.98564736*d+1.915*Math.sin(g)+.02*Math.sin(2*g))*RAD,e=23.439*RAD,ra=Math.atan2(Math.cos(e)*Math.sin(l),Math.cos(l)),dec=Math.asin(Math.sin(e)*Math.sin(l)),gmst=(18.697374558+24.06570982441908*d)%24*15*RAD;return vec(dec/RAD,(ra-gmst)/RAD);}

/* ---------- airports and flights ---------- */
let airports=null;
const loadAirports=()=>airports?Promise.resolve(airports):fetch('./assets/ife/airports.json').then(r=>{if(!r.ok)throw Error('airports');return r.json();}).then(a=>airports=a);
const airport=c=>{const a=airports&&airports[String(c||'').toUpperCase()];return a?{icao:c.toUpperCase(),name:a[0],city:a[1]||AJ.shortAirport(a[0]),country:a[2],lat:a[3],lon:a[4],elev:a[5]}:null;};
const cruiseOf=v=>{const n=parseInt(String(v||'').replace(/\D/g,''),10)||0;return n&&n<1000?n*100:n;};
const demoStart=Date.now()-4.3*36e5;
function demo(){
 const a=airport('WIII'),b=airport('OEJN');if(!a||!b)return null;const total=km(a,b),t=Math.min(.98,(Date.now()-demoStart)/36e5*478*1.852/total),p=along(a,b,t),n=along(a,b,Math.min(1,t+.002));
 return{cid:0,callsign:'AJV980',latitude:p.lat,longitude:p.lon,altitude:38000,groundspeed:478,heading:bearing(p,n),logon_time:new Date(demoStart-24e5).toISOString(),flight_plan:{departure:'WIII',arrival:'OEJN',aircraft_short:'A388',altitude:'38000',deptime:new Date(demoStart).toISOString().slice(11,16).replace(':',''),remarks:'REG/PKAJR'}};
}
function flight(p){
 if(!p)return null;const f=p.flight_plan||{},from=airport(f.departure),to=airport(f.arrival),here={lat:p.latitude,lon:p.longitude};
 const done=from?km(from,here):null,left=to?km(here,to):null,kmMin=p.groundspeed*1.852/60,ground=p.ground??p.groundspeed<40,cruise=cruiseOf(f.altitude);
 const tod=to?Math.max(0,p.altitude-to.elev)/1000*3*1.852+18:0;
 let phase='cruise';
 if(ground)phase=to&&left<12&&(!from||done>12)?'arrived':'boarding';
 else if(to&&left<tod*.92&&left<450)phase=left<45?'landing':'descent';
 else if(cruise&&p.altitude<cruise-2500&&(done===null||left===null||done<left))phase='climb';
 const minutes=!ground&&left!==null&&p.groundspeed>90?left/kmMin+(left>150?6:2):null;
 return{callsign:p.callsign,...here,alt:p.altitude,speed:p.groundspeed,heading:p.heading,hdg:p.hdg??p.heading,sim:p.sim||null,from,to,fromCode:f.departure||'',toCode:f.arrival||'',type:f.aircraft_short||'',reg:(String(f.remarks||'').match(/\bREG\/([A-Z0-9-]{3,9})/i)||[])[1]||'',deptime:/^\d{4}$/.test(f.deptime||'')?f.deptime.slice(0,2)+':'+f.deptime.slice(2):'',done,left,minutes,phase,ground,toDescent:phase==='cruise'&&left!==null&&kmMin?Math.max(0,(left-tod)/kmMin):null,logon:p.logon_time};
}
let lastFeed=null;
async function feed(){if(PREVIEW){const l=parent.IFE.lastFeed;if(l&&Date.now()-l.at<45000)return l.pilots;}const c=new AbortController(),t=setTimeout(()=>c.abort(),15000);try{const r=await fetch(FEED,{signal:c.signal});if(!r.ok)throw Error('HTTP '+r.status);const pilots=(await r.json()).pilots;lastFeed={at:Date.now(),pilots};return pilots;}finally{clearTimeout(t);}}

/* ---------- a clock that keeps going: browsers slow down normal timers, to once a minute, on a page they consider hidden. Workers are spared. ---------- */
const beats=new Set();
function pulse(){const n=performance.now();for(const b of[...beats])if(n-b.last>=b.ms){b.last=n;if(b.once)beats.delete(b);try{b.f();}catch(e){console.warn('[IFE]',e);}}}
function every(ms,f,once){const b={ms:Math.max(0,ms-20),f,once,last:performance.now()};beats.add(b);return()=>beats.delete(b);}
const after=(ms,f)=>every(ms,f,true);
try{const w=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),200)'],{type:'text/javascript'})));w.onmessage=pulse;}catch(e){console.warn('[IFE] no worker',e);}
setInterval(pulse,500);
const find=(pilots,cs)=>{cs=String(cs||'').trim().toUpperCase();if(!cs)return null;if(cs==='DEMO')return flight(demo());return flight(pilots.find(p=>p.callsign.toUpperCase()===cs));};

/* ---------- words ---------- */
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const span=m=>{m=Math.max(0,Math.round(m));return m<60?m+' min':Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' min';};
const level=f=>f.alt>=18000?'FL'+String(Math.round(f.alt/100)).padStart(3,'0'):(Math.round(f.alt/100)*100).toLocaleString('en-US')+' ft';
let regions=null;try{regions=new Intl.DisplayNames(['en'],{type:'region'});}catch(e){}
const country=c=>{try{return regions.of(c);}catch(e){return c;}};
const localTime=(a,at=Date.now())=>{try{return new Date(at).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:tzlookup(a.lat,a.lon)});}catch(e){return'';}};
window.IFE={preview:PREVIEW,get lastFeed(){return lastFeed;},every,after,get room(){return room;},openRoom,addRoom,dropRoom,roomList,code,SCREENS,get state(){return state;},set,take,on(f){listeners.push(f);},encode,vec,geo,dot,norm,angle,km,along,bearing,sun,loadAirports,airport,feed,find,flight,esc,span,level,country,localTime};
})();
