/* Hangar: every Abel Jets aircraft from the fleet sheet, with what it has flown and where it was left. */
(()=>{'use strict';
const PAGE=48,esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),root=document.createElement('div');
root.id='hangar';root.setAttribute('role','region');root.setAttribute('aria-label','Hangar');document.body.appendChild(root);
// The sheet spells brands in several ways ("ABEL PIXEL", "ABELPIXEL"...). One name each.
const BRANDS=[[/wide body/i,'Abel Jets wide body'],[/narrow body/i,'Abel Jets narrow body'],[/retro/i,'Abel Jets Retro'],[/platinum/i,'Abel Jets Platinum'],[/bbj/i,'Abel Jets private'],[/cargo.*aces|aces/i,'ACES Cargo'],[/fire/i,'Abel Fire and Rescue'],[/jump/i,'Abel Jump'],[/xplore/i,'Abel Xplore'],[/holi/i,'Holi-Abel-Day'],[/pixel/i,'Abel Pixel'],[/starlight/i,'Starlight'],[/ground/i,'Ground vehicles'],[/intercont/i,'Intercontinental'],[/heli/i,'Abel Helicopters'],[/mahou/i,'MahouAir'],[/cosmos/i,'Abel Cosmos'],[/aviateur/i,'Abel Aviateur'],[/ajax/i,'AJAX'],[/rianto/i,'Rianto Company'],[/moa/i,'MOA Airways'],[/inspect/i,'Abel Inspect'],[/amf/i,'Abel Maintenance Facility']];
const brand=d=>{const b=BRANDS.find(x=>x[0].test(d||''));return b?b[1]:'Other';};
const day=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}),time=p=>new Date(p._rawTimestamp||p.date).getTime();
const hours=m=>m?Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' m':'0 h',n1=(n,w)=>n+' '+w+(n===1?'':'s');
let list=[],view={q:'',brand:'',sort:'recent',flown:'all',show:PAGE},current=null;

