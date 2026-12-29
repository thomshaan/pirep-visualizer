/* Live now: aircraft flying on VATSIM at this moment, drawn differently from logged flights.
   To show Abel Jets instead of the test airline, change SHOW to 'abel'. ?live=abel or ?live=emirates tries either one. */
(()=>{'use strict';
const SHOW='emirates';
const GROUPS={
 emirates:{name:'Emirates',note:'Test airline',match:p=>/^(UAE|EK)\d/i.test(p.callsign)},
 // One of our pilots (VATSIM ID in the flight log) using one of our callsigns. Prefixes alone, such as FCN, can belong to others.
 abel:{name:'Abel Jets',note:'',match:p=>abelIds().has(String(p.cid))&&!!getSubsidiaryFromCallsign(p.callsign)}
};
const FEED='https://data.vatsim.net/v3/vatsim-data.json',EVERY=30000,GREEN='#3DF5B0';
const asked=new URLSearchParams(location.search).get('live'),group=GROUPS[asked]||GROUPS[SHOW];
const $=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const abelIds=()=>new Set(((typeof _sheetRows!=='undefined'&&_sheetRows.new)||[]).map(r=>String(r.CID||'').trim()).filter(Boolean));
const craft=new Map();let on=innerWidth>760,chosen=null,trail=null,layer=null,timer=0,failed=false,loaded=false,all=false,last=0;
try{const s=localStorage.getItem('ajLive');if(s)on=s==='on';}catch(e){}

/* ---------- look: green, with a white edge and a radar ring ---------- */
function texture(draw,n=96){const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d');g.translate(n/2,n/2);g.scale(n/64,n/64);draw(g);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;}
let planeTex=null,ringTex=null,dotTex=null;
function textures(){
 if(planeTex)return;
 planeTex=texture(g=>{g.beginPath();[[0,-28],[4,-20],[4,-7],[26,8],[26,14],[4,7],[3,19],[10,25],[10,29],[0,26],[-10,29],[-10,25],[-3,19],[-4,7],[-26,14],[-26,8],[-4,-7],[-4,-20]].forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.lineJoin='round';g.lineWidth=5;g.strokeStyle='#fff';g.stroke();g.fillStyle='#00B377';g.fill();});
 ringTex=texture(g=>{g.beginPath();g.arc(0,0,27,0,7);g.lineWidth=3.5;g.strokeStyle=GREEN;g.stroke();});
 dotTex=texture(g=>{g.beginPath();g.arc(0,0,15,0,7);g.fillStyle='#00B377';g.fill();g.lineWidth=6;g.strokeStyle='#fff';g.stroke();});
}
const sprite=map=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));s.renderOrder=20;return s;};
function add(a){a.plane=sprite(a.ground?dotTex:planeTex);a.ring=sprite(ringTex);a.phase=Math.random();layer.add(a.ring,a.plane);}
function remove(a){[a.plane,a.ring].forEach(s=>{if(s){layer.remove(s);s.material.dispose();}});}

/* ---------- data ---------- */
async function refresh(){
 clearTimeout(timer);if(!on)return;timer=setTimeout(refresh,EVERY);
 if(document.hidden)return;
 try{
  const r=await fetch(FEED);if(!r.ok)throw Error('HTTP '+r.status);const d=await r.json(),seen=new Set();if(!on)return;
  if(typeof globe==='undefined'||!globe){clearTimeout(timer);timer=setTimeout(refresh,1500);return;}
  textures();if(!layer){layer=new THREE.Group();globe.add(layer);}
  d.pilots.filter(group.match).forEach(p=>{
   const id=p.cid+p.callsign,f=p.flight_plan||{},ground=p.groundspeed<40;seen.add(id);
   let a=craft.get(id);if(a&&a.ground!==ground){remove(a);craft.delete(id);a=null;}
   const info={callsign:p.callsign,lat:p.latitude,lon:p.longitude,alt:p.altitude,speed:p.groundspeed,heading:p.heading,from:f.departure||'',to:f.arrival||'',type:f.aircraft_short||'',at:Date.parse(p.last_updated)||Date.now(),ground};
   if(a)Object.assign(a,info);else{a={id,...info,x:p.latitude,y:p.longitude};craft.set(id,a);add(a);}
  });
  craft.forEach((a,id)=>{if(!seen.has(id)){remove(a);craft.delete(id);if(chosen===id)choose(null);}});
  failed=false;loaded=true;
 }catch(e){console.warn('[Live]',e);failed=true;}
 paint();
}

