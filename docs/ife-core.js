/* In-flight entertainment, shared by the stream screen (ife.html) and the control panel (ife-control.html):
   settings that both stay in step with, the live VATSIM feed, and flight arithmetic. */
(()=>{'use strict';
const KEY='ajIfe',FEED='https://data.vatsim.net/v3/vatsim-data.json',RAD=Math.PI/180;
const SCREENS=[['map','Moving map'],['info','Flight info'],['ticket','Ticket'],['dest','Destination'],['window','Out of the window'],['crew','Flying with us'],['support','SociaBuzz QR code']];
const DEFAULTS={at:0,callsign:'',captain:'',team:[],screens:Object.fromEntries(SCREENS.map(s=>[s[0],true])),seconds:25,pin:'',spot:'',away:null,chime:true,message:'',look:'overlay',side:'right',bar:'top',panel:true,size:'m',moments:true,moment:null};

/* ---------- settings: localStorage + BroadcastChannel (an OBS dock and an OBS source share both), newest wins ---------- */
const clean=s=>({...DEFAULTS,...s,screens:{...DEFAULTS.screens,...(s&&s.screens)},bar:s&&typeof s.bar==='string'?s.bar:s&&s.bar===false?'off':'top',team:Array.isArray(s&&s.team)?s.team.slice(0,24):[]});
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
 const done=from?km(from,here):null,left=to?km(here,to):null,kmMin=p.groundspeed*1.852/60,ground=p.groundspeed<40,cruise=cruiseOf(f.altitude);
 const tod=to?Math.max(0,p.altitude-to.elev)/1000*3*1.852+18:0;
 let phase='cruise';
 if(ground)phase=to&&left<12&&(!from||done>12)?'arrived':'boarding';
 else if(to&&left<tod*.92&&left<450)phase=left<45?'landing':'descent';
 else if(cruise&&p.altitude<cruise-2500&&(done===null||left===null||done<left))phase='climb';
 const minutes=!ground&&left!==null&&p.groundspeed>90?left/kmMin+(left>150?6:2):null;
 return{callsign:p.callsign,...here,alt:p.altitude,speed:p.groundspeed,heading:p.heading,from,to,fromCode:f.departure||'',toCode:f.arrival||'',type:f.aircraft_short||'',reg:(String(f.remarks||'').match(/\bREG\/([A-Z0-9-]{3,9})/i)||[])[1]||'',deptime:/^\d{4}$/.test(f.deptime||'')?f.deptime.slice(0,2)+':'+f.deptime.slice(2):'',done,left,minutes,phase,ground,toDescent:phase==='cruise'&&left!==null&&kmMin?Math.max(0,(left-tod)/kmMin):null,logon:p.logon_time};
}
async function feed(){const r=await fetch(FEED);if(!r.ok)throw Error('HTTP '+r.status);return(await r.json()).pilots;}
const find=(pilots,cs)=>{cs=String(cs||'').trim().toUpperCase();if(!cs)return null;if(cs==='DEMO')return flight(demo());return flight(pilots.find(p=>p.callsign.toUpperCase()===cs));};

/* ---------- words ---------- */
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const span=m=>{m=Math.max(0,Math.round(m));return m<60?m+' min':Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' min';};
const level=f=>f.alt>=18000?'FL'+String(Math.round(f.alt/100)).padStart(3,'0'):(Math.round(f.alt/100)*100).toLocaleString('en-US')+' ft';
let regions=null;try{regions=new Intl.DisplayNames(['en'],{type:'region'});}catch(e){}
const country=c=>{try{return regions.of(c);}catch(e){return c;}};
const localTime=(a,at=Date.now())=>{try{return new Date(at).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:tzlookup(a.lat,a.lon)});}catch(e){return'';}};
window.IFE={SCREENS,get state(){return state;},set,take,on(f){listeners.push(f);},encode,vec,geo,dot,norm,angle,km,along,bearing,sun,loadAirports,airport,feed,find,flight,esc,span,level,country,localTime};
})();
