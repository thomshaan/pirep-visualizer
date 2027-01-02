/* In-flight entertainment: the picture that goes into OBS. Settings come from ife-control.html. */
(()=>{'use strict';
const $=id=>document.getElementById(id),{esc,vec,dot,norm,angle,along,km,span,level}=IFE,RAD=Math.PI/180;
const FONT='"Eina 01","Eina","Plus Jakarta Sans",sans-serif',forced=new URLSearchParams(location.search).get('look');
// ?look=overlay or ?look=full fixes the look of one source; otherwise the control panel decides.
const overlay=()=>(forced||IFE.state.look)!=='full';   // off hides either look
let W=1920,H=1080,TOP=104,LOW=188,CX=W/2,CY=TOP+(H-TOP-LOW)/2,Z=1;   // size of the map picture and its lettering
function dress(){
 const o=overlay();document.documentElement.classList.toggle('overlay',o);document.documentElement.classList.toggle('left',IFE.state.side==='left');document.documentElement.classList.toggle('off',IFE.state.look==='off');for(const b of['top','bottom','off'])document.documentElement.classList.toggle('bar-'+b,IFE.state.bar===b);document.documentElement.classList.toggle('nopanel',!IFE.state.panel);document.documentElement.style.setProperty('--size',{s:.6,m:.75,l:1}[IFE.state.size]||.75);
 if((W===1920)===!o)return false;
 [W,H,TOP,LOW,Z]=o?[660,430,0,64,.95]:[1920,1080,104,188,1];CX=W/2;CY=TOP+(H-TOP-LOW)/2;for(const c of['mapA','mapB']){$(c).width=W;$(c).height=H;}return true;
}
dress();
let me=null,mates=[],pilots=[],reached=false,world=null,place=null,next=null;
const fit=()=>{const k=Math.min(innerWidth/1920,innerHeight/1080);for(const e of['stage','show'])$(e).style.transform='scale('+k+') translate(-50%,-50%)';};fit();addEventListener('resize',fit);

/* ---------- world: outlines, names of what is below ---------- */
function open(r){const lat=[],lon=[];let x=r[0],y=r[1];lon.push(x/50);lat.push(y/50);for(let i=2;i<r.length;i+=2){x+=r[i];y+=r[i+1];lon.push(x/50);lat.push(y/50);}
 const box=[Math.min(...lon),Math.min(...lat),Math.max(...lon),Math.max(...lat)];return{lat,lon,box};}
async function loadWorld(){
 const d=await(await fetch('./assets/ife/world.json')).json();const set=l=>l.map(x=>({name:x[0],kind:x[2],rings:x[1].map(open)}));
 world={countries:set(d.countries),seas:set(d.seas),regions:set(d.regions),cities:d.cities};
 world.countries.forEach(c=>c.rings.forEach(r=>{r.v=r.lat.map((la,i)=>vec(la,r.lon[i]));}));
 const img=new Image();img.src='./assets/ife/earth.webp';await img.decode();const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);world.tex=g.getImageData(0,0,c.width,c.height);
}
function inside(shape,lat,lon){let hit=false;for(const r of shape.rings){const b=r.box;if(lon<b[0]||lon>b[2]||lat<b[1]||lat>b[3])continue;for(let i=0,j=r.lat.length-1;i<r.lat.length;j=i++)if((r.lat[i]>lat)!==(r.lat[j]>lat)&&lon<(r.lon[j]-r.lon[i])*(lat-r.lat[i])/(r.lat[j]-r.lat[i])+r.lon[i])hit=!hit;}return hit;}
function below(p){
 const c=world.countries.find(x=>inside(x,p.lat,p.lon));
 if(c){const r=world.regions.find(x=>inside(x,p.lat,p.lon));return r&&r.name!==c.name?{title:r.name,sub:c.name,land:true,key:r.name}:{title:c.name,sub:'',land:true,key:c.name};}
 const s=world.seas.find(x=>inside(x,p.lat,p.lon));const n=s?s.name.replace(/\b[A-Z]{3,}\b/g,w=>w[0]+w.slice(1).toLowerCase()):'Open sea';return{title:n,sub:'',land:false,key:n};
}
function look(){
 if(!world||!me)return;place=below(me);
 let best=null;for(const c of world.cities){if(c[3]<150)continue;const d=km(me,{lat:c[1],lon:c[2]});if(d<450){const s=d/Math.sqrt(c[3]);if(!best||s<best.s)best={s,d,c};}}
 if(best){const rel=(IFE.bearing(me,{lat:best.c[1],lon:best.c[2]})-me.heading+360)%360;place.near=best.c[0]+(best.d<25?' is right below us':' is '+Math.round(best.d/5)*5+' km '+(rel<35||rel>325?'ahead':rel<145?'to the right':rel>215?'to the left':'behind us'));}
 next=null;if(me.to&&me.left>120&&me.speed>90)for(let d=40;d<me.left;d+=40){const b=below(along(me,me.to,d/me.left));if(b.key!==place.key&&b.key!==place.sub&&b.sub!==place.key&&b.title!=='Open sea'){next={title:b.title,minutes:d/(me.speed*1.852/60)};break;}}
}

/* ---------- map: the globe seen from straight above, drawn once per view ---------- */
const views={};
function drawMap(cv,centre,R){
 const base=document.createElement('canvas');base.width=W;base.height=H;let g=base.getContext('2d');const C=vec(centre.lat,centre.lon),E=norm([-C[1],C[0],0]),N=[C[1]*E[2]-C[2]*E[1],C[2]*E[0]-C[0]*E[2],C[0]*E[1]-C[1]*E[0]],S=IFE.sun(),T=world.tex,tw=T.width,th=T.height,td=T.data;
 const w=W/2,h=H/2,im=new ImageData(w,h),o=im.data;
 for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k+=4){
  const x=(i*2-CX)/R,y=(CY-j*2)/R,q=x*x+y*y;o[k+3]=255;
  if(q>=1){const a=Math.exp(-(Math.sqrt(q)-1)*R/46);o[k]=22+90*a;o[k+1]=7+60*a;o[k+2]=18+130*a;continue;}
  const z=Math.sqrt(1-q),px=x*E[0]+y*N[0]+z*C[0],py=x*E[1]+y*N[1]+z*C[1],pz=x*E[2]+y*N[2]+z*C[2];
  const u=(Math.atan2(py,px)/(2*Math.PI)+.5)*tw-.5,v=(.5-Math.asin(pz)/Math.PI)*th-.5,u0=Math.floor(u),v0=Math.max(0,Math.min(th-2,Math.floor(v))),fu=u-u0,fv=Math.max(0,Math.min(1,v-v0)),a0=(v0*tw+(u0+tw)%tw)*4,a1=(v0*tw+(u0+1+tw)%tw)*4,b0=a0+tw*4,b1=a1+tw*4;
  const day=Math.max(0,Math.min(1,(px*S[0]+py*S[1]+pz*S[2]+.12)/.3)),m=(.4+.56*day)*(.62+.38*Math.min(1,z*2.2));
  for(let c=0;c<3;c++){const t=(td[a0+c]*(1-fu)+td[a1+c]*fu)*(1-fv)+(td[b0+c]*(1-fu)+td[b1+c]*fu)*fv;o[k+c]=t*m+(1-day)*(c===1?4:22);}
 }
 const small=document.createElement('canvas');small.width=w;small.height=h;small.getContext('2d').putImageData(im,0,0);g.imageSmoothingQuality='high';g.drawImage(small,0,0,W,H);
 const at=v=>[CX+dot(v,E)*R,CY-dot(v,N)*R,dot(v,C)],pt=p=>at(vec(p.lat,p.lon));
 g.lineJoin=g.lineCap='round';g.strokeStyle='#ffffffa6';g.lineWidth=1.6;g.beginPath();
 world.countries.forEach(c=>c.rings.forEach(r=>{let pen=false;for(const v of r.v){if(dot(v,C)<.02){pen=false;continue;}const x=CX+dot(v,E)*R,y=CY-dot(v,N)*R;if(x<-90||x>W+90||y<-90||y>H+90){pen=false;continue;}pen?g.lineTo(x,y):g.moveTo(x,y);pen=true;}}));g.stroke();
 const show=cv.getContext('2d');
 // t runs from 0 to 1: the flown part draws itself behind the aircraft, then the rest fades in.
 views[cv.id]=t=>{
 g=show;g.globalAlpha=1;g.drawImage(base,0,0);g.lineJoin=g.lineCap='round';const go=Math.min(1,t/.75),rest=Math.max(0,(t-.75)/.25);
 const line=(a,b,width,color,dash)=>{const n=90;g.strokeStyle=color;g.lineWidth=width;g.setLineDash(dash||[]);g.beginPath();let pen=false;for(let i=0;i<=n;i++){const p=pt(along(a,b,i/n));if(p[2]<0){pen=false;continue;}pen?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]);pen=true;}g.stroke();g.setLineDash([]);};
 const boxes=[[0,0,W,TOP+8],[0,H-LOW-8,W,LOW+8],...(TOP?[[40,130,800,190]]:[])],free=(x,y,w,h)=>x>10&&x+w<W-10&&!boxes.some(b=>x<b[0]+b[2]&&x+w>b[0]&&y<b[1]+b[3]&&y+h>b[1]);
 function label(txt,p,size,opt={}){size*=Z;g.font=(opt.weight||700)+' '+size+'px '+FONT;const w=g.measureText(txt).width+(opt.fill?28:8),h=size*1.45;for(const[dx,dy]of[[20,-h/2],[-w-20,-h/2],[-w/2,-h-20],[-w/2,20],[34,-h-26],[34,26],...(opt.far?[[-w-34,-h-26],[-w-34,26],[-w/2,-h-74],[-w/2,74],[70,-h-70],[-w-70,70]]:[])]){const x=p[0]+dx,y=p[1]+dy;if(free(x,y,w,h)){boxes.push([x-4,y-2,w+8,h+4]);if(opt.fill){g.fillStyle=opt.fill;g.beginPath();g.roundRect(x,y,w,h,8);g.fill();}g.textBaseline='middle';g.fillStyle=opt.color||'#fff';if(!opt.fill){g.strokeStyle='#14050fcc';g.lineWidth=6;g.strokeText(txt,x+4,y+h/2+1);}g.fillText(txt,x+(opt.fill?14:4),y+h/2+1);return true;}}return false;}
 const plane=(f,size,color)=>{size*=TOP?1:.72;const p=pt(f);if(p[2]<.03)return null;const q=pt(along(f,{lat:Math.max(-89,Math.min(89,f.lat+Math.cos(f.heading*RAD))),lon:f.lon+Math.sin(f.heading*RAD)/Math.max(.05,Math.cos(f.lat*RAD))},.5));g.save();g.translate(p[0],p[1]);g.rotate(Math.atan2(q[1]-p[1],q[0]-p[0])+Math.PI/2);g.scale(size/64,size/64);g.beginPath();[[0,-30],[4,-21],[4,-7],[27,8],[27,14],[4,7],[3,19],[10,25],[10,29],[0,26],[-10,29],[-10,25],[-3,19],[-4,7],[-27,14],[-27,8],[-4,-7],[-4,-21]].forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.lineWidth=7;g.strokeStyle='#2a0a1f';g.stroke();g.fillStyle=color;g.fill();g.restore();boxes.push([p[0]-size/2,p[1]-size/2,size,size]);return p;};
 const tip=me.from&&go<1?{...me,...along(me.from,me,Math.max(.001,go))}:me;if(me.from){line(me.from,tip,13*Z,'#2a0a1fb0');line(me.from,tip,7*Z,'#ff8a1f');}g.globalAlpha=rest;if(me.to){line(me,me.to,12,'#2a0a1f90');line(me,me.to,6,'#ffffff',[4,18]);}
 const crew=mates.filter(m=>m.f&&m.f.callsign!==me.callsign).map(m=>[m,plane(m.f,64,'#8ff0cf')]).filter(x=>x[1]);
 [me.from,me.to].forEach(a=>{if(!a)return;const p=pt(a);if(p[2]<.03)return;g.beginPath();g.arc(p[0],p[1],11*Z,0,7);g.fillStyle='#fff';g.fill();g.lineWidth=6;g.strokeStyle='#c1236b';g.stroke();label(a.city,p,34,{fill:'#fff',color:'#2a0a1f',weight:800});});
 g.globalAlpha=1;plane(tip,92,'#ffc02e');g.globalAlpha=rest;
 crew.forEach(([m,p])=>label(m.name,p,32,{fill:'#0d4a3a',weight:800,far:true}));
 let n=0;for(const c of world.cities){if(n>=(TOP?16:5)||c[3]<(R>800?150:900))break;const p=pt({lat:c[1],lon:c[2]});if(p[2]<.12||p[0]<20||p[0]>W-20||p[1]<TOP||p[1]>H-LOW)continue;if(c[0]===(me.to&&me.to.city)||c[0]===(me.from&&me.from.city))continue;if(label(c[0],p,27,{weight:600})){g.beginPath();g.arc(p[0],p[1],5,0,7);g.fillStyle='#fff';g.fill();n++;}}
 g.globalAlpha=1;
 };views[cv.id](1);
}
// Runs step(0..1) every frame, and still lands on 1 when the browser has stopped drawing frames.
function glide(ms,step){const t0=performance.now();let over=false;const go=()=>{if(over)return;const t=Math.min(1,(performance.now()-t0)/ms);over=t>=1;if(step(t)===false)over=true;},f=()=>{go();if(!over)requestAnimationFrame(f);};f();IFE.after(ms+60,go);}
function flyIn(id){const v=views[id];if(v)glide(2200,t=>{if(views[id]!==v)return false;v(t<1?1-Math.pow(1-t,3):1);});}
function drawMaps(){
 if(!world||!me)return;
 const pts=[me.from,me,me.to].filter(Boolean).map(p=>vec(p.lat,p.lon));let c=norm(pts.reduce((a,b)=>a.map((x,i)=>x+b[i]),[0,0,0]));if(me.from&&me.to){const m=along(me.from,me.to,.5);c=vec(m.lat,m.lon);}
 const far=Math.max(.06,...pts.map(p=>angle(p,c))),mid=IFE.geo(c);
 drawMap($('mapA'),{lat:mid[0],lon:mid[1]},(q=>far>1.35?q*1.06:Math.min(q*9,Math.max(q*1.08,q/Math.sin(far))))((H-TOP-LOW)*.45));
 const ahead=me.to&&me.left>300?along(me,me.to,Math.min(.45,420/me.left)):me;drawMap($('mapB'),ahead,TOP?2300:900);
}

