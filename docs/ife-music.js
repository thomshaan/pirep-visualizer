/* Cabin music: plays the YouTube playlist that fits where the flight is. Its own page, so OBS gives it its own volume fader.
   The player stays visible: YouTube does not want its videos played hidden. */
(()=>{'use strict';
const $=id=>document.getElementById(id),P=IFEPlaces,M=()=>IFE.state.music;
let player=null,ok=false,now=null,goal=null,trip=null,playing=false,err='',vol=0,fails=0,turn=0,next_=(IFE.state.musicNext||{}).at||0,places=false,leaving=false,title='';
const fresh=()=>Date.now()-IFELink.seen.when<60000;
function tell(){IFELink.send('/music',{on:M().on,playing,id:now?now.id:'',title,place:now?label():'',goal:goal?goal.city:'',err});}
const label=()=>M().pick?now.where:goal?goal.city:now.where;

/* ---------- which playlist ---------- */
function choose(){
 const m=M(),list=m.list.filter(i=>i.list);if(!places||!m.on)return;
 if(fresh()&&IFELink.seen.trip)trip=IFELink.seen.trip;goal=P.goal(trip,m.follow);
 const picked=m.pick&&list.find(i=>i.id===m.pick),fit=picked?[picked]:P.best(list,goal);
 if(!fit.length){if(!now||!list.some(i=>i.id===now.id)){stop();err=!list.length?'Add a playlist first.':goal?'No playlist for '+goal.city+' yet.':'Waiting for your flight. Add a playlist for "Anywhere" to play before it is known.';tell();}return;}   // nothing for the new place: what plays may go on
 if(now&&fit.some(i=>i.id===now.id&&i.list===now.list)){now=fit.find(i=>i.id===now.id);words();return;}
 begin(fit[Math.floor(Math.random()*fit.length)]);
}
function begin(item){
 const mine=++turn,first=!now;now=item;err='';fails=0;title='';leaving=true;
 IFE.after(first?50:2200,()=>{   // the old music fades out first
  if(mine!==turn||!ok)return;leaving=false;vol=0;playing=false;words();$('card').classList.add('on');player.setVolume(0);
  player.cuePlaylist({listType:'playlist',list:item.list,index:0});
  IFE.after(5000,()=>{if(mine===turn&&!playing)player.playVideo();});
  IFE.after(25000,()=>{if(mine===turn&&!playing&&!err){err=player.getPlayerState()===5||player.getPlayerState()===-1?'The music did not start. In a normal browser, press play in the video once. Otherwise check that the playlist is public or unlisted.':'The music did not start.';tell();}});
 });
 tell();
}
function stop(){turn++;now=null;playing=false;title='';leaving=false;$('card').classList.remove('on');if(ok)player.stopVideo();}
function words(){if(!now)return;const p='Music for '+label();if($('place').textContent!==p)$('place').textContent=p;if($('title').textContent!==title)$('title').textContent=title;}

/* ---------- the player ---------- */
const HUSH={100:1,101:1,150:1,5:1,2:1,153:1};
function onState(s){
 if(s.data===5){const n=(player.getPlaylist()||[]).length,x=M().shuffle;player.setLoop(true);player.setShuffle(x);player.playVideoAt(x&&n?Math.floor(Math.random()*n):0);}
 if(s.data===1){playing=true;err='';fails=0;const d=player.getVideoData?player.getVideoData():{};title=(d&&d.title)||'';words();tell();}
 if(s.data===2){playing=false;tell();}
}
function onError(e){
 if(!HUSH[e.data]||!now)return;const mine=turn;if(++fails>=12){playing=false;err='YouTube does not allow these songs outside YouTube.';$('card').classList.remove('on');tell();return;}
 IFE.after(900,()=>{if(mine===turn)player.nextVideo();});   // some songs may not be played outside YouTube: skip them
}
window.onYouTubeIframeAPIReady=()=>{const e=document.createElement('div');$('video').append(e);player=new YT.Player(e,{width:480,height:270,playerVars:{rel:0,playsinline:1,iv_load_policy:3,origin:location.origin},events:{onReady(){ok=true;choose();},onStateChange:onState,onError}});};
const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>{err='YouTube could not be reached.';tell();};document.head.append(s);

/* ---------- volume: glides, and makes room for the safety briefing ---------- */
IFE.every(200,()=>{
 if(!ok||!now)return;const quiet=fresh()&&IFELink.seen.show==='safety',to=leaving||!M().on?0:M().volume*(quiet?.1:1);
 if(vol!==to){const step=Math.max(1,M().volume/10);vol=vol<to?Math.min(to,vol+step):Math.max(to,vol-step);player.setVolume(Math.round(vol));}
});

/* ---------- settings ---------- */
let was=M().on;
IFE.on(s=>{
 const m=s.music,n=s.musicNext;
 if(!m.on&&was){turn++;leaving=false;const mine=turn;IFE.after(2000,()=>{if(mine===turn&&ok)player.pauseVideo();$('card').classList.toggle('on',M().on);});}
 else if(m.on&&!was&&now&&ok&&m.list.some(i=>i.id===now.id)){turn++;$('card').classList.add('on');player.playVideo();}
 was=m.on;if(n&&n.at!==next_){next_=n.at;if(ok&&now&&m.on&&Math.abs(Date.now()-n.at)<30000)player.nextVideo();}
 if(ok)choose();tell();
});
IFELink.on(()=>{const t=JSON.stringify(IFELink.seen.trip||null);if(fresh()&&t!==seenTrip){seenTrip=t;if(ok)choose();}});let seenTrip='';
P.ready().catch(()=>{}).then(()=>{places=true;if(ok)choose();});
IFE.every(10000,()=>{if(ok&&M().on)choose();tell();});
window.IfeMusic={get now(){return now;},get vol(){return vol;},get playing(){return playing;},get err(){return err;}};
})();
