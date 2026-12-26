/* Flight replay: draws a year of flights across the globe in the order they were flown.
   Uses the globe from index.html (globe, camera, curveForPirep, makePlane, airportMarkers). */
(()=>{'use strict';
const DRAW=1.5,$=id=>document.getElementById(id);
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
#rpUi{position:fixed;inset:0;z-index:95;display:none;pointer-events:none;color:#fff;font-family:var(--fb)}
body.replaying #rpUi{display:block}
body.replaying :is(.hdr,.rpanel,#panelToggle,.blbar,#wxToggle,#wxPanel,.fi-quick-toggle,#apPopup,.albl,#densLegend,#dbgPanel,.plane-tooltip,.zulu-clock,.waypoint-label){visibility:hidden!important}
.rp-top{position:absolute;left:0;right:0;top:0;padding:max(22px,env(safe-area-inset-top)) 26px 60px;background:linear-gradient(#1a0a15e6,transparent)}
.rp-year{font:900 clamp(34px,7vw,64px)/1 var(--fd);color:var(--gold)}
.rp-who{margin-top:8px;font-weight:700;font-size:16px}
.rp-stats{display:flex;flex-wrap:wrap;gap:8px 26px;margin-top:14px}
.rp-stats b{display:block;font:700 22px/1.1 var(--fd);color:var(--orange);font-variant-numeric:tabular-nums}
.rp-stats span{font-size:13px;color:#f5e6dacc}
.rp-low{position:absolute;left:0;right:0;bottom:0;padding:70px 20px max(18px,env(safe-area-inset-bottom));background:linear-gradient(transparent,#1a0a15f2);display:grid;justify-items:center;gap:12px}
.rp-now{display:flex;flex-wrap:wrap;justify-content:center;gap:2px 14px;min-height:26px;font-weight:700;font-size:18px;text-align:center}
.rp-now small{font-size:14px;font-weight:500;color:#f5e6dacc;align-self:center}
.rp-bar{pointer-events:auto;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px;width:min(100%,760px)}
.rp-bar input{flex:1 1 100%;height:26px;margin:0;accent-color:#F99420;cursor:pointer}
.rp-btn,.rp-bar select{height:42px;padding:0 15px;border:1px solid #ffffff4d;border-radius:99px;background:#3e1530e6;color:#fff;font:700 13px var(--fb);cursor:pointer;max-width:200px}
.rp-btn.main{background:#fff;color:#811F5E;min-width:92px}
.rp-btn:hover{border-color:#fff}.rp-btn:focus-visible,.rp-bar :focus-visible{outline:3px solid #ffc76a;outline-offset:2px}
#rpUi.clean .rp-bar{opacity:0}#rpUi.clean .rp-bar:focus-within{opacity:1}
`}));
const ui=document.createElement('div');ui.id='rpUi';ui.setAttribute('role','region');ui.setAttribute('aria-label','Flight replay');
ui.innerHTML='<div class="rp-top"><div class="rp-year" id="rpDate"></div><div class="rp-who" id="rpWho"></div><div class="rp-stats"><div><b id="rpN">0</b><span>flights</span></div><div><b id="rpKm">0</b><span>km flown</span></div><div><b id="rpAp">0</b><span>airports</span></div></div></div>'
 +'<div class="rp-low"><div class="rp-now" id="rpNow"></div><div class="rp-bar"><input type="range" id="rpSeek" min="0" max="1000" value="0" aria-label="Replay position"><button class="rp-btn main" id="rpPlay">Pause</button><button class="rp-btn" id="rpSpeed" aria-label="Replay speed">1x</button><select id="rpYear" aria-label="Year"></select><select id="rpPilot" aria-label="Pilot"></select><button class="rp-btn" id="rpMusic"></button><button class="rp-btn" id="rpClean" title="Hide the controls for screen recording. Tap anywhere to bring them back.">Hide controls</button><button class="rp-btn" id="rpClose">Close</button></div></div>';
document.body.appendChild(ui);
const yearOf=p=>{const d=new Date(p._rawTimestamp||p.date||'');return Number.isNaN(d.getTime())?null:d.getUTCFullYear();};
const fmt=n=>Math.round(n).toLocaleString('en-US'),esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const R={active:false,t:0,total:0,playing:true,speed:1,items:[],visited:new Set(),group:null,dir:null,shown:-1,saved:null};

function clear(){if(!R.group)return;R.items.forEach(it=>{it.line.geometry.dispose();it.line.material.dispose();dropPlane(it);});globe.remove(R.group);R.group=null;R.items=[];}
function dropPlane(it){if(!it.plane)return;R.group.remove(it.plane);it.plane.userData.fallbackMap?.dispose();it.plane.material.dispose();it.plane=null;}
function load(){
 clear();const year=Number($('rpYear').value),who=$('rpPilot').value;
 const list=PIREPS.filter(p=>yearOf(p)===year&&(!who||p.pilot===who)).sort((a,b)=>new Date(a._rawTimestamp)-new Date(b._rawTimestamp));
 R.group=new THREE.Group();globe.add(R.group);
 R.total=Math.min(75,Math.max(8,list.length*.42));let km=0;const seen=new Set();
 R.items=list.map((p,i)=>{
  const curve=curveForPirep(p),line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(90)),new THREE.LineBasicMaterial({color:new THREE.Color(p.color),transparent:true,opacity:0,depthWrite:false,toneMapped:false}));
  line.visible=false;R.group.add(line);km+=routeDistanceKm(p)||0;seen.add(p.origin.icao);seen.add(p.dest.icao);
  return{p,curve,line,start:list.length>1?i/list.length*R.total:0,km,airports:seen.size,mid:ll2v(p.origin.lat,p.origin.lon).add(ll2v(p.dest.lat,p.dest.lon)).normalize(),plane:null};
 });
 $('rpWho').textContent=who?AJ.pilotName(who):'Abel Jets, all pilots';R.t=0;R.shown=-1;R.dir=null;setPlaying(true);
}
const end=()=>R.total+DRAW;
function update(dt){
 if(R.playing&&!R.seeking){R.t+=dt*R.speed;if(R.t>=end()){R.t=end();setPlaying(false);}}
 let last=-1;const visited=new Set();
 R.items.forEach((it,i)=>{
  const k=(R.t-it.start)/DRAW;if(k<=0){if(it.line.visible){it.line.visible=false;}dropPlane(it);return;}
  last=i;visited.add(it.p.origin.icao);if(k>.9)visited.add(it.p.dest.icao);
  const q=Math.min(1,k);it.line.visible=true;it.line.geometry.setDrawRange(0,Math.max(2,Math.ceil(q*91)));it.line.material.opacity=Math.max(.62,1-Math.max(0,k-1)*.3);
  if(q<1){
   if(!it.plane){it.plane=makePlane(it.p.color,it.p.aircraft);it.plane.scale.setScalar(.062);R.group.add(it.plane);}
   const pos=it.curve.getPoint(q);it.plane.position.copy(pos);it.plane.visible=frontDot(pos,globe.worldToLocal(camera.position.clone()).normalize())>-.03;
   const a=pos.clone().applyMatrix4(globe.matrixWorld).project(camera),b=it.curve.getPoint(Math.min(1,q+.01)).applyMatrix4(globe.matrixWorld).project(camera);
   if(Math.hypot(b.x-a.x,b.y-a.y)>1e-6)it.plane.material.rotation=Math.atan2(-(b.x-a.x)*camera.aspect,b.y-a.y);
  }else dropPlane(it);
 });
 R.visited=visited;applyVisibility();
 if(last>=0){
  const m=R.items[last].mid;if(!R.dir)R.dir=m.clone();else R.dir.lerp(m,Math.min(1,dt*1.6)).normalize();
  if(!isDrag&&R.t<end()-.05){trgY=Math.atan2(-R.dir.x,R.dir.z);trgX=Math.asin(Math.max(-1,Math.min(1,R.dir.y)))*.8;}
 }
 if(!R.playing&&R.t>=end()-.05&&!isDrag)trgY+=.0016;
 if(!R.seeking)$('rpSeek').value=Math.round(R.t/end()*1000);
 if(last!==R.shown){R.shown=last;hud(last);}
}
function hud(i){
 const it=R.items[i],y=$('rpYear').value;$('rpN').textContent=i+1;$('rpKm').textContent=fmt(it?it.km:0);$('rpAp').textContent=it?it.airports:0;
 if(!it){$('rpDate').textContent=y;$('rpNow').textContent=R.items.length?'':'No flights for this pilot and year.';return;}
 $('rpDate').textContent=new Date(it.p._rawTimestamp).toLocaleDateString('en-US',{month:'short',year:'numeric',timeZone:'UTC'}).toUpperCase();
 $('rpNow').innerHTML='<span>'+esc(it.p.flight)+'</span><span>'+esc(it.p.origin.icao)+' → '+esc(it.p.dest.icao)+'</span><small>'+esc(AJ.pilotName(it.p.pilot))+', '+esc(AJ.typeName(it.p.aircraft))+'</small>';
}
function applyVisibility(){
 flights.forEach(f=>{f.filterVisible=false;if(f.arcMesh)f.arcMesh.visible=false;if(f.plane)f.plane.visible=false;if(f.trail)f.trail.line.visible=false;});
 airportMarkers.forEach(m=>{m.filterVisible=R.visited.has(m.icao);if(!m.filterVisible){m.dot.visible=m.halo.visible=m.ring.visible=false;if(m.icon)m.icon.visible=false;}});
}
function setPlaying(v){R.playing=v;$('rpPlay').textContent=v?'Pause':R.t>=end()-.05?'Play again':'Play';window.AJMusic?.hold(!v);}
function musicUi(){$('rpMusic').textContent=window.AJMusic?.isOn()?'Music on':'Music off';}
function open(){
 if(typeof globe==='undefined'||!globe||!airportMarkers.length)return;
 if(selectedPIREP)closeDetail();
 const years=[...new Set(PIREPS.map(yearOf).filter(Boolean))].sort((a,b)=>b-a),names=[...new Set(PIREPS.map(p=>p.pilot))].sort((a,b)=>a.localeCompare(b));
 $('rpYear').innerHTML=years.map(y=>'<option>'+y+'</option>').join('');
 $('rpPilot').innerHTML='<option value="">All pilots</option>'+names.map(n=>'<option value="'+esc(n)+'">'+esc(AJ.pilotName(n))+'</option>').join('');
 if(names.includes(activeFilter))$('rpPilot').value=activeFilter;
 R.saved={autoRot,trgZ};autoRot=0;trgZ=innerWidth<760?4.1:3.1;R.active=true;document.body.classList.add('replaying');ui.classList.remove('clean');
 window.AJMusic?.start(()=>R.t<R.total*.08?0:R.t<R.total*.2?1:R.t<R.total*.4?2:3);musicUi();load();$('rpPlay').focus({preventScroll:true});
}
function close(){
 if(!R.active)return;clear();R.active=false;document.body.classList.remove('replaying');window.AJMusic?.stop();
 autoRot=R.saved.autoRot;trgZ=R.saved.trgZ;flights.forEach(f=>{f.filterVisible=true;});applyFlightVisibility();flushPendingRefresh();
}
$('rpPlay').addEventListener('click',()=>{if(!R.playing&&R.t>=end()-.05)R.t=0;setPlaying(!R.playing);});
$('rpSpeed').addEventListener('click',()=>{R.speed=R.speed===1?2:R.speed===2?.5:1;$('rpSpeed').textContent=R.speed+'x';});
$('rpSeek').addEventListener('input',e=>{R.seeking=true;R.t=e.target.value/1000*end();});$('rpSeek').addEventListener('change',()=>{R.seeking=false;setPlaying(R.playing&&R.t<end()-.05);});
$('rpYear').addEventListener('change',load);$('rpPilot').addEventListener('change',load);$('rpClose').addEventListener('click',close);
$('rpMusic').addEventListener('click',()=>{window.AJMusic?.toggle();musicUi();});
$('rpClean').addEventListener('click',e=>{e.stopPropagation();ui.classList.add('clean');document.activeElement.blur();});
window.addEventListener('click',()=>ui.classList.remove('clean'));
document.addEventListener('keydown',e=>{if(!R.active)return;if(e.key==='Escape')ui.classList.contains('clean')?ui.classList.remove('clean'):close();else if(e.key===' '&&!/^(BUTTON|SELECT|INPUT)$/.test(e.target.tagName)){e.preventDefault();$('rpPlay').click();}});
const btn=document.createElement('button');btn.className='blbtn';btn.innerHTML='<span class="nav-ico">▶</span><span class="nav-label">REPLAY</span>';btn.title='Replay a year of flights';btn.setAttribute('aria-label','Flight replay');btn.addEventListener('click',open);document.querySelector('.blbar')?.appendChild(btn);
R.update=update;R.applyVisibility=applyVisibility;R.open=open;R.close=close;window.FlightReplay=R;
})();