/* ---------- words on the screens ---------- */
const PHASE={boarding:'Welcome on board',climb:'Climbing to cruise',cruise:'Cruising',descent:'On our way down',landing:'Landing shortly',arrived:'Welcome to '};
function head(){
 let t=IFE.state.callsign&&me?me.callsign+(me.type?', '+AJ.typeName(me.type):''):'';
 if(me){t=PHASE[me.phase]+(me.phase==='arrived'?(me.to?me.to.city:'our destination'):me.phase==='cruise'?' at '+level(me):'')+(t?'   |   '+t:'');}
 $('head').textContent=t;
 const f=$('journey');f.hidden=!(me&&me.from&&me.to);
 if(!f.hidden){const pc=me.phase==='boarding'?0:me.phase==='arrived'?100:Math.max(1,Math.min(99,me.done/(me.done+me.left)*100));
  const route=me.callsign+me.from.icao+me.to.icao;
  if(f.dataset.route!==route){f.dataset.route=route;f.innerHTML='<div><b>'+esc(me.from.icao)+'</b><small></small></div><div class="track"><span></span><i style="width:0"></i><svg viewBox="0 0 64 64" style="left:0"><path transform="rotate(90 32 32)" d="M32 2l4 9v14l23 15v6L36 39l-1 12 7 6v4l-10-3-10 3v-4l7-6-1-12L5 46v-6l23-15V11z"/></svg></div><div><b>'+esc(me.to.icao)+'</b><small></small></div>';f.offsetWidth;f.classList.add('first');setTimeout(()=>f.classList.remove('first'),2600);}
  const q=x=>f.querySelector(x);f.querySelectorAll('small')[0].textContent=me.from.city+', '+IFE.localTime(me.from);f.querySelectorAll('small')[1].textContent=me.to.city+', '+IFE.localTime(me.to);
  q('.track span').textContent=me.minutes!==null?span(me.minutes)+' to go':me.phase==='arrived'?'Thank you for flying with us':'';q('.track i').style.width=q('.track svg').style.left=pc+'%';}
}
function profile(){
 const t=me.done+me.left,x=d=>40+d/t*1720,top=70,low=270,up=Math.min(t*.3,Math.max(90,me.alt/1000*8)),dn=Math.min(t*.35,Math.max(90,me.alt/1000*3*1.852+18)),p=me.done,y=me.phase==='climb'?low-(low-top)*Math.min(1,p/up):me.phase==='descent'||me.phase==='landing'?top+(low-top)*Math.max(0,1-me.left/dn):me.ground?low:top;
 const line='M'+x(0)+' '+low+'C'+x(up*.5)+' '+low+' '+x(up*.5)+' '+top+' '+x(up)+' '+top+'L'+x(t-dn)+' '+top+'C'+x(t-dn*.5)+' '+top+' '+x(t-dn*.5)+' '+low+' '+x(t)+' '+low;
 return'<svg class="profile" viewBox="0 0 1800 330" preserveAspectRatio="xMidYMax meet"><defs><linearGradient id="pg"><stop stop-color="#e23661"/><stop offset="1" stop-color="#ff7e00"/></linearGradient><clipPath id="pc"><rect width="'+x(p)+'" height="330"/></clipPath></defs><path d="'+line+'" fill="none" stroke="#ffffff55" stroke-width="7" stroke-dasharray="3 17" stroke-linecap="round"/><path d="'+line+'" clip-path="url(#pc)" fill="none" stroke="url(#pg)" stroke-width="10" stroke-linecap="round"/><path d="M40 288H1760" stroke="#ffffff66" stroke-width="3"/><g fill="#fff" font-size="30" font-weight="600"><text x="40" y="326">'+esc(me.from.city)+'</text><text x="1760" y="326" text-anchor="end">'+esc(me.to.city)+'</text></g><g transform="translate('+x(p)+' '+y+') rotate(90) scale(1.15) translate(-32 -32)"><path fill="#ffc02e" stroke="#2a0a1f" stroke-width="3" d="M32 2l4 9v14l23 15v6L36 39l-1 12 7 6v4l-10-3-10 3v-4l7-6-1-12L5 46v-6l23-15V11z"/></g></svg>';
}
function info(){
 if(!me)return;const eta=me.minutes!==null?Date.now()+me.minutes*6e4:null,n=[['Altitude',Math.round(me.alt/100)*100,' ft'],['Ground speed',Math.round(me.speed*1.852),' km/h'],['Flown so far',me.done!==null?Math.round(me.done):'Not known',' km'],['Still to go',me.left!==null?Math.round(me.left):'Not known',' km']];
 $('info').innerHTML='<div class="big"><small>'+(eta?'Time to destination, about':'Our flight today')+'</small><b>'+(eta?span(me.minutes):esc(me.callsign))+'</b><p>'+(eta&&me.to?'Landing around '+IFE.localTime(me.to,eta)+' in '+esc(me.to.city):me.to?'To '+esc(me.to.city):'')+'</p></div><div class="nums">'+n.map(x=>'<div><small>'+x[0]+'</small><b data-k="'+x[0]+'" data-v="'+x[1]+'" data-u="'+x[2]+'"></b></div>').join('')+'</div>'+(me.from&&me.to?profile():'');roll();
}
const rolled={};
function roll(fresh){
 document.querySelectorAll('#info [data-k]').forEach(e=>{
  const to=+e.dataset.v,u=e.dataset.u,k=e.dataset.k;if(Number.isNaN(to)){e.textContent=e.dataset.v;return;}
  const from=fresh?to*.82:rolled[k]??to,put=v=>{e.textContent=(k==='Altitude'?Math.round(v/10)*10:Math.round(v)).toLocaleString('en-US')+u;};rolled[k]=to;put(from);
  if(from!==to&&on==='info')glide(1500,t=>{if(!e.isConnected)return false;put(from+(to-from)*(1-Math.pow(1-t,4)));});else put(to);
 });
}
/* ---------- the bar along the top ---------- */
const shown={};let minute='';
function cell(k,v){const e=document.querySelector('#top [data-c='+k+']');if(e.textContent!==v)e.textContent=v;}
function count(k,to,put){
 const e=shown[k];if(e&&e.to===to)return;if(!e){shown[k]={to,now:to};cell(k,put(to));return;}
 const from=e.now,me_=shown[k]={to,now:from},live=IFESim.fresh;let last=0;   // the simulator reports every second: glide evenly, ten steps a second
 glide(live?1000:2200,t=>{if(shown[k]!==me_)return false;const n=performance.now();if(live&&t<1&&n-last<95)return;last=n;me_.now=from+(to-from)*(live?t:1-Math.pow(1-t,3));cell(k,put(me_.now));});
}
function topBar(){
 const f=me||IFESim.bare(IFE.state.callsign),none='–',pc=!f||!f.from||!f.to||f.phase==='boarding'?0:f.phase==='arrived'?100:Math.max(0,Math.min(100,f.done/(f.done+f.left)*100));
 cell('callsign',f?f.callsign:(IFE.state.callsign||none).toUpperCase());cell('type',f&&f.type||none);cell('from',f&&f.fromCode||none);cell('to',f&&f.toCode||none);
 if(f){count('alt',Math.round(f.alt),v=>Math.round(v)+'ft');count('gs',f.speed,v=>Math.round(v)+'kts');cell('hdg',String(Math.round(f.hdg)%360||360).padStart(3,'0')+'°');}else for(const k of['alt','gs','hdg']){delete shown[k];cell(k,none);}
 $('line').firstChild.style.width=pc+'%';timeBlock();clock();
}
function clock(){const m=blockMinutes(),t=m===null?'–':Math.floor(m/60)+'h '+String(Math.floor(m%60)).padStart(2,'0')+'m';if(t!==minute){minute=t;cell('block',t);}}
/* ---------- block time: from the first movement at the gate until parked again ----------
   VATSIM does not publish it, so it is timed here and remembered. A page opened mid-flight estimates it from the distance flown. */
