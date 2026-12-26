/* File a PIREP: sends the four answers of the "VATSIM Automatic PIREP" Google Form from inside the site.
   The form's script then reads the flight from VATSIM, so the pilot must still be connected and on block. */
(()=>{'use strict';
const FORM='https://docs.google.com/forms/d/e/1FAIpQLSfSC0vRQV--4CDaHv_H1caJBVNQANR6bDabcP9dWMkS-nYP4Q/';
const FIELD={sim:'entry.792700583',callsign:'entry.493644705',reg:'entry.408068776',evaluation:'entry.1494412090'};
const SIMS=['Microsoft Flight Simulator 2020','Microsoft Flight Simulator 2024','X-Plane 12','X-Plane 11'];   // must match the form's options exactly
const DRAFT='ajPirepDraft',$=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
#pirepOverlay{position:fixed;inset:0;z-index:130;display:none;align-items:flex-start;justify-content:center;padding:max(16px,4vh) 14px;overflow-y:auto;overscroll-behavior:contain;background:#0c040af2}
#pirepOverlay.open{display:flex}
.pr-box{width:min(560px,100%);margin:auto;padding:26px;border:1px solid rgba(249,148,32,.45);border-radius:16px;background:#1f0b19;color:var(--text);font-family:var(--fb)}
.pr-head{display:flex;justify-content:space-between;align-items:flex-start;gap:14px}
.pr-head h2{margin:0;font:700 24px/1.2 var(--fd);color:var(--gold)}
.pr-box p{margin:8px 0 0;font-size:14px;line-height:1.55;color:#f5e6dad9}
.pr-box [hidden]{display:none!important}
.pr-box form{display:grid;gap:16px;margin-top:20px}
.pr-box label{display:grid;gap:6px;font-size:14px;font-weight:700}
.pr-box :is(input,select,textarea){width:100%;padding:12px;border:1px solid rgba(249,148,32,.4);border-radius:9px;background:#12060f;color:#fff;font:500 16px var(--fb)}
.pr-box textarea{min-height:120px;resize:vertical;line-height:1.5}
.pr-two{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.pr-box :is(input[name=callsign],input[name=reg]){text-transform:uppercase}
.pr-box :is(input,select,textarea,button,a):focus-visible{outline:3px solid #ffc76a;outline-offset:2px}
.pr-live{padding:13px 14px;border-radius:10px;border:1px solid #ffffff30;background:#ffffff0d;font-size:14px;line-height:1.5}
.pr-live.ok{border-color:#65e5ca;background:#65e5ca1a}.pr-live.warn{border-color:#ffbd55;background:#ffbd551f}.pr-live.bad{border-color:#ff7b7b;background:#ff7b7b1f}
.pr-live b{display:block;font-size:15px}
.pr-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.pr-btn{height:46px;padding:0 20px;border:1px solid #ffffff4d;border-radius:99px;background:#ffffff14;color:#fff;font:700 15px var(--fb);cursor:pointer}
.pr-btn.main{flex:1;border:0;background:linear-gradient(95deg,#E23661,#D9560B)}
.pr-btn:disabled{opacity:.55;cursor:default}
.pr-box a{color:#ffc76a;font-size:14px}
.nav-dock .file-nav-btn{padding:10px 13px;border:0;border-radius:7px;background:linear-gradient(95deg,#E23661,#D9560B);color:#fff;font:700 9px var(--fm);letter-spacing:.12em;cursor:pointer;white-space:nowrap;box-shadow:0 4px 18px #0008}
.nav-dock .file-nav-btn:hover{filter:brightness(1.12)}
@media(max-width:760px){.nav-dock .file-nav-btn{font-size:10px;padding:12px}.pr-box{padding:20px}}
@media(max-width:420px){.nav-dock :is(.ops-nav-btn,.handbook-nav-btn,.file-nav-btn){letter-spacing:.02em!important;padding:11px 9px!important}}
`}));
const ov=document.createElement('div');ov.id='pirepOverlay';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-labelledby','prTitle');
ov.innerHTML=`<div class="pr-box"><div class="pr-head"><h2 id="prTitle">File a PIREP</h2><button class="pr-btn" id="prClose" type="button">Close</button></div>
<p>File when you are on block and <b>before you disconnect from VATSIM</b>. Your route, times and aircraft are read from the network.</p>
<form id="prForm"><div class="pr-two"><label>Callsign<input name="callsign" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="AJV123" required></label><label>Registration<input name="reg" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="PK-AJR" required></label></div>
<div class="pr-live" id="prLive" role="status" aria-live="polite">Enter your callsign to check your flight on VATSIM.</div>
<label>Simulator<select name="sim" required>${SIMS.map(s=>'<option>'+s+'</option>').join('')}</select></label>
<label>Self-evaluation<textarea name="evaluation" maxlength="3000" placeholder="How did it go? Events, conditions, landing, what you would do differently." required></textarea></label>
<div class="pr-row"><button class="pr-btn main" id="prSend" type="submit">Send PIREP</button></div></form>
<div id="prDone" hidden><div class="pr-live" id="prResult" role="status" aria-live="polite" style="margin-top:18px"></div><div class="pr-row" style="margin-top:16px"><button class="pr-btn main" id="prTicket" type="button" hidden>View boarding pass</button><button class="pr-btn" id="prNew" type="button">File another</button></div></div>
<p><a href="${FORM}viewform" target="_blank" rel="noopener noreferrer">Use the Google Form instead</a></p></div>`;
document.body.appendChild(ov);
const form=$('prForm'),f=form.elements;let live={state:'none'},checked='',confirmRisk=false,watch=0,back=null;

/* ---------- draft: nothing typed is lost if the page closes ---------- */
const saveDraft=()=>{try{localStorage.setItem(DRAFT,JSON.stringify({callsign:f.callsign.value,reg:f.reg.value,sim:f.sim.value,evaluation:f.evaluation.value}));}catch(e){}};
function loadDraft(){try{const d=JSON.parse(localStorage.getItem(DRAFT)||'{}');['callsign','reg','evaluation'].forEach(k=>{if(d[k]&&!f[k].value)f[k].value=d[k];});if(SIMS.includes(d.sim))f.sim.value=d.sim;}catch(e){}}

// Flight plans drop the dash (PKAJR). Use the spelling from the fleet list or earlier flights when there is one.
function knownReg(v){const k=normReg(v),fleet=fleetFor(v),p=PIREPS.find(x=>x.reg&&normReg(x.reg)===k&&x.reg.includes('-'));return (fleet&&fleet.reg||p&&p.reg||v).toUpperCase();}

/* ---------- live check ---------- */
const callsign=()=>f.callsign.value.trim().toUpperCase().replace(/\s+/g,'');
function say(cls,title,text){const e=$('prLive');e.className='pr-live '+cls;e.innerHTML='<b>'+esc(title)+'</b>'+esc(text);}
async function check(){
 const cs=callsign();if(!cs){checked='';live={state:'none'};$('prLive').className='pr-live';$('prLive').textContent='Enter your callsign to check your flight on VATSIM.';return live;}
 checked=cs;say('','Checking '+cs+'…','Looking for your flight on VATSIM.');
 let next;
 try{
  const r=await fetch('https://data.vatsim.net/v3/vatsim-data.json',{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);
  const d=await r.json(),p=(d.pilots||[]).find(x=>String(x.callsign).toUpperCase()===cs);
  if(!p)next={state:'offline',cls:'bad',title:cs+' is not on VATSIM right now',text:' Check the callsign. If you have already disconnected, the flight details may come out empty.'};
  else{
   const fp=p.flight_plan,ap=fp&&typeof AIRPORT_COORDS!=='undefined'?AIRPORT_COORDS[fp.arrival]:null,km=ap?haversineKm(p.latitude,p.longitude,ap.lat,ap.lon):null;
   const route=fp?fp.departure+' to '+fp.arrival+(fp.aircraft_short?', '+fp.aircraft_short:''):'';
   if(!fp)next={state:'noplan',cls:'bad',title:'No flight plan found for '+cs,text:' Without a filed plan, the route and aircraft may come out empty.'};
   else if(p.groundspeed>40)next={state:'flying',cls:'warn',title:'You are still moving: '+route,text:' File this once you are on block at '+fp.arrival+'.'};
   else if(km!==null&&km>12)next={state:'away',cls:'warn',title:'You are not at '+fp.arrival+' yet',text:' VATSIM shows you '+Math.round(km)+' km away. File this once you are on block.'};
   else if(p.groundspeed>2)next={state:'taxi',cls:'warn',title:'You are still taxiing: '+route,text:' File this once you are parked.'};
   else next={state:'ready',cls:'ok',title:'Ready to file: '+route,text:' You are on block at '+fp.arrival+' and still connected.'};
   const reg=fp&&String(fp.remarks||'').match(/\bREG\/([A-Z0-9-]{3,9})/i);if(reg&&!f.reg.value.trim()){f.reg.value=knownReg(reg[1]);saveDraft();}
  }
 }catch(e){console.warn('[PIREP]',e);next={state:'unknown',cls:'warn',title:'VATSIM could not be reached',text:' Your flight could not be checked. You can still send the PIREP.'};}
 if(callsign()!==cs)return live;   // the callsign changed while waiting
 live=next;say(next.cls,next.title,next.text);return live;
}

/* ---------- send ---------- */
const label=t=>{$('prSend').textContent=t;};
async function send(e){
 e.preventDefault();const b=$('prSend'),cs=callsign();if(!cs||!f.reg.value.trim()||!f.evaluation.value.trim()){form.reportValidity();return;}
 b.disabled=true;
 try{
  if(!confirmRisk){label('Checking…');const r=await check();if(r.state!=='ready'){confirmRisk=true;label('Send anyway');return;}}
  label('Sending…');
  const body=new URLSearchParams({[FIELD.sim]:f.sim.value,[FIELD.callsign]:cs,[FIELD.reg]:f.reg.value.trim().toUpperCase(),[FIELD.evaluation]:f.evaluation.value.trim(),fvv:'1',pageHistory:'0'});
  const before=new Set((_sheetRows.new||[]).map(rowKey));
  await fetch(FORM+'formResponse',{method:'POST',mode:'no-cors',body});   // Google does not let other sites read the reply, so the log is checked below
  form.hidden=true;$('prDone').hidden=false;$('prTicket').hidden=true;result('','PIREP sent','Waiting for '+cs+' to appear in the flight log. This can take a minute or two.');follow(cs,before);
 }catch(err){console.warn('[PIREP]',err);say('bad','The PIREP was not sent','Check your connection and try again. Your text is saved.');label('Try again');}
 finally{b.disabled=false;}
}
const rowKey=r=>r.Callsign+'|'+r['Log Timestamp'];
function result(cls,t,x){const e=$('prResult');e.className='pr-live '+cls;e.innerHTML='<b>'+esc(t)+'</b>'+esc(x);}
function follow(cs,before){
 clearTimeout(watch);let tries=0;
 const look=async()=>{
  tries++;await fetchPIREPs().catch(()=>{});
  const row=(_sheetRows.new||[]).find(r=>String(r.Callsign).toUpperCase()===cs&&!before.has(rowKey(r)));
  if(row){
   try{localStorage.setItem(DRAFT,JSON.stringify({callsign:cs,reg:f.reg.value,sim:f.sim.value}));}catch(e){}
   f.evaluation.value='';rebuildUI();const p=PIREPS.find(x=>x.flight===row.Callsign&&x._rawTimestamp===row['Log Timestamp']);
   result('ok','Logged: '+cs,p?p.origin.icao+' to '+p.dest.icao+', '+p.airtime+'. Nice flight!':'It is in the log, but its airports were not recognised, so it cannot be drawn on the globe.');
   if(p){$('prTicket').hidden=false;$('prTicket').onclick=()=>{close();openDetail(PIREPS.indexOf(p));Ticket.open(p);};}
   return;
  }
  if(tries<12)watch=setTimeout(look,15000);
  else result('warn','Sent, but not in the log yet','The site has not seen '+cs+' in the log after three minutes. Check the sheet before filing it again, so it is not logged twice. Your text is saved.');
 };
 watch=setTimeout(look,12000);
}

/* ---------- open and close ---------- */
function reset(){form.hidden=false;$('prDone').hidden=true;confirmRisk=false;label('Send PIREP');}
function open(){back=document.activeElement;reset();loadDraft();ov.classList.add('open');f.callsign.focus();if(callsign())check();}
function close(){ov.classList.remove('open');back?.focus?.({preventScroll:true});}
form.addEventListener('submit',send);form.addEventListener('input',()=>{saveDraft();if(confirmRisk){confirmRisk=false;label('Send PIREP');}});
f.callsign.addEventListener('change',()=>{if(callsign()!==checked)check();});
$('prClose').addEventListener('click',close);$('prNew').addEventListener('click',()=>{clearTimeout(watch);reset();f.callsign.focus();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&ov.classList.contains('open')){e.stopImmediatePropagation();close();}},true);
const btn=document.createElement('button');btn.className='file-nav-btn';btn.textContent='+ FILE PIREP';btn.addEventListener('click',open);document.querySelector('.nav-dock')?.prepend(btn);
window.FilePirep={open,close};
})();
