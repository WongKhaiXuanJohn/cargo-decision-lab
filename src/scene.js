/* Small orthographic 3D renderer. All geometry, lighting and camera transforms
   are local; Canvas 2D also works on machines with WebGL disabled. */
(function () {
  "use strict";
  const canvas = document.querySelector("#sea");
  const screen = canvas.getContext("2d");
  const mapBack=document.createElement("canvas"), mapFront=document.createElement("canvas");
  let ctx=screen;
  const mesh = [], ports = [{x:-2.7,y:-6.2,id:"A"},{x:3.0,y:-6.1,id:"B"},{x:-8.1,y:-.6,id:"C"},{x:8.1,y:-.75,id:"D"}];
  let yaw=-.13, pitch=.77,zoom=1,focus="A", conditional=null, queued=false;
  let W=0,H=0,scale=1,cs=1,sn=0,cp=1,sp=0;
  function project([x,y,z]) {
    const back=x*sn+y*cs;
    return [W*.5+(x*cs-y*sn)*scale,H*.59+(back*sp-z*cp)*scale,back*cp+z*sp];
  }
  function face(points,hex){
    const [a,b,c]=points, u=b.map((v,i)=>v-a[i]), v=c.map((n,i)=>n-a[i]);
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const len=Math.hypot(...n)||1;
    const lum=.72+.31*(n[0]*-.35+n[1]*-.48+n[2]*.8)/len;
    const rgb=[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*lum))));
    mesh.push({p:points,c:'rgb('+rgb.join(',')+')'});
  }
  function extrusion(out,z1,z2,col,top=col){
    const lower=out.map(([x,y])=>[x,y,z1]), upper=out.map(([x,y])=>[x,y,z2]);
    for(let i=0;i<out.length;i++){const j=(i+1)%out.length;face([lower[i],lower[j],upper[j],upper[i]],col);}
    face(upper,top);
  }
  function box(x,y,z,w,d,h,col,top=col){extrusion([[x-w/2,y-d/2],[x+w/2,y-d/2],[x+w/2,y+d/2],[x-w/2,y+d/2]],z,z+h,col,top);}
  function cylinder(x,y,z,r,h,col,top=col){const outline=[];for(let i=0;i<24;i++){const a=i*Math.PI/12;outline.push([x+r*Math.cos(a),y+r*Math.sin(a)])}extrusion(outline,z,z+h,col,top);}
  function dome(x,y,z,r,ht,color){const point=(i,j)=>{const a=i*Math.PI/12,b=j*Math.PI/16;return[x+r*Math.cos(a)*Math.cos(b),y+r*Math.sin(a)*Math.cos(b),z+ht*Math.sin(b)]};for(let j=0;j<8;j++)for(let i=0;i<24;i++)face([point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)],color);}
  function beam(a,b,r,col){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],length=Math.hypot(dx,dy,dz);
    const h=Math.hypot(dx,dy),u=h?[dy/h,-dx/h,0]:[1,0,0],v=[(dy*u[2]-dz*u[1])/length,(dz*u[0]-dx*u[2])/length,(dx*u[1]-dy*u[0])/length];
    const ring=(p,i)=>p.map((n,j)=>n+r*(u[j]*Math.cos(i*Math.PI/2)+v[j]*Math.sin(i*Math.PI/2)));
    for(let i=0;i<4;i++)face([ring(a,i),ring(b,i),ring(b,i+1),ring(a,i+1)],col);
  }
  // Cargo vessel pointing east, with a stepped hull and four spherical tanks.
  const sy=3.25;
  const hull=[[-3.9,-.68],[-3.50,-.95],[2.75,-.95],[3.67,-.59],[4.28,0],[3.67,.59],[2.75,.95],[-3.5,.95],[-3.9,.68]].map(([x,y])=>[x,y+sy]);
  extrusion(hull,.01,.25,"#d26548");extrusion(hull,.25,.70,"#223644","#bb7761");
  for(const x of [-1.62,-.27,1.08,2.43]){
    cylinder(x,sy,.70,.64,.16,"#97aeb0");dome(x,sy,.86,.65,.67,"#edf3df");cylinder(x,sy,1.51,.09,.04,"#dfc783");
  }
  box(-3.05,sy,.70,.94,1.34,.52,"#e5edda");box(-3.12,sy,1.22,.82,1.45,.27,"#e5edda");
  box(-3.1,sy+.732,1.30,.67,.023,.10,"#204552");
  box(-3.5,sy-.25,1.47,.28,.31,.44,"#e7a253");box(-3.5,sy-.25,1.88,.28,.31,.09,"#223746");
  beam([-3.0,sy,1.46],[-3.0,sy,2.03],.045,"#e3e6d0");
  beam([-3.0,sy-.32,1.86],[-3.0,sy+.32,1.86],.028,"#e3e6d0");
  for (const side of [-1,1]) {
    for(let x=-3.35;x<=3.14;x+=.52)beam([x,sy+.87*side,.70],[x,sy+.87*side,.89],.018,"#e2d5b7");
    beam([-3.42,sy+.87*side,.87],[3.22,sy+.87*side,.87],.023,"#e3d9b9");
    beam([-2.45,sy+.74*side,.78],[2.99,sy+.74*side,.78],.06,"#ccad80");
  }
  const shipMesh=mesh.splice(0);
  for(const port of ports){
    const {x,y}=port;
    box(x,y,.01,3.45,1.70,.28,"#586b70","#a2b1a6");
    box(x,y+1.04,.01,2.65,.42,.19,"#485e65","#b5b4a0");
    const tanks=port.id==="D"?[-1.05,-.25,.55]:port.id==="C"?[-.49]:[-.77,.30];
    const radius=port.id==="C" ? .65 : port.id==="D" ? .35 : .45;
    for(const tx of tanks){
      cylinder(x+tx,y-.16,.29,radius,.57,"#b5cbc6");
      dome(x+tx,y-.16,.86,radius,.15,"#d8e6dc");
    }
    for(const ox of [-1.08,-.36,.36,1.08]){
      cylinder(x+ox,y+1.22,.02,.075,.22,"#88795e","#e7c375");
    }
    box(x+1.09,y+.18,.30,.58,.69,.40,"#a8b9b0");
    for(const ox of [-1.13,1.16]){const q=x+ox;beam([q,y+.64,.28],[q,y+.64,1.27],.06,"#f0b361");beam([q,y+.64,1.27],[q+.16,y+1.25,1.58],.075,"#f1b25b");beam([q+.16,y+1.25,1.58],[q+.16,y+1.25,.92],.02,"#e0d6b7")}
  }
  function line(points,color,width,dash=[]){ctx.beginPath();points.forEach((p,i)=>{const [x,y]=project(p);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);}
  // Curved paths have a water-level footprint and an elevated centreline.
  function routePoint(port,t,height) {
    const side = Math.sign(port.x);
    const u = 1-t;
    const x = u*u*u*.7 + 3*u*u*t*(.7+side*2.0) + 3*u*t*t*(port.x+side*.35) + t*t*t*port.x;
    const y = u*u*u*(sy-.80) + 3*u*u*t*(sy-1.5) + 3*u*t*t*(port.y+3.20) + t*t*t*(port.y+1.30);
    return [x,y,.04+height*Math.sin(Math.PI*t)];
  }
  function marker(point, radius, fill) {
    const [x,y]=project(point);
    ctx.beginPath();ctx.arc(x,y,radius,0,2*Math.PI);ctx.fillStyle=fill;ctx.fill();
  }
  function chevron(port,t,height,color) {
    const [x,y]=project(routePoint(port,t,height));
    const [x2,y2]=project(routePoint(port,t+.012,height));
    const angle=Math.atan2(y2-y,x2-x), size=Math.max(4,scale*.17);
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    ctx.beginPath();ctx.moveTo(size,0);ctx.lineTo(-size*.6,-size*.53);
    ctx.lineTo(-size*.19,0);ctx.lineTo(-size*.6,size*.53);
    ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.restore();
  }
  function drawRoute(port) {
    const active=port.id===focus, preview=port.id===conditional;
    const height = active ? 0.95 : 0.49;
    const water=[],raised=[],forecast=[];
    for(let i=0;i<=64;i++){
      const t=i/64;
      water.push(routePoint(port,t,0));
      raised.push(routePoint(port,t,height));
      forecast.push(routePoint(port,t,1.62));
    }
    const ink=active?"#61efc8":"#93b4c5";
    ctx.lineCap="round";ctx.lineJoin="round";
    line(water,"rgba(3,30,45,.60)",active?4:3);
    line(water,"rgba(144,210,216,.40)",1,[2,6]);
    // Faint verticals anchor the elevated line to the sea plane.
    for(const i of [16,32,48])line([water[i],raised[i]],"rgba(162,230,223,.24)",1);
    line(raised,active?"rgba(43,229,184,.17)":"rgba(123,166,183,.14)",active?12:6);
    line(raised,active?"#15545c":"#375563",active?7.3:3.8);
    line(raised,ink,active?3.2:1.45);
    for(const t of [.39,.73])chevron(port,t,height,active?"#dafff4":"#d0e0e7");
    if(preview){
      line(forecast,"rgba(255,190,83,.16)",10);
      line(forecast,"#ffc66a",3,[8,6]);
      for(const t of [.40,.72])chevron(port,t,1.62,"#ffe6ad");
    }
    const endpoint=water[64], tint=preview?"#ffd58f":ink;
    const ring=[];
    for(let i=0;i<=48;i++){
      const a=i*Math.PI/24;ring.push([endpoint[0]+.27*Math.cos(a),endpoint[1]+.27*Math.sin(a),.06]);
    }
    line(ring,tint,1.35);marker(endpoint,2.4,tint);
  }
  // Rasterise the ship for each heading. The moving water and hull can then
  // animate independently of the terminal meshes on lower-powered laptops.
  const hullCache = new Map();
  function vesselSprite(heading) {
    const key = Math.round(heading * 36 / Math.PI);
    if (hullCache.has(key)) return hullCache.get(key);
    const angle=key*Math.PI/36, cos=Math.cos(angle), sin=Math.sin(angle);
    const size=Math.ceil(6.4*scale+16), ratio=Math.min(window.devicePixelRatio||1,2);
    const sprite=document.createElement("canvas");
    sprite.width=sprite.height=Math.ceil(size*ratio);
    const pen=sprite.getContext("2d");pen.scale(ratio,ratio);
    const surfaces=shipMesh.map(f=>{
      const points=f.p.map(([x,y,z])=>{
        const sx=(x*cos-(y-sy)*sin)*shipScale, yy=(x*sin+(y-sy)*cos)*shipScale;
        const depth=sx*sn+yy*cs;
        return [size/2+(sx*cs-yy*sn)*scale,size/2+(depth*sp-z*shipScale*cp)*scale,depth*cp+z*shipScale*sp];
      });
      return {points,color:f.c,depth:points.reduce((sum,p)=>sum+p[2],0)/points.length};
    }).sort((a,b)=>a.depth-b.depth);
    for (const f of surfaces) {
      pen.beginPath();f.points.forEach(([x,y],i)=>i?pen.lineTo(x,y):pen.moveTo(x,y));
      pen.closePath();pen.fillStyle=f.color;pen.fill();pen.strokeStyle=f.color;pen.lineWidth=.35;pen.stroke();
    }
    if(hullCache.size>=20) hullCache.delete(hullCache.keys().next().value);
    const result={sprite,size};hullCache.set(key,result);return result;
  }

  const shipScale=.64;
  let elapsed=0, seaTime=0, sailing=false;
  const duration=20000;
  const sailButton=document.querySelector("#sail");
  function updateSailButton() {
    sailButton.disabled=!focus;
    sailButton.textContent=sailing?"Pause":elapsed>=duration?"Replay route":elapsed?"Resume":"Play route";
    sailButton.title=focus?"Preview the vessel’s approach to Buyer "+focus:"A sailing preview requires a cleared destination.";
  }
  sailButton.onclick=()=>{
    if (!focus) return;
    if(elapsed>=duration)elapsed=0;
    sailing=!sailing;updateSailButton();redraw();
  };
  function vesselPose() {
    const port=ports.find(p=>p.id===focus);
    const startHeading=-.13;
    if(!port || elapsed===0)return {point:[.7,sy-.8,0],heading:startHeading,speed:0};
    const phase=Math.min(1,elapsed/duration);
    // Ease out through the final approach and stop clear of the jetty.
    const progress=phase*phase*(3-2*phase)*.79;
    const point=routePoint(port,progress,0), next=routePoint(port,progress+.002,0);
    const target=Math.atan2(next[1]-point[1],next[0]-point[0]);
    const turn=Math.min(1,phase/.27);
    const heading=startHeading+(target-startHeading)*turn*turn*(3-2*turn);
    return {point,heading,speed:Math.sin(phase*Math.PI)};
  }
  function drawSea(time) {
    for(let i=0;i<86;i++){
      const x=((i*61)%257)/10-12.5,y=((i*109)%219)/10-11;
      const phase=time*.00075+i*2.4, intensity=(1+Math.sin(phase))*.5;
      const dx=Math.cos(phase)*.14, length=.18+intensity*.30;
      line([[x+dx,y,.01],[x+dx+length*.45,y-.035,.025],[x+dx+length,y,.01]],
        "rgba(166,225,227,"+(.035+intensity*.14)+")",.75);
    }
  }
  function drawVessel(time) {
    const {point,heading,speed}=vesselPose();
    const cos=Math.cos(heading),sin=Math.sin(heading);
    const local=(x,y,z)=>[point[0]+(x*cos-y*sin)*shipScale,point[1]+(x*sin+y*cos)*shipScale,z];
    if(speed>.01){
      const phase=time*.0016;
      // Narrow churn behind the stern fans out into two thinning foam trails.
      for(const side of [-1,1]){
        for(let i=0;i<28;i++){
          const t=((i/28+phase*.14)%1), width=.42+t*1.35*speed;
          const stern=-3.6-t*5.4*speed, ripple=.08*Math.sin(t*20+phase);
          const alpha=(1-t)*speed;
          line([local(stern,side*(width+ripple),.01),local(stern-.32,side*(width+.08+ripple),.015)],
            "rgba(214,246,244,"+(alpha*.73)+")",1.2+alpha);
          line([local(stern,side*(width*.40+ripple),.01),local(stern-.22,side*(width*.42+ripple),.01)],
            "rgba(150,224,223,"+(alpha*.38)+")",1.1);
        }
        line([local(4.14,0,.04),local(3.7,side*.55,.025),local(2.9,side*1.02,.015)],
          "rgba(228,250,244,"+(speed*.8)+")",1.7);
      }
    }
    const {sprite,size}=vesselSprite(heading);
    const [x,y]=project(point);
    ctx.save();ctx.translate(x,y+Math.sin(time*.0011)*.45);
    ctx.rotate(Math.sin(time*.00087)*.003);
    ctx.drawImage(sprite,-size/2,-size/2,size,size);ctx.restore();
  }
  function paintSignals(time) {
    if (!mapBack.width || !W || !H) return;
    ctx=screen;
    ctx.drawImage(mapBack,0,0,W,H);
    drawSea(time);
    const port=ports.find(p=>p.id===(conditional||focus));
    if(port){
      const height=conditional?1.62:.95;
      const t=.12+.77*((time/2800)%1);
      const color=conditional?"#ffca76":"#6bffd5";
      marker(routePoint(port,t,height),7,conditional?"rgba(255,201,103,.18)":"rgba(104,255,208,.19)");
      marker(routePoint(port,t,height),3.7,color);
      marker(routePoint(port,t,height),1.6,"#ffffff");
    }
    drawVessel(time);
    ctx.drawImage(mapFront,0,0,W,H);
  }
  let animation=0, lastFrame=0;
  const reducedMotion=window.matchMedia?.("(prefers-reduced-motion: reduce)");
  function animate(time) {
    animation=0;
    if(document.hidden || (reducedMotion?.matches && !sailing)){lastFrame=0;return;}
    const delta=lastFrame?Math.min(120,time-lastFrame):42;
    if(delta>=40){
      if(sailing){
        elapsed=Math.min(duration,elapsed+delta);
        if(elapsed>=duration){sailing=false;updateSailButton();}
      }
      if(!reducedMotion?.matches)seaTime+=delta;
      paintSignals(seaTime);lastFrame=time;
    }
    animation=requestAnimationFrame(animate);
  }
  function draw(){
    queued=false; const rect=canvas.getBoundingClientRect();W=rect.width;H=rect.height;if(!W||!H)return;
    const dpr=Math.min(window.devicePixelRatio||1,2);if(canvas.width!==Math.round(W*dpr)||canvas.height!==Math.round(H*dpr)){canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr)}
    for(const layer of [mapBack,mapFront]){
      if(layer.width!==canvas.width || layer.height!==canvas.height){layer.width=canvas.width;layer.height=canvas.height;}
    }
    screen.setTransform(dpr,0,0,dpr,0,0);ctx=mapBack.getContext("2d");
    ctx.setTransform(dpr,0,0,dpr,0,0);cs=Math.cos(yaw);sn=Math.sin(yaw);cp=Math.cos(pitch);sp=Math.sin(pitch);scale=Math.min(W/21.7,H/13.4)*zoom;
    const viewKey=[scale,yaw,pitch,dpr].join("/");
    if(hullCache.viewKey!==viewKey){hullCache.clear();hullCache.viewKey=viewKey;}
    ctx.lineCap="round";ctx.lineJoin="round";
    const water=ctx.createLinearGradient(0,0,W*.76,H);water.addColorStop(0,"#0c2a3f");water.addColorStop(.52,"#0f4858");water.addColorStop(1,"#125457");ctx.fillStyle=water;ctx.fillRect(0,0,W,H);
    for(let i=-26;i<27;i++){line([[i,-24,0],[i,24,0]],"rgba(137,209,204,.041)",.7);line([[-26,i,0],[26,i,0]],"rgba(137,209,204,.041)",.7);}
    // Sea ripples and wake, fixed in world space through camera rotation.
    for(let i=0;i<220;i++){const x=((i*137)%241)/10-12,y=((i*73)%187)/10-9;line([[x,y,.008],[x+.10+(i%3)*.08,y-.015,.008]],"rgba(152,223,218,.17)",.9);}
    ports.forEach(drawRoute);
    ctx=mapFront.getContext("2d");ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
    const faces=mesh.map(f=>{const pp=f.p.map(project);return{pp,c:f.c,depth:pp.reduce((s,p)=>s+p[2],0)/pp.length}}).sort((a,b)=>a.depth-b.depth);
    for(const f of faces){ctx.beginPath();f.pp.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=f.c;ctx.fill();ctx.lineWidth=.45;ctx.strokeStyle=f.c;ctx.stroke()}
    ports.forEach(({x,y,id})=>{
      const [px,py]=project([x,y,.3]);const ly=Math.min(H-63,Math.max(79,py-1.55*scale));
      const label="Buyer "+id;ctx.font="600 13px system-ui";const bw=ctx.measureText(label).width+18;const lx=Math.max(bw/2+5,Math.min(W-bw/2-5,px));
      ctx.strokeStyle="rgba(190,232,227,.65)";ctx.beginPath();ctx.moveTo(lx,ly+8);ctx.lineTo(px,py-10);ctx.stroke();
      ctx.fillStyle=id===conditional?"#ffdfa2":id===focus?"#b6f1da":"#dde8ec";ctx.beginPath();ctx.roundRect(lx-bw/2,ly-11,bw,23,4);ctx.fill();ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#153e45";ctx.fillText(label,lx,ly+1);ctx.textAlign="left";
    });
    paintSignals(seaTime);
    if(!animation && !document.hidden && (!reducedMotion?.matches || sailing))animation=requestAnimationFrame(animate);
  }
  document.addEventListener("visibilitychange",redraw);
  reducedMotion?.addEventListener?.("change",redraw);
  function redraw(){if(!queued){queued=true;requestAnimationFrame(draw)}}
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  function zoomBy(delta){zoom=clamp(zoom+delta,.76,1.45);redraw()}
  let pointer=null;
  canvas.addEventListener("pointerdown",e=>{pointer={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)});
  canvas.addEventListener("pointermove",e=>{if(!pointer||pointer.id!==e.pointerId)return;yaw+=(e.clientX-pointer.x)*.008;pitch=clamp(pitch+(e.clientY-pointer.y)*.004,.31,1.05);pointer.x=e.clientX;pointer.y=e.clientY;redraw()});
  canvas.addEventListener("lostpointercapture",()=>pointer=null);
  canvas.addEventListener("keydown",e=>{if(!["ArrowLeft","ArrowRight","+","=","-"].includes(e.key))return;e.preventDefault();e.stopPropagation();if(e.key.startsWith("Arrow"))yaw+=e.key==="ArrowLeft"?-.12:.12;else zoomBy(e.key==="-"?-.1:.1);redraw()});
  document.querySelector("#zoomin").onclick=()=>zoomBy(.12);
  document.querySelector("#zoomout").onclick=()=>zoomBy(-.12);
  document.querySelector("#camera").onclick=()=>{yaw=-.13;pitch=.77;zoom=1;redraw()};
  updateSailButton();
  new ResizeObserver(redraw).observe(canvas);
  window.CargoScene={resetSailing(){elapsed=0;sailing=false;updateSailButton();redraw()},focus(id,forecastId=null){if(focus!==id){elapsed=0;sailing=false;}focus=id;conditional=id?null:forecastId;updateSailButton();redraw()}};
})();