const BLOCK='ajIfeBlock:'+IFE.room;let block=null;try{block=JSON.parse(localStorage.getItem(BLOCK)||'null');}catch(e){}
function timeBlock(){
 const f=me;if(!f)return;if(IFE.preview){const l=IFELink.live;if(l&&l.block){block=l.block;return;}}const key=f.callsign+f.fromCode+f.toCode,n=Date.now(),was=JSON.stringify(block);
 if(!block||block.key!==key||n-(block.off||n)>20*36e5||f.phase==='boarding'&&block.on)block={key,off:0,on:0,guess:false};
 if(!block.off&&!f.ground){const t=f.done!==null?n-(f.done/(Math.max(420,f.speed)*1.852/60)+15)*6e4:0;block.off=Math.max(t,Date.parse(f.logon)||0)||n;block.guess=true;}
 else if(!block.off&&f.phase==='boarding'&&f.speed>=2)block.off=n;
 if(f.phase==='arrived'&&f.speed<1&&(!f.sim||f.sim.brake!==false||f.sim.eng===false)){if(block.off&&!block.on)block.on=n;}else block.on=0;
 if(JSON.stringify(block)!==was&&!IFE.preview)try{localStorage.setItem(BLOCK,JSON.stringify(block));}catch(e){}
}
function blockMinutes(){
 if(!block||!me&&!block.off||me&&block.key!==me.callsign+me.fromCode+me.toCode)return null;let off=block.off;const m=/^(\d{1,2}):?(\d{2})$/.exec(IFE.state.off||'');
 if(m&&+m[1]<24&&+m[2]<60){const d=new Date();d.setUTCHours(+m[1],+m[2],0,0);off=+d;if(off>Date.now())off-=864e5;}
 if(!off)return me&&me.phase==='boarding'?0:null;return Math.max(0,((block.on||Date.now())-off)/6e4);
}
/* ---------- SociaBuzz ---------- */
(()=>{const q=qrcode(0,'H');q.addData('https://sociabuzz.com/abeljetsgroup/donate');q.make();const n=q.getModuleCount(),m=760/(n+4),g=$('qr').getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,760,760);g.fillStyle='#5c1343';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))g.fillRect(Math.floor((x+2)*m),Math.floor((y+2)*m),Math.ceil(m),Math.ceil(m));
 const i=new Image();i.onload=()=>{g.fillStyle='#fff';g.beginPath();g.roundRect(305,305,150,150,20);g.fill();g.drawImage(i,328,320,104,120);};i.src='./assets/ife/sociabuzz.webp';})();
