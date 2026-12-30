/* Boarding passes: draws the Abel Jets First Class ticket for any PIREP on a canvas.
   The artwork keeps the coordinates of the original 3698x1252 design; only the flight details are typed in. */
(()=>{'use strict';
const A='./assets/ticket/',FONT='"Eina 01","Eina01","Eina 03","Eina03","Eina","Plus Jakarta Sans",sans-serif';
const TYPES={A20N:'Airbus A320-200neo',A21N:'Airbus A321-200neo',A319:'Airbus A319-100',A320:'Airbus A320-200',A321:'Airbus A321-200',A332:'Airbus A330-200',A333:'Airbus A330-300',A339:'Airbus A330-900neo',A346:'Airbus A340-600',A359:'Airbus A350-900XWB',A35K:'Airbus A350-1000XWB',A388:'Airbus A380-800',A306:'Airbus A300-600',B722:'Boeing 727-200Adv',B737:'Boeing 737-700',B738:'Boeing 737-800',B739:'Boeing 737-900ER',B38M:'Boeing 737-MAX8',B748:'Boeing 747-8i',B772:'Boeing 777-200ER',B77L:'Boeing 777-200LR',B77W:'Boeing 777-300ER',B788:'Boeing 787-8',B789:'Boeing 787-9',B78X:'Boeing 787-10',AT46:'ATR 42-600',AT76:'ATR 72-600',BCS3:'Airbus A220-300',MD11:'McDonnell Douglas MD-11',MD82:'McDonnell Douglas MD-82',DC3:'Douglas DC-3',RJ85:'Avro RJ85',F70:'Fokker 70',F100:'Fokker 100',E170:'Embraer E170',CRJ7:'Bombardier CRJ-700',CRJ9:'Bombardier CRJ-900',C208:'Cessna 208 Caravan',C700:'Cessna Citation Longitude',C750:'Cessna Citation X',PC12:'Pilatus PC-12',BE20:'Beechcraft King Air 200',BN2P:'Britten-Norman BN-2 Islander',P180:'Piaggio P.180 Avanti',F18S:'Boeing F/A-18 Super Hornet'};
const typeName=t=>{t=String(t||'').trim();if(/^MD-?11F?$/i.test(t))return TYPES.MD11;if(/^(McDonnell-Douglas MD-11|A321neo)$/i.test(t))return /11/.test(t)?TYPES.MD11:TYPES.A21N;return TYPES[t.toUpperCase()]||t;};
// "Thomas Siahaan RCTP" is a name followed by the pilot's home airport.
const pilotName=n=>String(n||'').replace(/\s+[A-Z]{4}$/,'').trim()||String(n||'');
const shortAirport=n=>String(n||'').replace(/\s*\b(international|intl\.?|airport)\b/gi,'').replace(/\s{2,}/g,' ').trim()||String(n||'');
// Built from the text in the log, so the same flight has the same link in every time zone.
const flightId=p=>(p.flight||'FLT').replace(/[^A-Za-z0-9]/g,'')+'-'+String(p._rawTimestamp||p.date||'').replace(/\D/g,'').slice(0,14);
const flightUrl=p=>location.origin+location.pathname+'?f='+flightId(p);
window.AJ={typeName,pilotName,shortAirport,flightId,flightUrl};

let art=null;
function loadArt(){
 const img=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error('Could not load '+src));i.src=src;});
 return art=art||Promise.all([fetch(A+'parts.json').then(r=>{if(!r.ok)throw Error('Could not load the ticket artwork');return r.json();}),img(A+'bg.webp'),img(A+'qr-lion.webp'),
  new Promise((ok,no)=>{if(window.qrcode)return ok();const s=document.createElement('script');s.src='./vendor/qrcode.js';s.onload=ok;s.onerror=no;document.head.appendChild(s);}),
  ...['800 40px','700 40px','600 40px','500 40px'].map(f=>document.fonts?.load(f+' "Plus Jakarta Sans"').catch(()=>{}))])
  .then(([parts,bg,lion])=>{for(const k in parts)parts[k].path=new Path2D(parts[k].d);return {parts,bg,lion};}).catch(e=>{art=null;throw e;});
}
function details(p){
 const words=pilotName(p.pilot).split(/\s+/),d=new Date(p._rawTimestamp||p.date||''),z=t=>/^\d{1,2}:\d{2}/.test(t||'')?t.replace(/^(\d):/,'0$1:')+'Z':'';
 return{name:(words.length>1?words[words.length-1]+' / '+words[0]:words[0]).toUpperCase(),
  date:Number.isNaN(d.getTime())?'':d.toLocaleDateString('en-GB',{day:'2-digit',month:'short'}).replace(/[^\w]/g,'').slice(0,5).toUpperCase()+' '+d.getFullYear(),
  dep:z(p.dep),arr:z(p.arr),from:p.origin.icao+' | '+shortAirport(p.origin.name),to:p.dest.icao+' | '+shortAirport(p.dest.name),aircraft:typeName(p.aircraft)};
}
function painter(g,s,parts){
 const text=(str,x,y,size,weight,max,align='center')=>{g.fillStyle='#fff';g.textAlign=align;let z=size;do{g.font=weight+' '+z+'px '+FONT;}while(g.measureText(str).width>max&&(z-=1)>size*.4);
  if(g.measureText(str).width>max){while(str.length>4&&g.measureText(str+'…').width>max)str=str.slice(0,-1);str+='…';}g.fillText(str,x,y);};
 // place(part, x, y, width): put a vector part so that its box starts at x,y
 const place=(n,x,y,w,color='#fff')=>{const q=parts[n],k=w?w/q.box[2]:1;g.save();g.translate(x,y);g.scale(k,k);g.translate(-q.box[0],-q.box[1]);g.fillStyle=color;g.fill(q.path);g.restore();return q.box[3]*k;};
 const box=(x,y,w,h,r,c)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();};
 return{text,place,box,home:(n,c)=>place(n,parts[n].box[0],parts[n].box[1],0,c)};
}
function drawQr(g,url,x,y,size,lion){
 const q=window.qrcode(0,'M');q.addData(url);q.make();const n=q.getModuleCount(),pad=2,m=size/(n+pad*2);
 g.fillStyle='#fff';g.beginPath();g.roundRect(x,y,size,size,size*.07);g.fill();g.fillStyle='#111';
 for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))g.fillRect(x+(c+pad)*m,y+(r+pad)*m,m+.4,m+.4);
 const k=size*.2;g.fillStyle='#fff';g.fillRect(x+(size-k)/2,y+(size-k)/2,k,k);g.drawImage(lion,x+(size-k)/2,y+(size-k)/2,k,k);
}
const plane=(P,g,x,y,w)=>{const h=P.place('plane',x,y,w,'#EFECEC');const f=g.createLinearGradient(x-w*.43,0,x+w*.6,0);f.addColorStop(0,'#fff0');f.addColorStop(1,'#fff');g.fillStyle=f;g.beginPath();g.moveTo(x-w*.43,y+h*.955);g.lineTo(x+w*.6,y+h*.91);g.lineTo(x+w*.6,y+h);g.fill();return h;};
const gold=(g,x0,x1)=>{const f=g.createLinearGradient(x0,0,x1,0);f.addColorStop(0,'#F5AC27');f.addColorStop(1,'#8F6417');return f;};

