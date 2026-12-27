
/* Optimized animation engine: cached glyph sprites + GPU points, with a CPU/static fallback. */
(()=>{
 const root=document.documentElement,hero=document.querySelector('.hero'),canvas=document.getElementById('digital-background'),terrain=document.querySelector('.terrain-view'),terrainCanvas=document.getElementById('terrain-canvas'),gpuCanvas=document.getElementById('terrain-gl'),status=document.getElementById('background-status'),indicator=document.getElementById('background-indicator'),terrainStatus=document.getElementById('terrain-status'),dialog=document.getElementById('command-dialog');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let ctx=null,wctx=null,gpu=null,gpuFailed=false,heroVisible=true,terrainVisible=false,running=false,frame=0,w=0,h=0,tw=0,th=0,cols=[],points=[],waveBuffer=null,phase=0,last=0,slow=0,accent='#5df49f',light=false,style='both',renders=0,staticDirty=true,glyphKey='',matrixActive=false,frameInterval=30;
 let press={x:.5,y:.5,active:false,strength:0,id:null},ripples=[],lastDrag=0,interactionCount=0,staticFrame=0,staticReset=0;
 const glyphs='01ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789$';
 // Personal references are deliberately mixed into otherwise random falling code.
 const references=['N4F33$','NF$','L0N3W0LF','$UCC3$$','R3V3NG3','P34C3','4LT3R 3G0'];
 let referenceOrder=[...references],referenceCursor=0,matrixTime=0;
 for(let i=referenceOrder.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[referenceOrder[i],referenceOrder[j]]=[referenceOrder[j],referenceOrder[i]]}
 function nextReference(){const word=referenceOrder[referenceCursor%referenceOrder.length];referenceCursor++;return word}
 const motion=()=>root.classList.contains('motion')&&!document.hidden&&!dialog.open;
 const matrixEligible=()=>motion()&&heroVisible&&(style==='both'||style==='matrix');
 const waveEligible=()=>motion()&&terrainVisible&&(style==='both'||style==='wave');
 function getStyle(){
   const next=getComputedStyle(root).getPropertyValue('--accent').trim()||'#5df49f', nextLight=root.dataset.theme==='light';
   if(next!==accent||nextLight!==light){accent=next;light=nextLight;glyphKey='';staticDirty=true}
   style=root.dataset.background||'both';
 }
 function colorRGB(){return [1,3,5].map(i=>parseInt(accent.slice(i,i+2),16)||0)}
 function sizeCanvas(el,container,maxWidth,maxHeight){
   const rect=container.getBoundingClientRect(),scale=Math.min(1,maxWidth/Math.max(1,rect.width),maxHeight/Math.max(1,rect.height));
   const width=Math.max(1,Math.floor(rect.width*scale)),height=Math.max(1,Math.floor(rect.height*scale));
   if(el.width!==width||el.height!==height){el.width=width;el.height=height}return [width,height];
 }
 // Cache each column as a graduated sprite; each frame needs only one drawImage per column.
 function makeGlyphSprite(c,spacing){
   // Pre-render sprites only when a column respawns or the accent changes.
   // Hidden words are contiguous top-to-bottom sequences, surrounded by random glyphs.
   if(!c.sequence){
     const word=c.reference||'',len=Math.max(c.len,word.length+3);
     c.sequence=Array.from({length:len},()=>glyphs[Math.floor(Math.random()*glyphs.length)]);
     c.eggStart=word?1+Math.floor(Math.random()*(len-word.length-1)):-1;
     if(word)for(let j=0;j<word.length;j++)c.sequence[c.eggStart+j]=word[j];
     c.eggEnd=c.eggStart+word.length;
   }
   const len=c.sequence.length;
   function renderVariant(variant){
     const sprite=document.createElement('canvas');sprite.width=Math.ceil(spacing+8);sprite.height=spacing*len+4;
     const a=sprite.getContext('2d');a.font=(spacing-3)+'px monospace';a.textAlign='center';a.textBaseline='middle';a.fillStyle=accent;
     for(let j=0;j<len;j++){
       const normal=(light ? .32 : .60)*((j+1)/len)*c.fade;
       const hidden=c.reference&&j>=c.eggStart&&j<c.eggEnd;
       a.globalAlpha=hidden&&variant==='bright'?Math.min(light ? .75 : .90,normal*1.6+.16):hidden&&variant==='dim'?normal*.40:normal;
       a.fillText(c.sequence[j],sprite.width/2,(j+.5)*spacing+2);
     }
     return sprite;
   }
   c.sprite=renderVariant('normal');c.size=spacing;
   if(c.reference){c.brightSprite=renderVariant('bright');c.dimSprite=renderVariant('dim');if(!Number.isFinite(c.glitchAt))c.glitchAt=matrixTime+1.8+Math.random()*6.5}
   else{c.brightSprite=null;c.dimSprite=null;c.glitchAt=Infinity}
 }
 function buildSprites(){const step=w<600?15:18;for(const c of cols)makeGlyphSprite(c,step);glyphKey=accent+light}
 function initMatrix(){
   if(!ctx){try{ctx=canvas.getContext('2d',{alpha:true})}catch{}if(!ctx)return}
   [w,h]=sizeCanvas(canvas,hero,1050,650);
   const count=Math.max(9,Math.min(34,Math.floor(w/31))),step=w/count;
   const seeds=new Set();const wanted=Math.min(references.length,Math.floor(count/3));
   for(let j=0;j<wanted;j++)seeds.add(Math.min(count-1,Math.floor((j+.25+Math.random()*.5)*count/wanted)));
   cols=Array.from({length:count},(_,i)=>({x:i*step+step*.5,y:Math.random()*(h+170)-100,speed:25+Math.random()*47,len:8+Math.floor(Math.random()*6),fade:i/count*.55+.45,sprite:null,reference:seeds.has(i)?nextReference():null,sequence:null,glitchAt:Infinity}));
   buildSprites();
   hero.dataset.referenceColumns=String(cols.filter(c=>c.reference).length);
 }
 function matrix(dt){
   if(!ctx)return;matrixActive=true;ctx.clearRect(0,0,w,h);matrixTime+=dt;
   if(glyphKey!==accent+light)buildSprites();
   let activeWords=0,glitches=0;
   for(const c of cols){
     c.y+=c.speed*dt;
     if(c.y-c.sprite.height>h){
       c.y=-Math.random()*150;c.speed=25+Math.random()*47;c.reference=Math.random()<.20?nextReference():null;
       c.sequence=null;c.glitchAt=Infinity;makeGlyphSprite(c,c.size);
     }
     let sprite=c.sprite;
     if(c.reference){
       activeWords++;
       const relative=matrixTime-c.glitchAt;
       // One quick dim/bright reveal, then a long cooldown. Never flash continuously.
       if(relative>=0&&relative<.14){sprite=c.dimSprite;glitches++}
       else if(relative>=.14&&relative<.31){sprite=c.brightSprite;glitches++}
       else if(relative>=.31)c.glitchAt=matrixTime+4.5+Math.random()*7;
     }
     ctx.drawImage(sprite,c.x-sprite.width/2,c.y-sprite.height);
   }
   if(renders%15===0){hero.dataset.referenceColumns=String(activeWords);hero.dataset.referenceGlitches=String(glitches);hero.dataset.referenceSelections=String(referenceCursor)}
 }
 function wipeMatrix(){if(ctx&&matrixActive){ctx.clearRect(0,0,w,h);matrixActive=false}}
 function initWave(){
   if(!wctx){try{wctx=terrainCanvas.getContext('2d',{alpha:true})}catch{}if(!wctx)return}
   [tw,th]=sizeCanvas(terrainCanvas,terrain,1180,380);waveBuffer=wctx.createImageData(tw,th);
   const rows=tw<550?30:62,columns=tw<550?68:145;
   terrain.dataset.pointCount=String(rows*columns);
   points=Array.from({length:rows},(_,row)=>{
     const z=row/(rows-1),base=th*(.16+.70*Math.pow(z,1.30)),amplitude=th*(.085+.115*z),width=.40+.30*z;
     return {z,base,amplitude,pts:Array.from({length:columns},(_,col)=>{let u=col/(columns-1)*2-1;return {u,x:tw*(.5+u*width),a:u*3.7+z*6.2,b:u*7.4-z*4.1,c:u*1.85+z*4.8}})};
   });staticDirty=true;if(gpu)uploadGPU();
 }
 const vs=`
 attribute vec2 a_point;
 uniform vec2 u_size;
 uniform float u_phase;
 uniform vec3 u_press;
 uniform vec3 u_ripple0;
 uniform vec3 u_ripple1;
 uniform float u_light;
 varying float v_alpha;
 float impulse(vec2 p,vec3 r){if(r.z>4.5)return 0.0;vec2 delta=(p-r.xy)*vec2(u_size.x/u_size.y,1.0);float d=length(delta),radius=r.z*.19;float ring=d-radius;return .065*cos(ring*19.0)*exp(-ring*ring*43.0-r.z*.91);}
 void main(){
   float u=a_point.x,z=a_point.y;
   vec2 p=vec2(.5+u*(.40+.30*z),.16+.70*pow(z,1.30)+(.085+.115*z)*(.61*sin(u*3.7+z*6.2-u_phase)+.27*sin(u*7.4-z*4.1+u_phase*.72)+.20*sin(u*1.85+z*4.8-u_phase*.48)));
   vec2 delta=(p-u_press.xy)*vec2(u_size.x/u_size.y,1.0);
   float push=.083*u_press.z*exp(-dot(delta,delta)*19.0);
   float rip=impulse(p,u_ripple0)+impulse(p,u_ripple1);
   p.y+=rip-push;
   p.x+=delta.x*push*.13/(u_size.x/u_size.y);
   gl_Position=vec4(p.x*2.0-1.0,1.0-p.y*2.0,0.0,1.0);
   gl_PointSize=1.35+z*2.15;
   v_alpha=min(1.0,mix(.93,.76,u_light)*(.25+.72*pow(z,.78))+abs(rip)*2.2+push*.7);
 }`;
 const fs=`
 precision mediump float;
 uniform vec3 u_color;
 varying float v_alpha;
 void main(){float d=length(gl_PointCoord-vec2(.5));float a=(1.0-smoothstep(.25,.50,d))*v_alpha;if(a<.015)discard;gl_FragColor=vec4(u_color,a);}
 `;
 function uploadGPU(){
   if(!gpu||!points.length)return;
   const {gl,buffer}=gpu,arr=new Float32Array(points.length*points[0].pts.length*2);let i=0;
   for(const row of points)for(const p of row.pts){arr[i++]=p.u;arr[i++]=row.z}
   gpuCanvas.width=tw;gpuCanvas.height=th;gl.viewport(0,0,tw,th);
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW);
   gpu.count=i/2;
 }
 function initGPU(){
   if(gpu||gpuFailed||!points.length)return !!gpu;
   try{
     const gl=gpuCanvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true,powerPreference:'low-power',failIfMajorPerformanceCaveat:true});
     if(!gl)throw new Error('GPU unavailable');
     function shader(type,source){const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));return shader}
     const p=gl.createProgram(),vert=shader(gl.VERTEX_SHADER,vs),frag=shader(gl.FRAGMENT_SHADER,fs);
     gl.attachShader(p,vert);gl.attachShader(p,frag);gl.linkProgram(p);
     if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
     gl.deleteShader(vert);gl.deleteShader(frag);gl.useProgram(p);
     const names=['u_size','u_phase','u_press','u_ripple0','u_ripple1','u_light','u_color'],uniform={};
     for(const n of names)uniform[n]=gl.getUniformLocation(p,n);
     const buffer=gl.createBuffer(),point=gl.getAttribLocation(p,'a_point');
     gpu={gl,p,buffer,point,uniform,count:0};uploadGPU();
     gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
     gpuCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();gpuFailed=true;gpu=null;terrain.classList.remove('gpu-live');staticDirty=true});
     return true;
   }catch(e){gpuFailed=true;return false}
 }
 function drawGPU(now){
   const {gl,p,buffer,point,uniform:q,count}=gpu;
   const color=colorRGB(),r0=ripples[0]||{x:0,y:0,at:now-9999},r1=ripples[1]||{x:0,y:0,at:now-9999};
   terrain.classList.add('gpu-live');gl.viewport(0,0,tw,th);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(p);
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(point);gl.vertexAttribPointer(point,2,gl.FLOAT,false,0,0);
   gl.uniform2f(q.u_size,tw,th);gl.uniform1f(q.u_phase,phase);
   gl.uniform3f(q.u_color,color[0]/255,color[1]/255,color[2]/255);gl.uniform1f(q.u_light,light?1:0);
   gl.uniform3f(q.u_press,press.x,press.y,press.strength);
   gl.uniform3f(q.u_ripple0,r0.x,r0.y,(now-r0.at)/1000);gl.uniform3f(q.u_ripple1,r1.x,r1.y,(now-r1.at)/1000);
   gl.drawArrays(gl.POINTS,0,count);terrain.dataset.renderer='GPU';
 }
 function drawCPU(t,now,interactive){
   if(!wctx||!waveBuffer)return;terrain.classList.remove('gpu-live');
   const data=waveBuffer.data,[red,green,blue]=colorRGB(),aspect=tw/th,active=interactive&&press.strength>.005,events=interactive?ripples.map(r=>{const age=(now-r.at)/1000;return {x:r.x*tw,y:r.y*th,radius:age*.19,decay:Math.exp(-age*.91),age}}).filter(r=>r.age<4.5):[];
   data.fill(0);
   for(const row of points){
     const radius=.56+row.z*1.13,edge=(radius+.45)*(radius+.45),opacity=(light ? .76 : .93)*(.25+.72*Math.pow(row.z,.78))*255;
     for(const p of row.pts){
       let px=p.x;if(px<-2||px>tw+2)continue;
       let y=row.base+row.amplitude*(.61*Math.sin(p.a-t)+.27*Math.sin(p.b+t*.72)+.20*Math.sin(p.c-t*.48));
       if(active){const dx=(px/tw-press.x)*aspect,dy=y/th-press.y,push=.083*press.strength*Math.exp(-(dx*dx+dy*dy)*19);y-=push*th;px+=dx*push*.13/aspect*tw}
       for(const r of events){const dx=(px-r.x)/th,dy=(y-r.y)/th,limit=r.radius+.40;if(Math.abs(dx)>limit||Math.abs(dy)>limit)continue;const ring=Math.sqrt(dx*dx+dy*dy)-r.radius;if(Math.abs(ring)>.40)continue;y+=th*.065*Math.cos(ring*19)*Math.exp(-ring*ring*43)*r.decay}
       if(y<-2||y>th+2)continue;
       const cx=Math.round(px),cy=Math.round(y),spread=radius>1.25?2:1;
       for(let dy=-spread;dy<=spread;dy++){
         const py=cy+dy;if(py<0||py>=th)continue;const ddY=py-y;
         for(let dx=-spread;dx<=spread;dx++){
           const xx=cx+dx;if(xx<0||xx>=tw)continue;const ddX=xx-px,weight=Math.min(1,(edge-ddX*ddX-ddY*ddY)/(radius+.25));if(weight<=0)continue;
           const i=(py*tw+xx)*4,a=weight*opacity;data[i]=red;data[i+1]=green;data[i+2]=blue;data[i+3]=Math.min(255,data[i+3]+a*(1-data[i+3]/255));
         }
       }
     }
   }
   wctx.putImageData(waveBuffer,0,0);terrain.dataset.renderer='CPU';staticDirty=false;
 }
 function staticWave(){terrain.classList.remove('gpu-live');if(staticDirty){if(!points.length)initWave();drawCPU(phase,performance.now(),false)}}
 function stop(){running=false;cancelAnimationFrame(frame);frame=0;last=0;slow=0;hero.dataset.bgRunning='false';terrain.dataset.waveRunning='false';terrain.classList.remove('gpu-live')}
 function fallback(){stop();wipeMatrix();root.dataset.performanceLimited='true';document.dispatchEvent(new Event('lonewolf-performance-fallback'))}
 function label(){
   const capable=root.classList.contains('motion'),limited=root.dataset.performanceLimited==='true';
   const b=limited?'Static · performance fallback':!capable?'Static · Lite mode':style==='none'?'Static grid':style==='both'?'Matrix + wave':style==='matrix'?'Matrix rain':'Dot wave';
   status.textContent=b;indicator.textContent='Background: '+b;
   terrain.querySelector('.terrain-interaction').textContent=reduced.matches?'REDUCED MOTION':'INTERACTIVE';
   terrainStatus.textContent=limited?'Static field · performance fallback':waveEligible()?'Interactive motion':capable&&(style==='both'||style==='wave')?'Paused':'Static field';
 }
 function schedule(){if(running)frame=requestAnimationFrame(tick)}
 function tick(now){
   frame=0;if(!matrixEligible()&&!waveEligible()){sync();return}
   if(last&&now-last<frameInterval){schedule();return}
   const delta=last?now-last:33;last=now;const started=performance.now(),dt=Math.min(.10,delta/1000);renders++;
   if(matrixEligible()){if(!cols.length)initMatrix();matrix(dt)}else wipeMatrix();
   if(waveEligible()){
     if(!points.length)initWave();phase+=dt*.135;
     press.strength+=(Number(press.active)-press.strength)*Math.min(1,dt*5.5);
     ripples=ripples.filter(r=>now-r.at<4500);
     if(initGPU())drawGPU(now);else drawCPU(phase,now,true);
     staticDirty=true;
   }
   const paint=performance.now()-started;
   if(renders%15===0){terrain.dataset.renderMs=paint.toFixed(1);terrain.dataset.phase=phase.toFixed(3);terrain.dataset.ripples=String(ripples.length);terrain.dataset.dragging=String(press.active)}
   if(delta>145||paint>40)slow++;else slow=Math.max(0,slow-1);
   if(slow>=6){if(frameInterval<47){frameInterval=47;slow=0}else{fallback();return}}
   schedule();
 }
 function sync(){
   getStyle();const m=matrixEligible(),v=waveEligible();hero.dataset.bgRunning=String(m);terrain.dataset.waveRunning=String(v);
   if(!m)wipeMatrix();if(!v)staticWave();
   if(!m&&!v){if(running)stop();label();return}
   if(!running){running=true;last=0;slow=0;frameInterval=30;schedule()}label();
 }
 function coords(event){const rect=terrain.getBoundingClientRect();return {x:Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width)),y:Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height))}}
 function pulse(x,y,now=performance.now()){ripples.unshift({x,y,at:now});ripples=ripples.slice(0,2);terrain.dataset.interactions=String(++interactionCount);terrain.dataset.ripples=String(ripples.length)}
 function onDemand(){
   if(waveEligible()||reduced.matches||staticFrame)return;
   staticFrame=requestAnimationFrame(()=>{staticFrame=0;press.strength=press.active?1:.7;drawCPU(phase,performance.now(),true)});
 }
 function finish(event){
   if(event&&press.id!==null&&event.pointerId!==press.id)return;
   press.active=false;terrain.dataset.dragging='false';press.id=null;
   if(!waveEligible()){clearTimeout(staticReset);staticReset=setTimeout(()=>{press.strength=0;ripples=[];staticDirty=true;staticWave()},250)}
 }
 terrain.addEventListener('pointerdown',event=>{
   if(event.button!==0||reduced.matches)return;
   clearTimeout(staticReset);const p=coords(event);press.x=p.x;press.y=p.y;press.active=true;press.strength=waveEligible()?Math.max(press.strength,.25):1;press.id=event.pointerId;
   terrain.dataset.dragging='true';pulse(p.x,p.y);lastDrag=performance.now();
   try{terrain.setPointerCapture(event.pointerId)}catch{}
   onDemand();
 });
 terrain.addEventListener('pointermove',event=>{
   if(!press.active||event.pointerId!==press.id)return;const p=coords(event),now=performance.now();
   press.x=p.x;press.y=p.y;
   if(now-lastDrag>235){pulse(p.x,p.y,now);lastDrag=now}
   onDemand();
 });
 terrain.addEventListener('pointerup',finish);terrain.addEventListener('pointercancel',finish);terrain.addEventListener('lostpointercapture',finish);
 terrain.addEventListener('keydown',event=>{if((event.key==='Enter'||event.key===' ')&&!reduced.matches){event.preventDefault();press.x=.5;press.y=.52;press.strength=1;pulse(.5,.52);if(!waveEligible()){onDemand();finish()}}});
 let resizeTimer=0;
 window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(ctx)initMatrix();if(wctx)initWave();last=0;slow=0;sync()},130)},{passive:true});
 if('IntersectionObserver' in window){
   new IntersectionObserver(entries=>{heroVisible=entries[0].intersectionRatio>=.10;sync()},{threshold:[0,.10]}).observe(hero);
   new IntersectionObserver(entries=>{terrainVisible=entries[0].intersectionRatio>=.15;if(!terrainVisible)finish();sync()},{threshold:[0,.15]}).observe(terrain);
 }else terrainVisible=true;
 document.addEventListener('visibilitychange',()=>{if(document.hidden)finish();sync()});
 document.addEventListener('lonewolf-effects',sync);
 document.addEventListener('lonewolf-appearance',()=>{staticDirty=true;sync()});
 if('MutationObserver' in window)new MutationObserver(sync).observe(dialog,{attributes:true,attributeFilter:['open']});
 initWave();sync();
})();