let ticketKey='';
function ticket(){
 if(!me||!me.from||!me.to)return;const pilot=IFE.state.captain||'Abel Jets',k=[me.callsign,me.fromCode,me.toCode,pilot,me.type].join();if(k===ticketKey)return;ticketKey=k;
 Ticket.draw($('ticket'),{flight:me.callsign,pilot,aircraft:me.type,reg:me.reg,airtime:'',dep:me.deptime,arr:'',_rawTimestamp:me.logon,origin:{icao:me.from.icao,name:me.from.name},dest:{icao:me.to.icao,name:me.to.name},url:location.origin+location.pathname.replace(/[^/]*$/,'')},false,3120).catch(e=>{ticketKey='';console.warn('[IFE] ticket',e);});
}

/* ---------- destination: Wikipedia text and photo, METAR weather ---------- */
let guide=null,guideFor='';
const wiki=q=>fetch('https://en.wikipedia.org/w/api.php?origin=*&format=json&formatversion=2&'+new URLSearchParams(q)).then(r=>r.json());
const plain=h=>new DOMParser().parseFromString(String(h||''),'text/html').body.textContent.trim();
async function loadGuide(a){
 guideFor=a.icao;guide=null;const g={};
 for(const t of[a.city,a.city+', '+IFE.country(a.country)]){
  try{const d=await wiki({action:'query',redirects:1,titles:t,prop:'extracts|coordinates|pageimages',exintro:1,explaintext:1,exsentences:3,piprop:'name',pilicense:'free'}),p=d.query.pages[0];
   if(p.missing||!p.extract||!p.coordinates||km(a,{lat:p.coordinates[0].lat,lon:p.coordinates[0].lon})>130)continue;
   g.text=p.extract.replace(/\s*\([^()]*\)/g,'').replace(/\s+/g,' ');if(g.text.length>330)g.text=g.text.slice(0,330).replace(/[^.]*$/,'')||g.text.slice(0,320)+'…';
   if(p.pageimage){const i=(await wiki({action:'query',titles:'File:'+p.pageimage,prop:'imageinfo',iiprop:'url|extmetadata',iiurlwidth:1920})).query.pages[0].imageinfo?.[0],m=i&&i.extmetadata||{};if(i&&/\.(jpe?g|webp)$/i.test(p.pageimage)){g.photo=i.thumburl||i.url;g.credit=[plain(m.Artist?.value).slice(0,60),plain(m.LicenseShortName?.value),'Wikimedia Commons'].filter(Boolean).join(', ');}}
   break;}catch(e){console.warn('[IFE] guide',e);}
 }
 if(guideFor===a.icao){guide=g;dest();}
}
let weather=null,weatherAt=0;
async function loadWeather(a){
 weatherAt=Date.now();try{const d=await(await fetch('https://pirep-metar-api.thomassiahaan31.workers.dev/metar?icao='+a.icao)).json(),r=(d.reports||[])[0];if(!r){weather=null;return;}
  const raw=String(r.rawOb||''),c=/TS/.test(raw)?'Thunderstorms':/\b[-+]?(SH)?SN/.test(raw)?'Snow':/\b[-+]?(SH)?RA|DZ/.test(raw)?'Rain':/\b(FG|BR|HZ)\b/.test(raw)?'Hazy':/BKN|OVC/.test(raw)?'Cloudy':/FEW|SCT/.test(raw)?'Some clouds':'Clear sky';weather={icao:a.icao,text:(r.temp!=null?Math.round(r.temp)+'°C, ':'')+c.toLowerCase()};}catch(e){weather=null;}
 dest();
}
function dest(){
 const a=me&&me.to;if(!a)return;if(guideFor!==a.icao)loadGuide(a);if(!weather||weather.icao!==a.icao||Date.now()-weatherAt>9e5)if(Date.now()-weatherAt>6e4)loadWeather(a);
 const f=[['Local time',IFE.localTime(a)]];if(weather&&weather.icao===a.icao)f.push(['Weather now',weather.text]);
 let ph=$('s-dest').querySelector('.photo');if(!ph){ph=document.createElement('div');ph.className='photo';$('s-dest').prepend(ph);}ph.style.backgroundImage=guide&&guide.photo?'url("'+guide.photo.replace(/"/g,'%22')+'")':'none';
 $('dest').innerHTML='<h2>Where we are going</h2><h1>'+esc(a.city)+'</h1><h2>'+esc(AJ.shortAirport(a.name))+', '+esc(IFE.country(a.country))+'</h2>'+(guide&&guide.text?'<p>'+esc(guide.text)+'</p>':'')+'<div class="facts">'+f.map(x=>'<div><small>'+x[0]+'</small><b>'+esc(x[1])+'</b></div>').join('')+'</div>';
 let c=$('s-dest').querySelector('.credit');if(!c){c=document.createElement('p');c.className='credit';$('s-dest').append(c);}c.textContent=guide&&guide.photo?'Photo: '+guide.credit:'';
}

