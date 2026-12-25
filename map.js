import {countries,cities} from './world.js';
const limit=(v,a,b)=>Math.min(b,Math.max(a,v));
const wrap=v=>((v+180)%360+360)%360-180;
export function guessMap(el,onPin){
  const g=el.getContext('2d');const theme=getComputedStyle(document.documentElement);
  const c={};for(const t of ['ocean','land','border','grid','map-label','actual','guess','shadow','text'])c[t]=theme.getPropertyValue(`--${t}`).trim();
  const paths=countries.map(([name,polys])=>{
    const p=new Path2D();let best=null;
    for(const source of polys){const rings=source.map(ring=>{let previous=ring[0][0];return ring.map(([x,y])=>{const unwrapped=previous+wrap(x-previous);previous=unwrapped;return [unwrapped,y];});});
      for(const ring of rings){ring.forEach(([x,y],i)=>i?p.lineTo(x,-y):p.moveTo(x,-y));p.closePath();}
      const ring=rings[0];let sum=0,x=0,y=0;
      for(let i=0;i<ring.length-1;i++){const [a,b]=ring[i],[d,e]=ring[i+1],f=a*e-d*b;sum+=f;x+=(a+d)*f;y+=(b+e)*f;}
      if(Math.abs(sum)>Math.abs(best?.area??0))best={area:sum,x:x/(3*sum),y:y/(3*sum)};
    }return {name,p,best};
  });
  let pin=null,actual=null,on=false,w=0,h=0,ratio=1,cx=0,cy=22,z=1,drag=null,keyboard=false;
  const scale=()=>Math.max(.2,w/360)*z;
  const screen=(lon,lat)=>[w/2+wrap(lon-cx)*scale(),h/2-(lat-cy)*scale()];
  const geo=(x,y)=>[wrap(cx+(x-w/2)/scale()),limit(cy-(y-h/2)/scale(),-90,90)];
  const line=(x,y,a,b)=>{g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke();};
  function marker(coords,color,letter){if(!coords)return;const [x,y]=screen(...coords);g.fillStyle=color;g.strokeStyle=c.shadow;g.lineWidth=2;g.beginPath();g.arc(x,y,10,0,2*Math.PI);g.fill();g.stroke();g.fillStyle=c.shadow;g.font='800 10px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(letter,x,y+.5);}
  function draw(){
    if(!w||!h)return;
    const s=scale();g.setTransform(ratio,0,0,ratio,0,0);g.fillStyle=c.ocean;g.fillRect(0,0,w,h);
    g.strokeStyle=c.grid;g.lineWidth=1;
    const step=z>=8?10:30;
    for(let y=-90;y<=90;y+=step){const py=h/2-(y-cy)*s;if(py>0&&py<h)line(0,py,w,py);}
    for(let x=-180;x<180;x+=step){const px=screen(x,0)[0];if(px>0&&px<w)line(px,0,px,h);}
    g.save();g.fillStyle=c.land;g.strokeStyle=c.border;g.lineWidth=.7/s;g.lineJoin='round';
    for(const longitude of [-360,0,360]){g.setTransform(ratio*s,0,0,ratio*s,ratio*(w/2+(longitude-cx)*s),ratio*(h/2+cy*s));for(const {p} of paths){g.fill(p,'evenodd');g.stroke(p);}}g.restore();
    const occupied=[];
    function label(text,x,y){if(x<12||x>w-12||y<16||y>h-16)return;const width=g.measureText(text).width+7;if(occupied.some(([a,b,r])=>Math.abs(y-b)<13&&Math.abs(x-a)<(r+width)/2))return;occupied.push([x,y,width]);g.strokeText(text,x,y);g.fillText(text,x,y);}
    g.fillStyle=c['map-label'];g.strokeStyle=c.ocean;g.lineWidth=2.5;g.textAlign='center';g.textBaseline='middle';g.font='700 10px system-ui';
    if(z>=1.7){for(const {name,best} of paths){if(!best||Math.abs(best.area)<180/z**2)continue;label(name,...screen(best.x,best.y));}}
    else {for(const [name,x,y] of [['N. AMERICA',-107,45],['S. AMERICA',-59,-18],['EUROPE',17,54],['AFRICA',20,9],['ASIA',93,43],['OCEANIA',144,-25]])label(name,...screen(x,y));}
    if(z>=4){g.font='10px system-ui';for(const [name,x,y,rank] of cities){if(rank>(z<7?2:z<13?4:8)) continue;const [sx,sy]=screen(x,y);if(sx<0||sx>w||sy<0||sy>h)continue;g.beginPath();g.arc(sx,sy,1.8,0,2*Math.PI);g.fill();label(name,sx,sy-8);}}
    else if(z<1.7 && w>270){g.font='italic 10px system-ui';g.fillStyle=c.border;for(const [name,x,y] of [['Pacific',-143,-9],['Atlantic',-37,22],['Indian',77,-21]])label(name,...screen(x,y));}
    if(pin&&actual){const [x,y]=screen(...pin);const [X,Y]=screen(...actual);const full=360*s;
      g.strokeStyle=c.actual;g.lineWidth=2;g.setLineDash([5,5]);const dx=X-x;if(Math.abs(dx)>full/2){line(x,y,X-Math.sign(dx)*full,Y);line(x+Math.sign(dx)*full,y,X,Y);}else line(x,y,X,Y);g.setLineDash([]);
    }
    marker(actual,c.actual,'A');marker(pin,c.guess,'G');
    if(keyboard&&on){g.strokeStyle=c.guess;g.lineWidth=1;line(w/2-12,h/2,w/2+12,h/2);line(w/2,h/2-12,w/2,h/2+12);}
  }
  const resize=()=>{w=el.clientWidth;h=el.clientHeight;ratio=Math.min(devicePixelRatio,2);el.width=Math.max(1,Math.round(w*ratio));el.height=Math.max(1,Math.round(h*ratio));draw();};new ResizeObserver(resize).observe(el);resize();
  const pos=e=>{const r=el.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
  const zoom=(factor,x=w/2,y=h/2)=>{const [a,b]=geo(x,y);z=limit(z*factor,1,120);const s=scale();cx=wrap(a-(x-w/2)/s);cy=limit(b+(y-h/2)/s,-85,85);draw();};
  const reset=()=>{cx=0;cy=22;z=1;draw();};
  const select=(x,y)=>{if(!on)return;pin=geo(x,y);onPin(pin);draw();};
  el.addEventListener('pointerdown',e=>{if(e.button!==0||drag)return;keyboard=false;const [x,y]=pos(e);drag={id:e.pointerId,x,y,startX:x,startY:y,moved:false};el.setPointerCapture(e.pointerId);draw();});
  el.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const [x,y]=pos(e);if(!drag.moved&&Math.hypot(x-drag.startX,y-drag.startY)<5)return;drag.moved=true;el.classList.add('dragging');cx=wrap(cx+(drag.x-x)/scale());cy=limit(cy+(y-drag.y)/scale(),-85,85);drag.x=x;drag.y=y;draw();});
  el.addEventListener('pointerup',e=>{if(drag?.id!==e.pointerId)return;if(!drag.moved)select(...pos(e));drag=null;el.classList.remove('dragging');});
  for(const evt of ['pointercancel','lostpointercapture'])el.addEventListener(evt,e=>{if(drag?.id===e.pointerId){drag=null;el.classList.remove('dragging');}});
  el.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY>0?.8:1.25,...pos(e));},{passive:false});
  el.addEventListener('focus',()=>{keyboard=el.matches(':focus-visible');draw();});el.addEventListener('blur',()=>{keyboard=false;draw();});
  el.addEventListener('keydown',e=>{keyboard=true;const delta=30/scale();switch(e.key){case 'ArrowLeft':cx=wrap(cx-delta);break;case 'ArrowRight':cx=wrap(cx+delta);break;case 'ArrowUp':cy=limit(cy+delta,-85,85);break;case 'ArrowDown':cy=limit(cy-delta,-85,85);break;case '+':case '=':zoom(1.5);break;case '-':zoom(1/1.5);break;case 'Enter':case ' ':select(w/2,h/2);break;case 'Home':reset();break;default:return;}e.preventDefault();draw();});
  return {zoom,reset,newRound(){pin=null;actual=null;on=false;reset();},enable(){on=true;draw();},reveal(answer){on=false;actual=answer;const dx=wrap(answer[0]-pin[0]);const dy=answer[1]-pin[1];cx=wrap(pin[0]+dx/2);cy=(pin[1]+answer[1])/2;const unit=w/360;z=limit(Math.min(w*.68/(Math.max(1,Math.abs(dx))*unit),h*.70/(Math.max(1,Math.abs(dy))*unit)),1,65);draw();}};
}
