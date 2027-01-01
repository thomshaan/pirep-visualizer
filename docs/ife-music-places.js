/* Which playlist belongs to which airport. A place can be an airport code, a city, a country, a region, or "Anywhere". The closest match wins. */
(()=>{'use strict';
const list=t=>t.split(' ');
const SEA=list('ID SG MY TH VN PH KH LA MM BN TL'),EAS=list('CN HK MO TW JP KR KP MN'),SAS=list('IN PK BD LK NP BT MV AF'),CAS=list('KZ KG TJ TM UZ'),MID=list('SA AE QA BH KW OM YE IQ IR IL PS JO LB SY TR CY EG'),
 EUR=list('GB IE FR DE ES PT IT NL BE LU CH AT DK NO SE FI IS PL CZ SK HU RO BG GR HR SI BA RS ME MK AL XK EE LV LT UA BY MD MT CY MC SM VA AD LI GI JE GG IM FO AX RU TR SJ'),
 AFR=list('DZ AO BJ BW BF BI CM CV CF TD KM CD CG CI DJ EG GQ ER ET GA GM GH GN GW KE LS LR LY MG MW ML MR MU YT MA MZ NA NE NG RE RW SH ST SN SC SL SO ZA SS SD SZ TZ TG TN UG EH ZM ZW'),
 CAR=list('AI AG AW BS BB BQ BM KY CU CW DM DO GD GP HT JM MQ MS PR BL KN LC MF VC SX TT TC VG VI'),NAM=list('US CA MX GL PM'),CEN=list('BZ CR SV GT HN NI PA'),SAM=list('AR BO BR CL CO EC FK GF GY PE PY SR UY VE'),OCE=list('AU NZ FJ PG SB VU NC PF WS AS TO TV KI NR MH FM PW GU MP CK NU NF WF CC CX TK');
const REGION={'southeast asia':SEA,'south east asia':SEA,asean:SEA,'east asia':EAS,'south asia':SAS,'central asia':CAS,asia:[...SEA,...EAS,...SAS,...CAS],'middle east':MID,gulf:list('SA AE QA BH KW OM'),arab:list('SA AE QA BH KW OM YE IQ JO LB SY EG'),europe:EUR,scandinavia:list('NO SE DK'),nordic:list('NO SE DK FI IS FO AX'),balkans:list('RS BA HR ME MK AL XK BG GR SI RO'),africa:AFR,caribbean:CAR,'north america':NAM,'central america':CEN,'south america':SAM,'latin america':[...SAM,...CEN,'MX','CU','DO','PR'],america:[...NAM,...CEN,...SAM],americas:[...NAM,...CEN,...SAM],oceania:OCE,pacific:OCE};
// Smaller than a country, by airport code.
const AREA={bali:/^WADD$/,hawaii:/^PH/,alaska:/^PA/,scotland:/^EG(P|E[CH])/,'canary islands':/^GC/,sumatra:/^WI(M|E|P|T|D|B|A[BTG]|G|J|K|L|O|S)/,java:/^(WII|WAH|WAR|WIH|WIC)/,kalimantan:/^(WAL|WAO|WAG|WIO)/,borneo:/^(WAL|WAO|WAG|WIO|WBG|WBK|WBS)/,sulawesi:/^(WAA|WAM|WAF|WAW)/,papua:/^(WAJ|WAB|WAV|WAS|WAK|WAP|WAT)/,hokkaido:/^RJ(C|E)/,okinawa:/^RO/};
const ALIAS={usa:'US','united states of america':'US',america:'US',uk:'GB',britain:'GB','great britain':'GB',england:'GB',uae:'AE',emirates:'AE',korea:'KR','south korea':'KR',turkey:'TR',turkiye:'TR',holland:'NL','czech republic':'CZ',czechia:'CZ',saudi:'SA',ksa:'SA','hong kong':'HK',macau:'MO',macao:'MO',burma:'MM',myanmar:'MM','ivory coast':'CI',vietnam:'VN'};
const ANY=new Set(['anywhere','everywhere','default','other','others','any','world']),low=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9' ]+/g,' ').replace(/\s+/g,' ').trim();
let codes=null,cities=null;
async function ready(){
 const a=await IFE.loadAirports();if(codes)return;codes=new Map();cities=new Map();
 for(const k in a){const v=a[k],c=low(v[1]);if(c)cities.set(c,v[1]);if(v[2]&&!codes.has(v[2]))codes.set(v[2],low(IFE.country(v[2])));}
 const byName=new Map([...codes].map(([c,n])=>[n,c]));for(const k in ALIAS)byName.set(k,ALIAS[k]);codes=byName;
}
// Everything one word can mean, closest first.
function read(t){
 const k=low(t),o=[];if(!k)return o;if(ANY.has(k))return[{score:1,name:'Anywhere else',is:()=>true}];
 if(AREA[k])o.push({score:4,name:t.trim(),is:a=>AREA[k].test(a.icao)});
 if(cities&&cities.has(k))o.push({score:4,name:cities.get(k),is:a=>low(a.city)===k});
 const c=codes&&codes.get(k);if(c)o.push({score:3,name:IFE.country(c),is:a=>a.country===c});
 if(REGION[k]&&!(c&&k==='america'))o.push({score:2.9-REGION[k].length/300,name:t.trim(),is:a=>REGION[k].includes(a.country)});
 if(!o.length&&/^[a-z]{4}$/.test(k)){const a=IFE.airport(k);if(a)o.push({score:5,name:a.icao+', '+a.city,is:x=>x.icao===a.icao});}
 return o;
}
const parts=w=>String(w||'').split(/[,;\/]+/).map(x=>x.trim()).filter(Boolean);
const known=w=>({good:[...new Set(parts(w).flatMap(t=>read(t).slice(0,1).map(r=>r.name)))],bad:parts(w).filter(t=>!read(t).length)});
const score=(w,a)=>Math.max(0,...parts(w).flatMap(t=>read(t).filter(r=>r.score===1||a&&r.is(a)).map(r=>r.score)));
// Playlists that fit best; several with the same place take turns by chance.
function best(items,a){let top=0,out=[];for(const i of items){const s=score(i.where,a);if(s>top){top=s;out=[i];}else if(s&&s===top)out.push(i);}return out;}
function goal(trip,follow){if(!trip)return null;const f=IFE.airport(trip.f),t=IFE.airport(trip.t);return follow==='dest'?t||f:trip.half?t||f:f||t;}
// "Japan https://youtube.com/playlist?list=…", one or many.
function paste(text){const o=[];for(const m of String(text).matchAll(/([^\n]*?)(?:https?:\/\/)?(?:www\.|m\.|music\.)?youtube\.com\/\S*?[?&]list=([\w-]{10,64})\S*/g))o.push({where:m[1].replace(/^[\s\-–:,.|*\d)]+(?=\D)|[\s\-–:,|=>]+$/g,'').trim().slice(0,80),list:m[2]});return o;}
window.IFEPlaces={ready,known,best,goal,paste};
})();