/* ---------- out of the window: sky for the real position of the sun ---------- */
const clouds=(()=>{const c=document.createElement('canvas');c.width=1200;c.height=300;const g=c.getContext('2d');let s=7;const r=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<260;i++){const x=r()*1200,y=205+r()*95,w=26+r()*70;for(const o of[-1200,0,1200]){const f=g.createRadialGradient(x+o,y,0,x+o,y,w);f.addColorStop(0,'rgba(255,255,255,'+(.10+r()*.3)+')');f.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=f;g.fillRect(x+o-w,y-w*.45,w*2,w*.9);}}return'url('+c.toDataURL()+')';})();
function outside(){
 if(!me||!place)return;const h=Math.asin(dot(vec(me.lat,me.lon),IFE.sun()))/RAD,z=$('s-window').style,ground=place.land?'#7d8a63':'#1d5c8c';
 const sky=h>8?['#1c5fb0','#7db8ea','#d9ecf8',ground]:h>-7?['#33366f','#b55a86','#ffb066',place.land?'#4d4540':'#3a4468']:['#050714','#0d1330','#233056','#0a0e1d'];
 z.setProperty('--sky','linear-gradient(180deg,'+sky[0]+' 0%,'+sky[1]+' 42%,'+sky[2]+' 62%,'+sky[3]+' 72%)');z.setProperty('--clouds',clouds);z.setProperty('--cloudy',h>-7?1:.22);
 $('outside').innerHTML='<div><small>'+(me.ground?'We are in':'Right below us')+'</small><b>'+esc(place.title)+'</b><p>'+esc([place.sub,place.near].filter(Boolean).join('. '))+'</p></div>'+(next&&!me.ground?'<div><small>Coming up in about '+span(next.minutes)+'</small><b>'+esc(next.title)+'</b></div>':'<div><small>Outside it is</small><b>'+(h>8?'Daytime':h>-7?'Twilight':'Night')+(me.sim&&typeof me.sim.temp==='number'?', '+me.sim.temp+' °C':'')+'</b></div>');
 $('mapOver').innerHTML='<small>'+(me.ground?'We are in':'Now flying over')+'</small><b>'+esc(place.title)+'</b>';
}