function wide(g,W,p,{parts,bg,lion}){           // the original design
 const s=W/3664,d=details(p),P=painter(g,s,parts);g.save();g.scale(s,s);g.translate(-17,0);
 g.beginPath();g.roundRect(17,0,3664,1217,50);g.clip();
 g.drawImage(bg,17,0,3664,1217);g.fillStyle=gold(g,-1073,5104);g.fillRect(17,0,3664,254);g.fillStyle='#fff';g.fillRect(17,254,3664,45);
 ['lion','wordmark','alliance','first','welcome','enjoy','hash','url','member'].forEach(n=>P.home(n));
 P.text(d.name,244,733,146,800,1440,'left');
 P.text(p.flight+' | '+d.date,2330,465,60,700,1180);P.text(d.from,2330,543,56,600,1180);P.text(d.dep,2330,610,42,600,1180);
 plane(P,g,2159,691,581);P.text(d.aircraft,2733,894,34,600,720,'right');P.text(p.airtime||'',1912,894,34,600,280,'left');
 P.text(d.to,2330,1008,56,600,1180);P.text(d.arr,2330,1070,42,600,1180);
 P.box(3092,391,435,540,35,'#D56A52');P.box(3092,824,435,107,35,'#fff');drawQr(g,p.url||flightUrl(p),3128,427,363,lion);P.home('scan','#252525');
 g.restore();
}
function tall(g,W,p,{parts,bg,lion}){           // same pieces, stacked for phones and stories (1080x1920)
 const s=W/1080,d=details(p),P=painter(g,s,parts);g.save();g.scale(s,s);g.beginPath();g.roundRect(0,0,1080,1920,48);g.clip();
 g.save();g.translate(1080,0);g.rotate(Math.PI/2);g.drawImage(bg,0,0,1920,1080);g.restore();
 g.fillStyle=gold(g,-300,1500);g.fillRect(0,0,1080,190);g.fillStyle='#fff';g.fillRect(0,190,1080,26);
 P.place('lion',56,42,102);P.place('wordmark',184,74,380);P.place('first',706,74,318);
 P.place('welcome',64,282,470);P.text(d.name,64,452,96,800,952,'left');P.place('enjoy',64,494,620);
 P.text(p.flight+' | '+d.date,540,668,50,700,952);
 P.text(p.origin.icao,64,830,132,800,430,'left');P.text(p.dest.icao,1016,830,132,800,430,'right');
 P.text(shortAirport(p.origin.name),64,886,34,600,440,'left');P.text(shortAirport(p.dest.name),1016,886,34,600,440,'right');
 P.text(d.dep,64,938,36,700,300,'left');P.text(d.arr,1016,938,36,700,300,'right');
 plane(P,g,330,990,470);P.text(d.aircraft,540,1168,36,600,900);P.text([p.reg,p.airtime].filter(Boolean).join('  |  '),540,1218,32,600,900);
 g.strokeStyle='#ffffffb0';g.lineWidth=5;g.setLineDash([4,18]);g.lineCap='round';g.beginPath();g.moveTo(50,1290);g.lineTo(1030,1290);g.stroke();g.setLineDash([]);
 g.globalCompositeOperation='destination-out';[0,1080].forEach(x=>{g.beginPath();g.arc(x,1290,34,0,7);g.fill();});g.globalCompositeOperation='source-over';
 P.box(362,1344,356,430,32,'#D56A52');P.box(362,1686,356,88,32,'#fff');drawQr(g,p.url||flightUrl(p),390,1372,300,lion);P.place('scan',433,1712,214,'#252525');
 P.place('member',64,1836,330);P.place('url',600,1834,416);
 g.restore();
}
const label=p=>'Boarding pass '+p.flight+', '+pilotName(p.pilot)+', '+p.origin.icao+' to '+p.dest.icao;
async function draw(cv,p,isTall,W){const a=await loadArt();cv.width=W;cv.height=Math.round(isTall?W*1920/1080:W*1217/3664);const g=cv.getContext('2d');g.textBaseline='alphabetic';(isTall?tall:wide)(g,W,p,a);cv.setAttribute('role','img');cv.setAttribute('aria-label',label(p));}

