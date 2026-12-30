/* Keeps the OBS screen and the control panel in step when they run in different browsers or on different devices.
   Both join a private "room" (a random code in the link). Settings travel through two public MQTT relays, encrypted with
   a key made from that code, so the relays only see scrambled data. The relays keep the last message for late joiners. */
(()=>{'use strict';
const RELAYS=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'],ROOM='ajIfeRoom',SCREEN=!!document.getElementById('stage');
const enc=new TextEncoder(),dec=new TextDecoder(),hash=t=>crypto.subtle.digest('SHA-256',enc.encode(t));
let room='',key=null,topic='',relays=[],seen={at:0,when:0},listeners=[],newest=0,sent=0,timer=0;
const read=()=>{try{return localStorage.getItem(ROOM)||'';}catch(e){return'';}},keep=r=>{try{localStorage.setItem(ROOM,r);}catch(e){}};
const fresh=()=>[...crypto.getRandomValues(new Uint8Array(15))].map(b=>'abcdefghjkmnpqrstuvwxyz23456789'[b%31]).join('');

/* ---------- MQTT 3.1.1, only what is needed ---------- */
const str=t=>{const b=enc.encode(t);return[b.length>>8,b.length&255,...b];};
function packet(type,body){const n=[];let l=body.length;do{let d=l%128;l=l>>7;if(l)d|=128;n.push(d);}while(l);const o=new Uint8Array(1+n.length+body.length);o[0]=type;o.set(n,1);o.set(body,1+n.length);return o;}
function relay(url){
 let ws=null,up=false,buf=new Uint8Array(0),wait=2000,ping=0,closed=false,retry=0;
 function handle(type,b){
  if(type>>4===2){if(b[1]!==0)return ws.close();up=true;wait=2000;ws.send(packet(0x82,new Uint8Array([0,1,...str(topic+'/state'),0,...str(topic+'/seen'),0])));}
  else if(type>>4===9){if(SCREEN)report();else setTimeout(()=>{if(IFE.state.at>newest)push();},1500);tell();}
  else if(type>>4===3){const n=b[0]*256+b[1];receive(dec.decode(b.slice(2,2+n)),b.slice(2+n));}
 }
 function open(){
  if(closed)return;try{ws=new WebSocket(url,'mqtt');}catch(e){return;}ws.binaryType='arraybuffer';buf=new Uint8Array(0);
  ws.onopen=()=>{ws.send(packet(0x10,new Uint8Array([...str('MQTT'),4,2,0,60,...str('aj'+fresh())])));clearInterval(ping);ping=setInterval(()=>{if(up)ws.send(new Uint8Array([0xC0,0]));},30000);};
  ws.onmessage=e=>{const a=new Uint8Array(e.data),c=new Uint8Array(buf.length+a.length);c.set(buf);c.set(a,buf.length);buf=c;
   for(;;){if(buf.length<2)return;let i=1,l=0,m=1,d;do{if(i>=buf.length)return;d=buf[i++];l+=(d&127)*m;m*=128;}while(d&128);if(buf.length<i+l)return;const t=buf[0],body=buf.slice(i,i+l);buf=buf.slice(i+l);handle(t,body);}};
  ws.onclose=()=>{up=false;clearInterval(ping);tell();if(!closed){retry=setTimeout(open,wait);wait=Math.min(60000,wait*2);}};
  ws.onerror=()=>{};
 }
 open();
 return{get up(){return up;},send(sub,data,retain){if(up)ws.send(packet(0x30|(retain?1:0),new Uint8Array([...str(topic+sub),...data])));},close(){closed=true;clearTimeout(retry);clearInterval(ping);if(ws)ws.close();}};
}

/* ---------- messages ---------- */
async function seal(o){const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(o)))),r=new Uint8Array(12+c.length);r.set(iv);r.set(c,12);return r;}
const unseal=async b=>JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},key,b.slice(12))));
async function receive(t,b){
 let o;try{o=await unseal(b);}catch(e){return;}   // not ours, or damaged
 if(t===topic+'/state'){newest=Math.max(newest,o.at||0);IFE.take(o);if(SCREEN)report();}
 else if(t===topic+'/seen'&&!SCREEN)mark(o.at);
}
async function out(sub,o,retain){if(!key)return;const d=await seal(o);relays.forEach(r=>r.send(sub,d,retain));}
function push(){clearTimeout(timer);timer=setTimeout(()=>{newest=Math.max(newest,IFE.state.at);sent=IFE.state.at;out('/state',IFE.state,true);},250);}
const wire='BroadcastChannel' in window?new BroadcastChannel('ajIfeSeen'):null;
function report(){if(!SCREEN)return;out('/seen',{at:IFE.state.at},false);if(wire)wire.postMessage(IFE.state.at);}
if(wire)wire.onmessage=e=>{if(!SCREEN)mark(e.data);};
function mark(at){seen={at,when:Date.now()};tell();}
const tell=()=>listeners.forEach(f=>f());

async function join(r){
 if(!r||r===room||!crypto.subtle)return;room=r;keep(r);relays.forEach(x=>x.close());relays=[];newest=0;
 const k=await hash('abeljets-ife-key:'+r),t=await hash('abeljets-ife-topic:'+r);if(room!==r)return;
 key=await crypto.subtle.importKey('raw',k,'AES-GCM',false,['encrypt','decrypt']);topic='abeljets/ife/'+[...new Uint8Array(t)].slice(0,16).map(b=>b.toString(16).padStart(2,'0')).join('');
 relays=RELAYS.map(relay);tell();
}
const inLink=(location.hash.match(/r=([a-z0-9]{10,40})/)||[])[1];
join(inLink||read()||(SCREEN?'':fresh()));
window.addEventListener('storage',e=>{if(e.key===ROOM&&e.newValue&&!inLink)join(e.newValue);});
IFE.on((s,mine)=>{if(mine)push();else if(SCREEN)report();});
if(SCREEN)setInterval(report,20000);
window.IFELink={get room(){return room;},get online(){return relays.some(r=>r.up);},get relays(){return relays.map(r=>r.up);},get seen(){return seen;},on(f){listeners.push(f);}};
})();