/* ---------- the team ---------- */
const doing=f=>!f?'':f.phase==='arrived'?'Landed in '+(f.to?f.to.city:f.toCode):f.phase==='boarding'?'Getting ready in '+(f.from?f.from.city:f.fromCode):f.minutes!==null?span(f.minutes)+' to go':'In the air';
const trip=f=>f?(f.from?f.from.city:f.fromCode)+' to '+(f.to?f.to.city:f.toCode):'';
function crew(){
 const s=mates.find(m=>m.id===IFE.state.spot);
 if(s){const f=s.f,x=f?[['Flight',f.callsign],['Aircraft',AJ.typeName(f.type)||'Not filed'],...(f.ground?[]:[['Altitude',level(f)],['Speed',Math.round(f.speed*1.852)+' km/h']])]:s.callsign?[['Flight',s.callsign]]:[];
  $('crew').innerHTML='<div class="solo"><h1>'+esc(s.name)+'</h1>'+(s.note?'<p>'+esc(s.note)+'</p>':'')+(f?'<p>'+esc(trip(f))+'. '+esc(doing(f))+'.</p>':'')+'<div class="facts">'+x.map(y=>'<div><small>'+y[0]+'</small><b>'+esc(y[1])+'</b></div>').join('')+'</div></div>';return;}
 const order={landing:0,descent:0,cruise:0,climb:0,arrived:-1,boarding:1},l=[...mates].sort((a,b)=>(a.f?order[a.f.phase]:2)-(b.f?order[b.f.phase]:2)||(a.f?.minutes??0)-(b.f?.minutes??0));
 $('crew').innerHTML='<h1>'+(me&&me.to&&l.filter(m=>m.f&&m.f.toCode===me.toCode).length>1?'Flying to '+esc(me.to.city)+' together':'Flying with us today')+'</h1><div class="mates'+(l.length<5?' few':'')+'">'+l.slice(0,8).map(m=>'<div class="mate"><div><b>'+esc(m.name)+'</b><em>'+esc(doing(m.f))+'</em></div><p>'+esc([m.f?m.f.callsign:m.callsign,m.f&&m.f.type&&!overlay()?AJ.typeName(m.f.type):'',m.f&&(!me||m.f.toCode!==me.toCode||m.f.fromCode!==me.fromCode)?(overlay()?m.f.fromCode+' to '+m.f.toCode:trip(m.f)):'',m.note].filter(Boolean).join(', '))+'</p></div>').join('')+'</div>';
}

