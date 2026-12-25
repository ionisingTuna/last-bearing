import {locations} from './locations.js';
import {ROUNDS,MAX_POINTS,distanceKm,pointsFor,roundDeck} from './scoring.js';
import {streetViewer} from './viewer.js';
import {guessMap} from './map.js';
const $=id=>document.getElementById(id);
const locale=new Intl.NumberFormat('en-GB');
const kmFormat=km=>km<1?`${locale.format(Math.round(km*1000))} m`:`${locale.format(Math.round(km))} km`;
const licence={'cc-by-sa-4.0':['CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/'],'etalab-2.0':['Open Licence 2.0','https://alliance.numerique.gouv.fr/licence-ouverte-open-licence/']};
const provider={deck:()=>roundDeck(locations),load(loc){return new Promise((resolve,reject)=>{
  const img=new Image();img.crossOrigin='anonymous';img.decoding='async';
  const timer=setTimeout(()=>{img.onload=null;img.onerror=null;img.removeAttribute('src');reject(Error('Panorama timed out'));},7000);
  const finish=(fn,value)=>{clearTimeout(timer);fn(value);};
  img.onload=()=>img.naturalWidth===img.naturalHeight*2?finish(resolve,img):finish(reject,Error('This is not an equirectangular panorama'));
  img.onerror=()=>finish(reject,Error('Panorama unavailable'));img.src=loc.image;
});}};
let deck=[],cursor=0,number=0,score=0,pin=null,location=null,phase='idle',history=[],run=0;
const link=(href,label)=>{const a=document.createElement('a');a.href=href;a.textContent=label;a.target='_blank';a.rel='noreferrer';return a;};
const viewport=streetViewer($('viewer'),$('pano'),$('pano-fallback'),deg=>{
  $('bearing').textContent=`${String(deg).padStart(3,'0')}°`;$('compass').querySelector('svg').style.transform=`rotate(${-deg}deg)`;
});
const map=guessMap($('guess-map'),coords=>{
  if(phase!=='guess')return;
  pin=coords;$('guess').disabled=false;$('pin-status').textContent='Pin set. Click again to move it.';
});
function scorebar(){
  $('round').replaceChildren(String(number).padStart(2,'0'),Object.assign(document.createElement('span'),{textContent:` / ${String(ROUNDS).padStart(2,'0')}`}));
  $('total').replaceChildren(locale.format(score),Object.assign(document.createElement('span'),{textContent:' pts'}));
  $('dots').replaceChildren(...Array.from({length:ROUNDS},(_,i)=>{const dot=document.createElement('i');if(i<number)dot.className='active';return dot;}));
}
function sceneControls(show){for(const id of ['view-help','compass','view-controls'])$(id).hidden=!show;}
async function loadRound(){
  const ticket=++run;phase='loading';pin=null;location=null;viewport.clear();map.newRound();scorebar();
  $('view-message').hidden=false;$('view-message').querySelector('span').textContent='Finding a street…';$('retry').hidden=true;sceneControls(false);$('credit').textContent='';
  $('result').hidden=true;document.querySelector('.map-action').hidden=false;$('guess').disabled=true;$('pin-status').textContent='Wait for the panorama to load.';
  for(let tries=0;tries<4&&cursor<deck.length;tries++){
    const loc=deck[cursor++];
    try{
      const img=await provider.load(loc);if(ticket!==run)return;
      viewport.show(img,loc);location=loc;phase='guess';const [text,url]=licence[loc.licence];
      $('credit').replaceChildren(` · © ${loc.credit} · ${loc.date}`, ' · ', link(url,text));
      $('view-message').hidden=true;sceneControls(true);map.enable();$('pin-status').textContent='Click the map to place a pin.';return;
    }catch{if(ticket!==run)return;}
  }
  phase='error';$('view-message').querySelector('span').textContent='Could not load a panorama. Check your connection and try again.';
  $('pin-status').textContent='No guess is scored until a view loads.';$('retry').hidden=false;
}
function begin(){deck=provider.deck();cursor=0;number=1;score=0;history=[];$('summary').hidden=true;void loadRound();}
$('retry').onclick=()=>{if(phase!=='error')return;if(cursor>=deck.length){const used=new Set(history.map(item=>item.loc.id));deck=provider.deck().filter(loc=>!used.has(loc.id));cursor=0;}void loadRound();};
$('guess').onclick=()=>{
  if(phase!=='guess'||!pin||!location)return;
  phase='result';const dist=distanceKm(pin,location.coords),pts=pointsFor(dist);score+=pts;history.push({loc:location,dist,pts});scorebar();map.reveal(location.coords);
  $('result-kicker').textContent='◈  ROUND REPORT';$('place').textContent=location.label;$('distance').textContent=kmFormat(dist);$('points').textContent=locale.format(pts);
  const details=new URL('https://api.panoramax.xyz/api/search');details.searchParams.set('ids',location.id);
  $('result-source').replaceChildren(link(details.href,'Panorama source'));$('next').replaceChildren(number===ROUNDS?'See final score':'Next round',Object.assign(document.createElement('span'),{textContent:'→'}));
  document.querySelector('.map-action').hidden=true;$('result').hidden=false;$('place').tabIndex=-1;$('place').focus({preventScroll:true});$('next').scrollIntoView({block:'nearest'});
};
$('next').onclick=()=>{
  if(phase!=='result')return;
  if(number<ROUNDS){number++;void loadRound();$('viewer').focus({preventScroll:true});$('viewer').scrollIntoView({block:'nearest'});return;}
  phase='done';$('next').disabled=true;
  $('summary-score').textContent=`${locale.format(score)} of ${locale.format(ROUNDS*MAX_POINTS)} points`;
  $('summary-list').replaceChildren(...history.map(({loc,dist,pts},i)=>{
    const li=document.createElement('li');li.append(Object.assign(document.createElement('span'),{textContent:String(i+1).padStart(2,'0')}),Object.assign(document.createElement('span'),{textContent:`${loc.label} · ${kmFormat(dist)}`}),Object.assign(document.createElement('strong'),{textContent:`${locale.format(pts)} pts`}));return li;
  }));$('summary').hidden=false;$('summary-title').focus({preventScroll:true});$('summary').scrollIntoView({block:'nearest'});
};
$('replay').onclick=()=>{$('next').disabled=false;begin();$('viewer').focus({preventScroll:true});$('viewer').scrollIntoView({block:'nearest'});};
$('view-in').onclick=()=>viewport.zoom(.8);$('view-out').onclick=()=>viewport.zoom(1.25);$('view-reset').onclick=viewport.reset;
$('map-in').onclick=()=>map.zoom(1.5);$('map-out').onclick=()=>map.zoom(1/1.5);$('map-reset').onclick=map.reset;
begin();