function collect(){
 const map=new Map();
 Object.values(FLEET_BY_REG).forEach(f=>map.set(normReg(f.reg),{key:normReg(f.reg),reg:f.reg.trim(),type:AJ.typeName(f.type),name:/^(none|n\/?a|-)?$/i.test((f.nosename||'').trim())?'':f.nosename.trim(),brand:brand(f.division),colour:(f.colour||'').trim(),modder:(f.modder||'').trim(),image:f.image,flights:[],mins:0}));
 PIREPS.forEach(p=>{
  const k=normReg(p.reg);if(k.length<4||k==='TEST')return;
  let a=map.get(k);if(!a){a={key:k,reg:p.reg.trim(),type:AJ.typeName(p.aircraft),name:'',brand:p.subsidiary||'Other',colour:'',modder:'',image:'',flights:[],mins:0,unlisted:true};map.set(k,a);}
  a.flights.push(p);a.mins+=airtimeToMinutes(p.airtime);
 });
 map.forEach(a=>{a.flights.sort((x,y)=>time(y)-time(x));a.last=a.flights[0]||null;});
 list=[...map.values()];
}
const photo=(a,w)=>'<span class="hg-ph">'+(a.image?'<img loading="lazy" referrerpolicy="no-referrer" alt="'+esc(a.reg+', '+a.type)+'" src="'+esc(a.image.replace(/sz=w\d+/,'sz=w'+w))+'">':'')+'<span class="none">No photo yet</span></span>';
const place=p=>AJ.shortAirport(p.dest.name)+' ('+p.dest.icao+')';
function shown(){
 const q=view.q.trim().toLowerCase(),k=normReg(q);
 const r=list.filter(a=>(!view.brand||a.brand===view.brand)&&(view.flown==='all'||(view.flown==='yes')===!!a.last)&&(!q||(k&&a.key.includes(k))||(a.type+' '+a.name+' '+a.colour+' '+(a.last?a.last.dest.icao+' '+a.last.dest.name:'')).toLowerCase().includes(q)));
 const by={recent:(a,b)=>(b.last?time(b.last):0)-(a.last?time(a.last):0)||a.reg.localeCompare(b.reg),hours:(a,b)=>b.mins-a.mins||a.reg.localeCompare(b.reg),reg:(a,b)=>a.reg.localeCompare(b.reg),type:(a,b)=>a.type.localeCompare(b.type)||a.reg.localeCompare(b.reg)};
 return r.sort(by[view.sort]);
}
function home(){
 current=null;const flown=list.filter(a=>a.last).length,brands=[...new Set(list.map(a=>a.brand))].sort((a,b)=>a.localeCompare(b));
 root.innerHTML='<div class="hg"><div class="hg-top"><div><h1>Our<b>hangar</b></h1><p>'+list.length+' aircraft. '+flown+' have flown, '+(list.length-flown)+' are still waiting for a first flight. Each one stays where its last pilot parked it.</p></div></div>'
  +'<div class="hg-tools"><input id="hgQ" type="search" placeholder="Search registration, type, name or airport" aria-label="Search the hangar"><select id="hgB" aria-label="Brand"><option value="">All brands</option>'+brands.map(b=>'<option>'+esc(b)+'</option>').join('')+'</select><select id="hgS" aria-label="Sort by"><option value="recent">Latest flight first</option><option value="hours">Most hours first</option><option value="reg">Registration</option><option value="type">Aircraft type</option></select></div><div class="chips" id="hgF" role="group" aria-label="Flown or not">'+[['all','All',list.length],['yes','Has flown',flown],['no','Never flown',list.length-flown]].map(x=>'<button class="chip" data-v="'+x[0]+'" aria-pressed="'+(view.flown===x[0])+'"><i>'+x[2]+'</i>'+x[1]+'</button>').join('')+'</div><p class="hg-count" id="hgN" aria-live="polite"></p><div class="hg-grid" id="hgG"></div><button class="btn-quiet hg-more" id="hgM">Show more aircraft</button></div>';
 const $=i=>document.getElementById(i);$('hgQ').value=view.q;$('hgB').value=view.brand;$('hgS').value=view.sort;
 const set=(k,v)=>{view[k]=v;view.show=PAGE;grid();};
 $('hgQ').addEventListener('input',e=>set('q',e.target.value));$('hgB').addEventListener('change',e=>set('brand',e.target.value));$('hgF').addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;$('hgF').querySelectorAll('.chip').forEach(x=>x.setAttribute('aria-pressed',x===b));set('flown',b.dataset.v);});$('hgS').addEventListener('change',e=>set('sort',e.target.value));
 $('hgM').addEventListener('click',()=>{view.show+=PAGE;grid();});grid();
}
function grid(){
 const r=shown(),g=document.getElementById('hgG');document.getElementById('hgN').textContent=r.length?n1(r.length,'aircraft').replace('aircrafts','aircraft'):'No aircraft match. Try a shorter search or another brand.';
 g.innerHTML=r.slice(0,view.show).map(a=>'<button class="hg-item" data-key="'+esc(a.key)+'">'+photo(a,640)+'<span class="hg-cap"><span class="hg-reg">'+esc(a.reg)+'</span><span class="go" aria-hidden="true"></span><em>'+esc(a.type)+'</em><span class="tags">'+(a.last?'<i class="tag at">At '+esc(a.last.dest.icao)+'</i><i class="tag">'+hours(a.mins)+'</i>':'<i class="tag new">Never flown</i>')+'</span></span></button>').join('');
 document.getElementById('hgM').hidden=r.length<=view.show;
}
function one(key){
 const a=list.find(x=>x.key===key);if(!a){home();return;}current=key;const f=a.flights,facts=[];
 if(a.last)facts.push(['Parked at',place(a.last)],['Last flown',day(time(a.last))+' by '+AJ.pilotName(a.last.pilot)],['Total time',hours(a.mins)+' in '+n1(f.length,'flight')]);else facts.push(['Status','Waiting for its first flight']);
 facts.push(['Aircraft',a.type],['Brand',a.brand]);if(a.colour)facts.push(['Livery',a.colour]);if(a.modder)facts.push(['Painted by',a.modder]);
 let life='';
 if(f.length>1){
  const t=f.map(time),lo=Math.min(...t),hi=Math.max(...t),span=Math.max(1,hi-lo),top=Math.max(1,...f.map(p=>airtimeToMinutes(p.airtime))),marks=[];
  marks.push([0,day(lo)],[100,day(hi)]);
  life='<section class="hg-life"><h2>Life so far</h2><div class="hg-line">'+marks.map(m=>'<i style="left:'+m[0]+'%"><span style="transform:translateX('+(m[0]?-100:0)+'%)">'+m[1]+'</span></i>').join('')+f.map((p,i)=>'<button data-flight="'+i+'" style="left:'+(1+(time(p)-lo)/span*98).toFixed(2)+'%;height:'+Math.round(12+airtimeToMinutes(p.airtime)/top*46)+'px" title="'+esc(p.flight+', '+p.origin.icao+' to '+p.dest.icao+', '+p.airtime)+'" aria-label="'+esc(p.flight+', '+p.origin.icao+' to '+p.dest.icao)+'"></button>').join('')+'</div></section>';
 }
 root.innerHTML='<div class="hg"><button class="btn-quiet hg-back" id="hgBack">Back to all aircraft</button><div class="hg-one"><div>'+photo(a,1600)+'</div><div class="hg-info"><h1>'+esc(a.reg)+'</h1>'+(a.name?'<p class="hg-name">'+esc(a.name)+'</p>':'')+'<dl class="hg-facts">'+facts.map(x=>'<dt>'+x[0]+'</dt><dd>'+esc(x[1])+'</dd>').join('')+'</dl><div class="hg-acts">'+(a.last?'<button class="btn-main" id="hgMap">Show '+esc(a.last.dest.icao)+' on the map</button>':'')+'<button class="btn-quiet" id="hgIdea">Find it a flight</button></div></div>'+life+'</div>'
  +(f.length?'<section class="hg-log"><h2>Flights</h2>'+f.map((p,i)=>'<div class="hg-row"><span>'+day(time(p))+'</span><b>'+esc(p.flight)+'</b><span>'+esc(p.origin.icao)+' to '+esc(p.dest.icao)+'</span><span>'+esc(AJ.pilotName(p.pilot))+'</span><span>'+esc(p.airtime)+'</span><button data-flight="'+i+'">Ticket</button></div>').join('')+'</section>':'')+'</div>';
 root.scrollTop=0;document.getElementById('hgBack').addEventListener('click',()=>{home();});
 root.querySelectorAll('[data-flight]').forEach(b=>b.addEventListener('click',()=>Ticket.open(f[b.dataset.flight])));
 document.getElementById('hgMap')?.addEventListener('click',()=>{const c=a.last.dest.icao;close();trgZ=2.2;setTimeout(()=>handleLabelClick(c,(_markerByIcao.get(c)||{lbl:document.body}).lbl),900);});
 document.getElementById('hgIdea').addEventListener('click',()=>{close();openFlightIdeas();const o=document.getElementById('fiOrigin'),t=document.getElementById('fiAircraft');if(a.last)o.value=a.last.dest.icao;t.value=(a.last&&a.last.aircraft)||a.type;});
}
root.addEventListener('click',e=>{const b=e.target.closest('.hg-item');if(b)one(b.dataset.key);});
root.addEventListener('error',e=>{if(e.target.tagName==='IMG')e.target.remove();},true);
function open(key){closeWindows();collect();root.classList.add('open');root.scrollTop=0;key?one(normReg(key)):home();}
function close(){root.classList.remove('open');}
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||!root.classList.contains('open')||document.querySelector('#tkOverlay.open'))return;current?home():close();});
document.querySelector('[data-open=hangar]').addEventListener('click',()=>open());
window.Hangar={open,close};
})();