/* ---------- which screen is on ---------- */
let on='',since=0,half=false,turn='',missing=0,flown=null,starting=true,entering=0,spotted='';
const ready={wait:()=>!me,map:()=>me&&world,info:()=>me,ticket:()=>me&&me.from&&me.to,dest:()=>me&&me.to&&guide,window:()=>me&&place,crew:()=>mates.length,support:()=>true};
function show(k){
 on=k;if(k!=='none'&&k!=='wait')turn=k;since=performance.now();half=false;$('mapB').classList.remove('on');document.querySelectorAll('.screen').forEach(e=>{e.classList.toggle('on',e.id==='s-'+k);e.classList.remove('enter');});
 const el=$('s-'+k);el.offsetWidth;el.classList.add('enter');if(entering)entering();entering=IFE.after(2600,()=>el.classList.remove('enter'));
 if(k==='map')flyIn('mapA');if(k==='info')roll(true);IFELink.report({on:k});
 if(k==='wait')waiting();
}
function waiting(){const c=IFE.state.callsign;$('wait').innerHTML='<h1>'+(c?'Boarding soon':'Welcome aboard')+'</h1><p>'+(c?(reached&&!starting?'Waiting for '+esc(c.toUpperCase())+' to connect to VATSIM.':'Connecting to VATSIM…'):'Enter your callsign in the control panel to start the flight.')+'</p>';}
// The card after the last one shown, so a hiccup or a pinned card never sends the rotation back to the start.
function following(list){const o=['wait',...IFE.SCREENS.map(x=>x[0])],i=o.indexOf(on==='none'?turn:on);for(let j=1;j<=o.length;j++){const k=o[(i+j)%o.length];if(list.includes(k))return k;}return list[0];}
let words_='';
function tick(){
 const s=IFE.state,list=['wait',...IFE.SCREENS.map(x=>x[0])].filter(k=>(k==='wait'||s.screens[k])&&ready[k]()),want=s.spot&&mates.some(m=>m.id===s.spot)?'crew':s.pin&&ready[s.pin]&&ready[s.pin]()?s.pin:'',live=IFE.preview&&!starting&&IFELink.live;
 if(live&&live.on&&(live.on==='none'||ready[live.on]&&ready[live.on]())){if(on!==live.on||on==='crew'&&s.spot!==spotted)show(live.on);}   // the preview shows the card that OBS shows
 else if(want){if(on!==want||want==='crew'&&s.spot&&s.spot!==spotted)show(want);}
 else if(!starting&&!IFE.SCREENS.some(x=>s.screens[x[0]])){if(on!=='none')show('none');}
 else if(starting){if(on!=='wait')show('wait');}
 else if(!list.length){if(on!=='none')show('none');}
 else if(!list.includes(on))show(following(list));
 else if(performance.now()-since>=s.seconds*1000){if(list.length>1)show(following(list));else since=performance.now();}
 if(on==='wait'&&words_!==(words_=s.callsign+reached+starting))waiting();
 if(on==='map'){const b=(performance.now()-since)/1000%(s.seconds)>s.seconds/2;if(b!==half){half=b;$('mapB').classList.toggle('on',b);if(b)flyIn('mapB');}}
 spotted=s.spot;clock();
 const a=s.away,e=$('away');e.hidden=!a;if(a){const t=Math.ceil((a.until-Date.now())/1000);e.textContent=t>0?'Captain back in '+Math.floor(t/60)+':'+String(t%60).padStart(2,'0'):'Captain is on the way back';}
 const m=s.message||(me&&me.toDescent!==null&&me.toDescent<5&&me.left>120?'We will begin our descent in about '+Math.max(1,Math.round(me.toDescent))+' min':'');$('message').hidden=!m;$('message').textContent=m;document.documentElement.classList.toggle('away',!!a);document.documentElement.classList.toggle('told',!$('message').hidden);
}
let tripKey='';function tripOut(){const v=me?{f:me.fromCode,t:me.toCode,half:me.phase!=='boarding'&&me.left!==null&&(me.done===null||me.done>=me.left)}:null,k=JSON.stringify([v,block]);if(k!==tripKey){tripKey=k;IFELink.report({trip:v,block});}}   // for the music page and the preview
function words(){mates=IFE.state.team.filter(m=>m.name).map(m=>({...m,f:IFE.find(pilots,m.callsign)}));head();look();info();outside();if(me)dest();ticket();crew();topBar();watch();tripOut();}

