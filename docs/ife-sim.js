/* Data from the Abel Jets Sim Link app, when it is running. Everything still works without it: VATSIM is the fallback.
   The flight plan always comes from VATSIM; the app only replaces position, speed, heading and altitude. */
(()=>{'use strict';
let run='',n=0,heard=0,sim='',data=null,dataAt=0,plan=null,planFor='',far=false,listeners=[];
const fresh=()=>!!data&&Date.now()-dataAt<8000,app=()=>Date.now()-heard<8000,num=v=>typeof v==='number'&&isFinite(v);
function take(o){
 if(!o||typeof o!=='object')return;if(o.s===run&&o.n<=n)return;   // the second relay brings everything twice
 run=o.s;n=o.n;heard=Date.now();sim=String(o.sim||'');
 if(o.data&&num(o.data.lat)&&num(o.data.lon)&&num(o.data.alt)&&num(o.data.gs)){data=o.data;dataAt=heard;}else if(!sim)data=null;
 listeners.forEach(f=>f(o));
}
const mix=p=>({...p,latitude:data.lat,longitude:data.lon,altitude:data.alt,groundspeed:data.gs,heading:data.trk??data.hdg??0,hdg:data.hdg,ground:data.ground,sim:data});
// The flight for a callsign: from the simulator where possible, else from VATSIM.
function find(pilots,cs){
 cs=String(cs||'').trim().toUpperCase();far=false;if(!cs||cs==='DEMO')return IFE.find(pilots,cs);
 const p=pilots.find(x=>x.callsign.toUpperCase()===cs);if(p){plan=p;planFor=cs;}else if(planFor!==cs)plan=null;
 if(fresh()&&plan){far=!!p&&IFE.km({lat:p.latitude,lon:p.longitude},data)>150;if(!far)return IFE.flight(mix(plan));}   // 150 km apart: that is not the same aircraft
 return p?IFE.flight(p):null;
}
// Before VATSIM knows the flight, the bar can already show what the simulator says.
const bare=cs=>cs&&cs.toUpperCase()!=='DEMO'&&fresh()?IFE.flight(mix({callsign:cs.toUpperCase(),flight_plan:{}})):null;
const RATING=[[100,'Butter'],[250,'Smooth'],[400,'Firm'],[600,'Hard landing'],[1e9,'Call maintenance']];
const rating=fpm=>RATING.find(r=>fpm<r[0])[1];
window.IFESim={take,find,bare,rating,on(f){listeners.push(f);},get fresh(){return fresh();},get app(){return app();},get sim(){return app()?sim:'';},get data(){return fresh()?data:null;},get far(){return far;}};
})();