/* ---------- viewer ---------- */
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
.tk-mini{display:block;width:100%;padding:0;margin:0 0 12px;border:0;background:none;cursor:pointer;text-align:left}
.tk-mini canvas{display:block;width:100%;height:auto;aspect-ratio:3664/1217;border-radius:5px;box-shadow:0 6px 18px #0007;transition:transform .25s}
.tk-mini:hover canvas{transform:translateY(-2px) scale(1.012)}
.tk-mini span{display:block;margin-top:8px;font:700 11px var(--fm);letter-spacing:.06em;color:var(--gold)}
.tk-mini:focus-visible,.tk-btn:focus-visible{outline:3px solid #ffc76a;outline-offset:3px}
#tkOverlay{position:fixed;inset:0;z-index:10040;display:none;flex-direction:column;align-items:center;justify-content:center;gap:20px;padding:16px;background:radial-gradient(circle at 50% 30%,#5a1f3dcc,transparent 60%),#0b040af0;backdrop-filter:blur(14px);perspective:1600px}
#tkOverlay.open{display:flex}
#tkCard{display:block;max-width:100%;filter:drop-shadow(0 24px 40px #000a);transform:rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));transition:transform .18s ease-out}
.tk-row{position:relative;z-index:1;transform:translateZ(1px);display:flex;flex-wrap:wrap;justify-content:center;gap:10px}
.tk-btn{height:44px;padding:0 18px;border:1px solid #ffffff4d;border-radius:99px;background:#ffffff1a;color:#fff;font:700 14px var(--fb);cursor:pointer}
.tk-btn:hover{background:#ffffff33}.tk-btn.main{background:#fff;color:#811F5E}
.tk-btn:disabled{opacity:.5}
#tkMsg{min-height:18px;margin:0;font:600 13px var(--fb);color:#f7e6f0}
@media(prefers-reduced-motion:no-preference){#tkCard.print{animation:tkPrint 1s cubic-bezier(.2,.8,.2,1) both}}
@keyframes tkPrint{from{opacity:0;clip-path:inset(0 100% 0 0);translate:-60px 0}to{opacity:1;clip-path:inset(-40px);translate:0 0}}
`}));
const ov=document.createElement('div');ov.id='tkOverlay';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Boarding pass');
ov.innerHTML='<canvas id="tkCard"></canvas><div class="tk-row"><button class="tk-btn main" id="tkShare">Share ticket</button><button class="tk-btn" id="tkLink">Copy flight link</button><button class="tk-btn" id="tkClose">Close</button></div><p id="tkMsg" role="status" aria-live="polite"></p>';
document.body.appendChild(ov);
const $=id=>document.getElementById(id),card=$('tkCard');let cur=null,back=null;
const isTall=()=>innerWidth<760&&innerHeight>innerWidth;
async function paint(){
 const t=isTall(),w=t?Math.min(innerWidth-32,(innerHeight-150)*1080/1920):Math.min(1200,innerWidth-48,(innerHeight-150)*3664/1217);
 card.style.width=Math.floor(w)+'px';await draw(card,cur,t,Math.round(w*Math.min(3,Math.max(2,devicePixelRatio||1))));
}
async function open(p){cur=p;back=document.activeElement;$('tkMsg').textContent='';ov.classList.add('open');card.classList.remove('print');card.style.visibility='hidden';
 try{await paint();card.style.visibility='visible';void card.offsetWidth;card.classList.add('print');$('tkShare').focus({preventScroll:true});}catch(e){console.warn('[Ticket]',e);$('tkMsg').textContent='The ticket could not be loaded. Check your connection and try again.';}}
function close(){ov.classList.remove('open');cur=null;back?.focus?.({preventScroll:true});}
async function share(){
 const b=$('tkShare'),p=cur;b.disabled=true;
 try{
  const c=document.createElement('canvas'),t=isTall();await draw(c,p,t,t?1080:2400);const blob=await new Promise(r=>c.toBlob(r,'image/png'));if(!blob)throw Error('no image');
  const file=new File([blob],'boarding-pass-'+flightId(p)+'.png',{type:'image/png'});
  const save=()=>{const u=URL.createObjectURL(blob),l=document.createElement('a');l.href=u;l.download=file.name;l.click();setTimeout(()=>URL.revokeObjectURL(u),1500);$('tkMsg').textContent='Ticket saved as an image.';};
  if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:label(p)});}catch(e){if(e.name!=='AbortError')save();}}else save();
 }catch(e){console.warn('[Ticket]',e);$('tkMsg').textContent='The ticket could not be exported. Please try again.';}finally{b.disabled=false;}
}
async function copy(){const u=flightUrl(cur);try{await navigator.clipboard.writeText(u);$('tkMsg').textContent='Link copied. It opens this exact flight.';}catch(e){$('tkMsg').textContent=u;}}
$('tkShare').addEventListener('click',share);$('tkLink').addEventListener('click',copy);$('tkClose').addEventListener('click',close);
ov.addEventListener('click',e=>{if(e.target===ov)close();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&ov.classList.contains('open')){e.stopImmediatePropagation();close();}},true);
window.addEventListener('resize',()=>{if(cur)paint().catch(()=>{});});
if(matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches){
 ov.addEventListener('pointermove',e=>{const r=card.getBoundingClientRect();card.style.setProperty('--ry',((e.clientX-r.left)/r.width-.5)*7+'deg');card.style.setProperty('--rx',(.5-(e.clientY-r.top)/r.height)*5+'deg');});
}
// Small ticket at the top of the flight details panel.
function mount(host,p){
 const b=document.createElement('button');b.type='button';b.className='tk-mini';b.innerHTML='<canvas></canvas><span>VIEW BOARDING PASS</span>';b.addEventListener('click',()=>open(p));host.prepend(b);
 draw(b.firstChild,p,false,900).catch(e=>{console.warn('[Ticket]',e);b.remove();});
}
window.Ticket={open,close,mount,draw};
})();
