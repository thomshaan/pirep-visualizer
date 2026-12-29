/* Monthly challenge: one goal the whole group works on, counted straight from the flight log. */
(()=>{'use strict';
const START='2026-12';
// Add a month here to choose its challenge yourself, e.g. '2027-03':'high'. Other months follow ORDER.
const PICK={'2026-12':'countries','2027-01':'hangar'};
const ORDER=['countries','hangar','airports','brands','high','flights'];
const TYPES={
 countries:{goal:12,title:g=>'Land in or leave from '+g+' countries',unit:'country',units:'countries',help:'Every country at either end of a flight counts once.',items:p=>[p.origin,p.dest].map(a=>[a.country||inferCountryFromICAO(a.icao),country(a.country||inferCountryFromICAO(a.icao))])},
 hangar:{goal:6,title:g=>'Give '+g+' aircraft their first flight',unit:'aircraft',units:'aircraft',help:'Pick any aircraft marked "Never flown" in the hangar.',items:(p,before)=>{const k=normReg(p.reg);return FLEET_BY_REG[k]&&!before.regs.has(k)?[[k,p.reg]]:[];}},
 airports:{goal:12,title:g=>'Visit '+g+' airports new to us',unit:'airport',units:'airports',help:'Any airport the group has never used before this month.',items:(p,before)=>[p.origin,p.dest].filter(a=>!before.airports.has(a.icao)).map(a=>[a.icao,AJ.shortAirport(a.name)+' ('+a.icao+')'])},
 brands:{goal:8,title:g=>'Fly for '+g+' different Abel Jets brands',unit:'brand',units:'brands',help:'The brand comes from your callsign.',items:p=>p.subsidiary?[[p.subsidiary,p.subsidiary]]:[]},
 high:{goal:3,title:g=>'Use '+g+' airports above 1,000 m',unit:'airport',units:'airports',help:'Airport elevation of at least 1,000 m at either end.',items:p=>[p.origin,p.dest].filter(a=>parseFloat((AIRPORT_COORDS[a.icao]||{}).elev)>=3281).map(a=>[a.icao,AJ.shortAirport(a.name)+' ('+a.icao+')'])},
 flights:{goal:20,title:g=>'Log '+g+' flights together',unit:'flight',units:'flights',help:'Every filed flight counts.',items:p=>[[AJ.flightId(p),p.flight+', '+p.origin.icao+' to '+p.dest.icao]]}
};
let names=null;try{names=new Intl.DisplayNames(['en'],{type:'region'});}catch(e){}
function country(c){try{return names.of(c)||c;}catch(e){return c;}}
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),box=document.getElementById('challenge');
const monthOf=p=>{const d=new Date(p._rawTimestamp||p.date||'');return Number.isNaN(d.getTime())?'':d.toISOString().slice(0,7);};
const label=m=>new Date(m+'-15T00:00:00Z').toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'});
const step=(m,n)=>{const d=new Date(m+'-15T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+n);return d.toISOString().slice(0,7);};
function keyFor(m){if(PICK[m])return PICK[m];let n=0;for(let x=START;x<m;x=step(x,1))n++;return ORDER[n%ORDER.length];}
function score(m){
 const t=TYPES[keyFor(m)],before={regs:new Set(),airports:new Set()},got=new Map(),pilots=new Map();
 const all=PIREPS.map(p=>[monthOf(p),p]).filter(x=>x[0]&&x[0]<=m).sort((a,b)=>new Date(a[1]._rawTimestamp)-new Date(b[1]._rawTimestamp));
 all.forEach(([k,p])=>{if(k<m){before.regs.add(normReg(p.reg));before.airports.add(p.origin.icao);before.airports.add(p.dest.icao);}});
 all.forEach(([k,p])=>{if(k===m)t.items(p,before).forEach(([id,name])=>{if(!id||got.has(id))return;got.set(id,{name,pilot:p.pilot});pilots.set(p.pilot,(pilots.get(p.pilot)||0)+1);});});
 return{type:t,month:m,n:got.size,goal:t.goal,got:[...got.values()],pilots:[...pilots].sort((a,b)=>b[1]-a[1]),done:got.size>=t.goal};
}
let open=false;
function render(){
 if(_dbgFallback){box.hidden=true;return;}
 const now=new Date(),m=now.toISOString().slice(0,7),s=score(m),end=Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+1,1),days=Math.ceil((end-now)/864e5),left=s.goal-s.n,u=k=>k===1?s.type.unit:s.type.units;
 box.classList.toggle('won',s.done);box.hidden=false;
 let more='';
 if(open){
  const past=[];for(let x=step(m,-1);x>=START&&past.length<6;x=step(x,-1))past.push(score(x));
  more='<div class="chal-more"><p>'+esc(s.type.help)+(s.done?'':' '+left+' more '+u(left)+' to go.')+'</p>'
   +(s.pilots.length?'<h3>Who found them first</h3><ul>'+s.pilots.map(([p,n])=>'<li>'+esc(AJ.pilotName(p))+'<span>'+n+' '+u(n)+'</span></li>').join('')+'</ul><h3>Counted so far</h3><ul>'+s.got.map(g=>'<li>'+esc(g.name)+'<span>'+esc(AJ.pilotName(g.pilot).split(' ')[0])+'</span></li>').join('')+'</ul>':'<p>No flights count yet. Yours could be the first.</p>')
   +(past.length?'<h3>Earlier challenges</h3><ul>'+past.map(x=>'<li>'+label(x.month)+'<span>'+x.n+' of '+x.goal+' '+x.type.units+(x.done?', completed':'')+'</span></li>').join('')+'</ul>':'')
   +'<h3>Next month</h3><ul><li>'+esc(TYPES[keyFor(step(m,1))].title(TYPES[keyFor(step(m,1))].goal))+'<span>'+label(step(m,1))+'</span></li></ul></div>';
 }
 const pc=Math.min(100,Math.round(s.n/s.goal*100)),R=40,L=2*Math.PI*R;
 box.innerHTML='<button class="chal-bar" aria-expanded="'+open+'"><span class="chal-line">'+esc(s.type.title(s.goal))+'<small>'+label(m)+' challenge</small></span><span class="chal-ring"><svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="cg" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#E23661"/><stop offset="1" stop-color="#FF9A2E"/></linearGradient></defs><circle cx="50" cy="50" r="'+R+'"/><circle class="v" cx="50" cy="50" r="'+R+'" stroke-dasharray="'+(L*pc/100).toFixed(1)+' '+L.toFixed(1)+'"/></svg><b>'+pc+'%</b></span><span class="chal-facts"><span><b>'+s.n+'</b> of '+s.goal+' '+s.type.units+'</span><span><b>'+(s.done?'Done':left)+'</b> '+(s.done?'well flown!':'to go')+'</span><span><b>'+days+'</b> '+(days===1?'day':'days')+' left</span></span></button>'+more;
}
box.addEventListener('click',e=>{if(e.target.closest('.chal-bar')){open=!open;render();box.querySelector('.chal-bar').focus({preventScroll:true});}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open&&box.contains(document.activeElement)){open=false;render();box.querySelector('.chal-bar').focus();}});
document.addEventListener('flightdata',render);setInterval(render,36e5);
window.Challenge={score,close(){if(open){open=false;render();}}};
})();