/* ---------- moments: a short banner when something happens ---------- */
const heard=m=>Math.max(Date.now()-15000,m&&m.at||0);   // what was already sent before this page opened does not play again
const queue=[],told=new Set(),before=new Map();let playing=false,manual=heard(IFE.state.moment);
const add=(id,ms,put)=>{queue.push({id,ms,put});if(!playing)next_();};   // one at a time, whatever it is
function moment(title,text){add('moment',7000,e=>{e.querySelector('b').textContent=title;e.querySelector('small').textContent=text;});}
function next_(){
 const m=queue.shift();if(!m){playing=false;return;}playing=true;const e=$(m.id);
 e.classList.remove('play');m.put(e);e.offsetWidth;e.classList.add('play');IFE.after(m.ms,()=>{e.classList.remove('play');IFE.after(500,next_);});
}
/* ---------- from the simulator: landing card and seat belt sign ---------- */
function landed(l,test){
 const bits=[['G-force',l.g.toFixed(2)+' G'],['Speed',l.kts+' kts'],['Bank',l.bank.toFixed(1)+'°'],['Bounces',l.bounces||'None']];
 add('land',11000,e=>{
  e.querySelector('small').textContent=test?'Test landing':me&&me.to&&me.phase==='arrived'?'Touchdown in '+me.to.city:'Touchdown';e.querySelector('strong').textContent=IFESim.rating(l.fpm);
  e.querySelector('.bits').innerHTML=bits.map(b=>'<div><small>'+b[0]+'</small><b>'+esc(b[1])+'</b></div>').join('');
  const b=e.querySelector('b');b.textContent='0';IFE.after(700,()=>glide(1500,t=>{b.textContent=(l.fpm?'-':'')+Math.round(l.fpm*(1-Math.pow(1-t,3)));}));});
}
const LANDED='ajIfeLanding:'+IFE.room;let lastLanding=null,belts=null,beltsNew=null,wasFresh=false,tested=heard(IFE.state.tryLanding);try{lastLanding=JSON.parse(localStorage.getItem(LANDED)||'null');}catch(e){}
// A change counts after two reports in a row, so a flicker says nothing.
function sign(now){
 if(typeof now!=='boolean')return;if(belts===null)belts=now;if(now===belts){beltsNew=null;return;}if(beltsNew!==now){beltsNew=now;return;}
 belts=now;beltsNew=null;if(IFE.state.belts&&IFE.state.look!=='off')signCard(now);
}
function signCard(now){
 add('belts',6000,e=>{e.classList.toggle('lit',now);e.querySelector('b').textContent=now?'Fasten your seat belts':'Seat belt sign is off';});
}
IFESim.on(o=>{
 const l=o.land;if(l&&Number.isFinite(l.fpm)&&!(lastLanding&&lastLanding.id===l.id)){
  const c={id:l.id,fpm:l.fpm,g:+l.g||1,kts:+l.kts||0,bank:+l.bank||0,bounces:+l.bounces||0,at:Date.now()-(+l.age||0),callsign:IFE.state.callsign};lastLanding=c;if(!IFE.preview)try{localStorage.setItem(LANDED,JSON.stringify(c));}catch(e){}
  if(IFE.state.landing&&IFE.state.look!=='off'&&(+l.age||0)<20000)landed(c);}
 const d=IFESim.data;if(!d)return;
 sign(d.belts);
 wasFresh=true;if(busy)return;const f=IFESim.find(pilots,IFE.state.callsign);if(f){const had=!!me;me=f;if(f.from&&f.to)flown=f;if(!had)words();else{watch();tripOut();}}topBar();
});
let signed=heard(IFE.state.sign);IFE.on(s=>{const m=s.sign;if(m&&m.at>signed){signed=m.at;if(s.look!=='off')signCard(!!m.on);}});   // by hand, from the panel
IFE.on(s=>{const m=s.tryLanding;if(m&&m.at>tested){tested=m.at;landed({fpm:142,g:1.18,kts:138,bank:.6,bounces:0},true);}});
function watch(){
 const once=(k,a,b)=>{if(told.has(k))return;told.add(k);if(IFE.state.moments&&IFE.state.look!=='off')moment(a,b);};
 const step=(key,f,who)=>{const was=before.get(key),now=f.phase;before.set(key,now);if(!was||was===now)return;const id=key+f.logon,to=f.to?f.to.city:f.toCode||'our destination',air=['climb','cruise','descent','landing'];
  if(was==='boarding'&&air.includes(now))once(id+'up',who?who+' is airborne':'We are airborne',who?'On the way to '+to:'Next stop, '+to);
  else if(!who&&was==='climb'&&now==='cruise')once(id+'cruise','Cruising at '+level(f),f.minutes!==null?'About '+span(f.minutes)+' to '+to:'');
  else if(!who&&was==='cruise'&&now==='descent')once(id+'down','We have started our descent','Landing in '+to+' soon');
  else if(air.includes(was)&&now==='arrived'){if(who)once(id+'in',who+' has landed','Welcome to '+to);else IFE.after(f.sim&&IFE.state.landing?6000:20,()=>once(id+'in','Welcome to '+to,'Thank you for flying with Abel Jets'));}};   // the landing card goes first
 if(me)step('me',me,'');mates.forEach(m=>{if(m.f&&(!me||m.f.callsign!==me.callsign))step(m.id+m.f.callsign,m.f,m.name);});
}
IFE.on(s=>{const m=s.moment;if(m&&m.at>manual&&s.look!=='off'){manual=m.at;moment(m.title,m.text);}});
let drawn=0,busy=false;
async function refresh(){
 if(busy)return;busy=true;
 try{const cs=IFE.state.callsign;if(cs.toUpperCase()!=='DEMO'||IFE.state.team.some(m=>m.callsign)){pilots=await IFE.feed();reached=true;}
  const f=IFESim.find(pilots,IFE.state.callsign);if(f){me=f;missing=0;}else if(!me||++missing>2)me=null;   // one or two missing reports are a hiccup, not a landing
  if(me&&me.from&&me.to)flown=me;}catch(e){console.warn('[IFE] VATSIM',e);if(IFE.state.callsign.toUpperCase()==='DEMO')me=IFE.find([],'DEMO');else{const f=IFESim.fresh&&IFESim.find(pilots,IFE.state.callsign);if(f)me=f;}}
 busy=false;words();
 if(world&&me&&on!=='map'||performance.now()-drawn>45e3){drawn=performance.now();try{drawMaps();}catch(e){console.warn('[IFE] map',e);}}
}
let last='',calling=IFE.state.callsign;
IFE.on(s=>{if(dress()&&world&&me)drawMaps();const k=JSON.stringify([s.callsign,s.team,s.captain]);if(k!==last){last=k;drawn=-1e9;if(s.callsign!==calling){calling=s.callsign;me=null;}refresh();}else crew();tick();});
(async()=>{
 tick();await IFE.loadAirports().catch(e=>console.warn('[IFE]',e));last=JSON.stringify([IFE.state.callsign,IFE.state.team,IFE.state.captain]);await refresh();tick();
 await loadWorld().catch(e=>{console.warn('[IFE] world',e);world=null;});if(document.fonts)await document.fonts.ready;words();if(world&&me){drawn=performance.now();drawMaps();}starting=false;tick();
 IFE.every(500,tick);IFE.every(20000,refresh);IFE.every(1000,()=>{if(wasFresh&&!IFESim.fresh){wasFresh=false;belts=beltsNew=null;refresh();}});   // the app went quiet: straight back to VATSIM
})();
window.IfeScreen={blockMinutes,get landing(){return lastLanding&&lastLanding.callsign===IFE.state.callsign&&Date.now()-lastLanding.at<36e5*2?lastLanding:null;},get flown(){return flown;},show,moment,watch,set phase(p){me.phase=p;watch();},mates:()=>mates,get me(){return me;},get on(){return on;}};
})();