/* ---------- movement: glide between reports, using speed and heading ---------- */
const RAD=Math.PI/180;
function ahead(a){const h=Math.min(75,Math.max(0,(Date.now()-a.at)/1000))*a.speed/3600/60;return[a.lat+h*Math.cos(a.heading*RAD),a.lon+h*Math.sin(a.heading*RAD)/Math.max(.05,Math.cos(a.lat*RAD))];}
const hidden=()=>!on||(window.FlightReplay&&FlightReplay.active);
function update(dt){
 if(!layer)return;layer.visible=!hidden();if(!layer.visible){tag(null);return;}
 const cam=globe.worldToLocal(camera.position.clone()).normalize(),size=Math.min(1.15,Math.max(.36,(camZ-.6)/2.2))*.062;
 craft.forEach(a=>{
  const[t,g]=ahead(a);a.x+=(t-a.x)*Math.min(1,dt*2);let d=g-a.y;if(Math.abs(d)>180)d=0,a.y=g;a.y+=d*Math.min(1,dt*2);
  const v=ll2v(a.x,a.y,1.016),front=frontDot(v,cam)>.02,sel=chosen===a.id,s=size*(a.ground?.42:1)*(sel?1.45:1);
  a.plane.visible=front;a.ring.visible=front&&(!a.ground||sel);if(!front)return;
  a.plane.position.copy(v);a.plane.scale.set(s,s,1);a.ring.position.copy(v);
  a.phase=(a.phase+dt*.45)%1;const r=s*(1+a.phase*1.1);a.ring.scale.set(r,r,1);a.ring.material.opacity=(1-a.phase)*(sel?1:.65);
  if(!a.ground){const p=v.clone().applyMatrix4(globe.matrixWorld).project(camera),q=ll2v(a.x+.3*Math.cos(a.heading*RAD),a.y+.3*Math.sin(a.heading*RAD)/Math.max(.05,Math.cos(a.x*RAD)),1.016).applyMatrix4(globe.matrixWorld).project(camera);a.plane.material.rotation=Math.atan2(-(q.x-p.x)*camera.aspect,q.y-p.y);}
 });
 const now=performance.now();if(now-last>60){last=now;tag(craft.get(chosen)||null);}
}
const box=document.createElement('div');box.className='lv-tag';document.body.appendChild(box);
function screen(a){const p=a.plane.position.clone().applyMatrix4(globe.matrixWorld).project(camera);return[(p.x+1)/2*innerWidth,(1-p.y)/2*innerHeight];}
function tag(a){const show=a&&a.plane.visible;box.classList.toggle('vis',!!show);if(!show)return;const[x,y]=screen(a);box.style.translate=Math.round(x)+'px '+Math.round(y)+'px';}
const level=a=>a.ground?'On the ground':a.alt>=18000?'FL'+String(Math.round(a.alt/100)).padStart(3,'0'):Math.round(a.alt/100)*100+' ft';
function choose(id,turn){
 chosen=id;document.body.classList.toggle('live-picked',!!id);if(trail){layer.remove(trail);trail.geometry.dispose();trail.material.dispose();trail=null;}
 const a=craft.get(id);if(a){
  const to=AIRPORT_COORDS[a.to];
  box.innerHTML='<b>'+esc(a.callsign)+'</b><span>'+esc([a.from,a.to].filter(Boolean).join(' → ')||'No flight plan')+'</span><small>'+esc([a.type,level(a),a.ground?'':a.speed+' kt'].filter(Boolean).join(', '))+(to&&!a.ground?', '+Math.round(haversineKm(a.lat,a.lon,to.lat,to.lon)).toLocaleString('en-US')+' km to go':'')+'</small>';
  if(to&&!a.ground){trail=new THREE.Line(new THREE.BufferGeometry().setFromPoints(buildCurve(a.x,a.y,to.lat,to.lon,.03).getPoints(90)),new THREE.LineDashedMaterial({color:GREEN,dashSize:.02,gapSize:.014,transparent:true,opacity:.95,toneMapped:false}));trail.computeLineDistances();layer.add(trail);}
  if(turn){if(selectedPIREP)closeDetail();const v=ll2v(a.x,a.y);trgY=Math.atan2(-v.x,v.z);trgX=Math.asin(Math.max(-1,Math.min(1,v.y)));}
 }
 paint();
}
// Clicks on a live aircraft win over the logged flights underneath it.
let sx=0,sy=0;window.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY;},true);
window.addEventListener('click',e=>{
 if(e.target.tagName!=='CANVAS'||e.target.closest('#tkOverlay')||hidden()||!layer||Math.hypot(e.clientX-sx,e.clientY-sy)>6)return;
 let best=null,d=18;craft.forEach(a=>{if(!a.plane.visible)return;const[x,y]=screen(a),m=Math.hypot(x-e.clientX,y-e.clientY);if(m<d){d=m;best=a;}});
 if(best){e.stopImmediatePropagation();choose(best.id);}else if(chosen)choose(null);
},true);

