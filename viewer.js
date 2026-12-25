const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const rad=Math.PI/180;
const {PI}=Math;
const vertex=`attribute vec2 a; varying vec2 p; void main(){p=a;gl_Position=vec4(a,0.,1.);}`;
const fragment=`precision highp float; varying vec2 p;uniform vec4 camera;uniform sampler2D image;
void main(){vec3 d=normalize(vec3(p.x*camera.z*camera.w,p.y*camera.z,1.));
float c=cos(camera.y);float s=sin(camera.y);d=vec3(d.x,c*d.y+s*d.z,c*d.z-s*d.y);
float lon=atan(d.x,d.z)+camera.x;float lat=asin(clamp(d.y,-1.,1.));
vec2 uv=vec2(fract(lon/6.283185307+.5),.5-lat/3.141592654);gl_FragColor=texture2D(image,uv);}`;
function makeGL(canvas) {
  const gl=canvas.getContext('webgl',{alpha:false,antialias:false});
  if(!gl)return null;
  const sh=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
  const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,vertex));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const a=gl.getAttribLocation(p,'a');gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(a);
  const u=gl.getUniformLocation(p,'camera');gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  return { upload(img){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);}, draw(yaw,pitch,fov){gl.viewport(0,0,canvas.width,canvas.height);gl.uniform4f(u,yaw,pitch,Math.tan(fov/2),canvas.width/canvas.height);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);} };
}
export function streetViewer(el,canvas,fallback,onBearing) {
  let engine;try{engine=makeGL(canvas);}catch{engine=null;}
  let img,heading=0,yaw=0,pitch=0,fov=64*rad,drag=null,fallbackUrl='';
  const draw=()=>{
    if(!img)return;
    if(engine){ const dpr=Math.min(devicePixelRatio,2);const w=Math.round(el.clientWidth*dpr),h=Math.round(el.clientHeight*dpr);if(w&&h){if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}engine.draw(yaw,pitch,fov);} }
    else {const height=el.clientHeight*1.65*(64*rad/fov),width=height*2; const offset=((yaw/(2*PI)*width)%width);fallback.style.backgroundSize=`${width}px ${height}px`;fallback.style.backgroundPosition=`${(el.clientWidth-width)/2-offset}px ${clamp((el.clientHeight-height)/2 + pitch/PI*height,el.clientHeight-height,0)}px`;}
    onBearing((Math.round((heading+yaw/rad)%360)+360)%360);
  };
  const look=(x,y)=>{yaw=(yaw+x)%(2*PI);pitch=clamp(pitch+y,-1.2,1.2);draw();};
  const zoom=ratio=>{fov=clamp(fov*ratio,24*rad,85*rad);draw();};
  const reset=()=>{yaw=0;pitch=0;fov=64*rad;draw();};
  new ResizeObserver(draw).observe(el);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();engine=null;canvas.hidden=true;fallback.hidden=false;if(fallbackUrl)fallback.style.backgroundImage=`url(${JSON.stringify(fallbackUrl)})`;draw();});
  el.addEventListener('pointerdown',e=>{if(!img||e.target.closest('button')||drag||e.button!==0)return;drag={x:e.clientX,y:e.clientY,id:e.pointerId};el.setPointerCapture(e.pointerId);el.classList.add('dragging');});
  el.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const sensitivity=fov/Math.max(150,el.clientHeight);look((drag.x-e.clientX)*sensitivity,(e.clientY-drag.y)*sensitivity);drag.x=e.clientX;drag.y=e.clientY;});
  const stop=e=>{if(drag?.id===e.pointerId){drag=null;el.classList.remove('dragging');}};
  el.addEventListener('pointerup',stop);el.addEventListener('pointercancel',stop);el.addEventListener('lostpointercapture',stop);
  el.addEventListener('wheel',e=>{if(!img)return;e.preventDefault();zoom(e.deltaY>0?1.12:.89);},{passive:false});
  el.addEventListener('keydown',e=>{if(e.target!==el||!img)return;switch(e.key){case 'ArrowLeft':look(-.15,0);break;case 'ArrowRight':look(.15,0);break;case 'ArrowUp':look(0,.15);break;case 'ArrowDown':look(0,-.15);break;case '+':case '=':zoom(.82);break;case '-':zoom(1.22);break;case 'Home':reset();break;default:return;}e.preventDefault();});
  return {reset,zoom,clear(){img=null;},show(loaded,loc){
    img=loaded;heading=Number(loc.heading)||0;
    if(engine)try{engine.upload(img);}catch{engine=null;}
    fallbackUrl=loaded.src;canvas.hidden=!engine;fallback.hidden=!!engine;
    if(!engine)fallback.style.backgroundImage=`url(${JSON.stringify(fallbackUrl)})`;
    reset();
  }};
}