/* ---------- card and toolbar button ---------- */
const card=document.createElement('section');card.id='liveCard';card.className='lv-card';card.setAttribute('aria-label','Live now');$('leftStack').appendChild(card);
const btn=document.createElement('button');btn.className='blbtn';btn.id='liveBtn';btn.title='Aircraft flying on VATSIM right now';btn.setAttribute('aria-label','Live now');btn.innerHTML='<span class="nav-ico">◉</span><span class="nav-label">LIVE</span>';document.querySelector('.blbar').prepend(btn);
function paint(){
 btn.classList.toggle('on',on);btn.setAttribute('aria-pressed',on);card.hidden=!on;if(!on)return;
 const list=[...craft.values()].sort((a,b)=>a.ground-b.ground||a.callsign.localeCompare(b.callsign,'en',{numeric:true})),fly=list.filter(a=>!a.ground).length;
 const head='<div class="lv-head"><i></i><b>Live now</b><span>'+(loaded?fly+' flying':'')+'</span></div>';
 const sub='<p>'+esc(group.name)+(group.note?' ('+esc(group.note.toLowerCase())+')':'')+(loaded&&list.length>fly?', '+(list.length-fly)+' on the ground':'')+'</p>';
 let body='';
 if(!loaded)body='<p>'+(failed?'VATSIM could not be reached. Trying again shortly.':'Looking for flights on VATSIM…')+'</p>';
 else if(!list.length)body='<p>Nobody is flying right now. Be the first!</p>';
 else{
  // On a phone, choosing a flight folds the list so the aircraft stays in view.
  const pick=innerWidth<=760&&chosen&&!all?list.filter(a=>a.id===chosen):null,rows=pick||list.slice(0,all?200:4);
  body='<ul>'+rows.map(a=>'<li><button data-id="'+esc(a.id)+'" aria-pressed="'+(chosen===a.id)+'"><b>'+esc(a.callsign)+'</b><span>'+esc([a.from,a.to].filter(Boolean).join(' → ')||'No plan')+'</span><em>'+(a.ground?'Ground':esc(level(a)))+'</em></button></li>').join('')+'</ul>'+(list.length>rows.length||all&&list.length>4?'<button class="lv-all">'+(all?'Show fewer':'Show all '+list.length)+'</button>':'');
 }
 const ul=card.querySelector('ul'),y=ul?ul.scrollTop:0;card.innerHTML=head+sub+body;const n=card.querySelector('ul');if(n)n.scrollTop=y;
}
card.addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(b){if(innerWidth<=760)all=false;choose(chosen===b.dataset.id?null:b.dataset.id,true);}else if(e.target.closest('.lv-all')){all=!all;paint();}});
btn.addEventListener('click',()=>{on=!on;try{localStorage.setItem('ajLive',on?'on':'off');}catch(e){}if(on)refresh();else choose(null);paint();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&on)refresh();});
window.LiveNow={update,refresh,choose,craft};
paint();if(group===GROUPS.abel)document.addEventListener('flightdata',refresh,{once:true});else refresh();
})();
