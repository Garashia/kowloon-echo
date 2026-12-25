// GPU-free view. The same world coordinates are projected with a Three.js
// perspective camera. The courier frames and panorama come from the WebGL scene.
function createLiteView(canvas){
  const ctx=canvas.getContext('2d',{alpha:false}),cam=new THREE.PerspectiveCamera(48,1,.1,130);
  const {cos,sin,PI,abs,min,max,atan2}=Math,V=new THREE.Vector3(),vp=new THREE.Matrix4();
  const bg=new Image(),sheet=new Image();
  bg.src='assets/city-pano.webp';sheet.src='assets/runner-sheet.webp';
  const loaded=Promise.all([bg.decode(),sheet.decode()]);
  const PI2=PI*2,wrap=a=>atan2(sin(a),cos(a)),glows={};
  let w,h,level,time=0,angle=0,rad=18,lean=0,speed=0,arcs=[],burst=[];
  const pieces=[],reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
  function resize(){
    w=innerWidth;h=innerHeight;
    const d=min(1.65,devicePixelRatio,Math.sqrt(1700000/(w*h)));
    canvas.width=Math.round(d*w);canvas.height=Math.round(d*h);ctx.setTransform(d,0,0,d,0,0);
    cam.aspect=w/h;cam.fov=w<h?54:50;cam.updateProjectionMatrix();
    vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  }
  function point(x,y,z){
    const e=vp.elements,q=e[3]*x+e[7]*y+e[11]*z+e[15];
    V.set(x,y,z).applyMatrix4(vp);
    return [(V.x+1)*w/2,(1-V.y)*h/2,cam.projectionMatrix.elements[5]*h/(2*q)];
  }
  function project(x,y,z){
    const q=V.set(x,y,z).applyMatrix4(vp);
    return {x:(q.x+1)*w/2,y:(1-q.y)*h/2,
      visible:abs(q.z)<=1&&abs(q.x)<=1&&abs(q.y)<=1};
  }
  function poly(col,pts){
    ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);
    for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);
    ctx.closePath();ctx.fill();
  }
  function line(col,width,pts){
    ctx.lineWidth=max(.45,width);ctx.strokeStyle=col;ctx.beginPath();ctx.moveTo(...pts[0].slice(0,2));
    for(let j=1;j<pts.length;j++)ctx.lineTo(pts[j][0],pts[j][1]);
    ctx.stroke();
  }
  function ellipse(col,x,y,rx,ry,outline=0){
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,PI2);
    if(outline){ctx.strokeStyle=col;ctx.lineWidth=outline;ctx.stroke()}
    else{ctx.fillStyle=col;ctx.fill()}
  }
  function glow(col,x,y,r,k=1){
    if(!glows[col]){
      const c=glows[col]=document.createElement('canvas');c.width=c.height=96;
      const g=c.getContext('2d'),a=g.createRadialGradient(48,48,0,48,48,48);
      a.addColorStop(0,col+'d5');a.addColorStop(.4,col+'54');a.addColorStop(1,col+'00');
      g.fillStyle=a;g.fillRect(0,0,96,96);
    }
    ctx.drawImage(glows[col],x-r,y-r*k,r*2,r*k*2);
  }
  function init(s){
    level=s;time=0;angle=0;lean=0;speed=0;rad=18;arcs=[];burst=[];pieces.length=0;resize();
    const part=(a,r,u,l,horizontal,bridge=false,cap=false)=>{
      const sa=sin(a),ca=cos(a);
      const at=(m,n,y=0)=>{
        let x=horizontal?m:u+n,z=horizontal?r+n:r+m;
        return [sa*z+ca*x,y,ca*z-sa*x];
      };
      const half=bridge?.91:1.115,aa=u,bb=u+l;
      const w0=horizontal?aa:-l/2,w1=horizontal?bb:l/2;
      const tri=(v0,v1,y=0)=>[at(w0,v0,y),at(w1,v0,y),at(w1,v1,y),at(w0,v1,y)];
      const q=tri(-half,half),face=[];
      for(let j=0;j<4;j++){
        const p=q[j],b=q[(j+1)%4];
        face.push([p,b,[b[0],-.49,b[2]],[p[0],-.49,p[2]]]);
      }
      const panels=[];
      for(let j=0;j<4;j++){
        const x0=w0+j*l/4,x1=x0+l/4;
        panels.push([at(x0,-half),at(x1,-half),at(x1,half),at(x0,half)]);
      }
      pieces.push({q,face,panels,mid:at((w0+w1)/2,0),bridge,cap});
    };
    for(const n of level.nodes){
      const a=n.a,r=n.r;
      if(n.exits.right!=null){
        const len=2*r*sin(Relay.theta/2);
        part(a+Relay.theta/2,r*cos(Relay.theta/2),-len/2-.14,len+.28,true);
      }
      if(n.exits.up!=null)part(a,r-2,0,2.3,false,true);
      if(n.exits.left==null)part(a,r,-1.01,1.13,true,false,true);
      if(n.exits.right==null)part(a,r,-.12,1.13,true,false,true);
    }
    draw(0);
  }
  function track(piece){
    const {q,face,panels,bridge,cap}=piece;
    const pts=q.map(v=>point(...v)),scale=pts[0][2];
    if(pts.every(p=>p[0]<-4)||pts.every(p=>p[0]>w+4)||pts.every(p=>p[1]>h+8))return;
    const mid=point(...piece.mid);
    for(let j=0;j<4;j++){
      const side=face[j].map(v=>point(...v));poly(j%2?'#0a1b29':'#112532',side);
      line('#386174',scale*.037,[side[2],side[3]]);
    }
    poly('#1a2b38',pts);
    for(let j=0;j<4;j++){
      const p=panels[j].map(v=>point(...v));
      const mix=(x,y)=>[(1-y)*(p[0][0]*(1-x)+p[1][0]*x)+y*(p[3][0]*(1-x)+p[2][0]*x),
                         (1-y)*(p[0][1]*(1-x)+p[1][1]*x)+y*(p[3][1]*(1-x)+p[2][1]*x)];
      poly(j%2?'#263a47':'#2d404d',[mix(.018,.06),mix(.98,.06),mix(.98,.94),mix(.018,.94)]);
      line('#486371',.012*scale,[mix(.06,.13),mix(.06,.87)]);
      if(scale>h*.05)for(const y of [.13,.87]){
        line('#122638',scale*.065,[mix(.15,y),mix(.85,y)]);
        line('#4d6670',scale*.014,[mix(.15,y+.04),mix(.85,y+.04)]);
      }
    }
    for(const [i,j] of [[0,1],[2,3]]){
      const edge=[pts[i],pts[j]];
      line(bridge?'#20716e':'#144e59',scale*.124,edge);
      line(bridge?'#8afff9':'#3dd3d0',scale*.047,edge);
    }
    if(cap){
      ctx.strokeStyle='#ff8f31';ctx.lineWidth=scale*.08;
      const a=pts[0],b=pts[1],c=pts[2],d=pts[3];
      for(let i=0;i<7;i++){
        const u=i/7;
        line('#eb7e34',scale*.091,[[a[0]+u*(d[0]-a[0]),a[1]+u*(d[1]-a[1])],[b[0]+(u+.12)*(c[0]-b[0]),b[1]+(u+.12)*(c[1]-b[1])]]);
      }
    }
    if(bridge){
      const a=pts[0],b=pts[1],d=pts[3];
      const coord=(x,y)=>[mid[0]+(b[0]-a[0])*y+(d[0]-a[0])*x,mid[1]+(b[1]-a[1])*y+(d[1]-a[1])*x];
      for(const k of [-1,1])line('#b9fffc',scale*.085,[coord(-.23,.07*k),coord(0,.23*k),coord(.23,.07*k)]);
    }
  }
  function effect(type,d){
    if(type==='bank')arcs.push({trail:d.trail,p:{x:level.p.x,z:level.p.z},age:0});
    if(!['bank','pickup','kill','cut','hit'].includes(type))return;
    const a=type==='pickup'?d.node:type==='kill'?d:level.p;
    for(let j=0;j<(type==='pickup'?6:25);j++){
      const t=Math.random()*PI2;
      burst.push({x:a.x,y:.7,z:a.z,c:type==='pickup'||type==='bank'?'#b8ffff':'#ff5b39',vx:cos(t)*3,vz:sin(t)*3,vy:Math.random()*5,age:0});
    }
  }
  function thread(a,p,c,width){
    if(!a.length)return;
    const pts=a.map(id=>level.nodes[id]).concat(p).map(n=>point(n.x,.14,n.z));
    ctx.lineJoin='round';line(c+'77',width*2,pts);line(c,width,pts);line('#ffffff',width*.26,pts);
  }
  function actor(o){
    const a=o.entity,[x,y,r]=o.pos;
    if(x< -2*r||x>w+r*2||y>h+3*r)return;
    const s=level;
    if(o.kind===0){
      const col=a.gold?'#ffbd27':'#18efec',cy=y-r*(.55+.08*sin(3*time+a.id)),z=r*(a.gold?.33:.194);
      glow(col,x,y,z*3.6,.37);glow(col,x,cy,z*3.6);
      if(a.gold)ellipse('#ffe267',x,cy,z*1.6,z*1.6,1.5);
      poly(a.gold?'#fff383':'#b2ffff',[[x,cy-z*1.5],[x+z,cy],[x,cy+z*1.5],[x-z,cy]]);
      poly(a.gold?'#ffac2b':'#51ebe3',[[x,cy-z*1.5],[x+z,cy],[x,cy+z*1.5]]);
    }else if(o.kind===1){
      const [cx,cy,size]=point(a.x,1.04+.105*sin(time*3.7+a.index),a.z);
      const tint=a.marked?'#ffb32d':'#ff233e';
      glow(tint,cx,cy,size*1.61);glow(tint,x,y,r*1.25,.4);
      ellipse(tint,cx,cy,.88*size,.88*size,max(1.45,size*.083));
      ctx.save();ctx.translate(cx,cy);ctx.scale(size,size);
      for(const d of [1,-1]){
        ctx.scale(d,1);
        poly(tint,[[0,0],[.9,-.89],[.68,.07],[1,.73],[.38,.34],[0,.65]]);
        poly('#190e2c',[[0,-.72],[.7,-.09],[.18,.58],[0,.65]]);
        poly('#59203c',[[0,-.72],[.7,-.09],[0,-.32]]);
        poly(tint,[[.04,.04],[.59,-.18],[.34,.12],[.09,.16]]);
      }
      poly('#fff8c2',[[0,-.12],[.08,.13],[0,.34],[-.08,.14]]);ctx.restore();
    }else{
      const p=s.p,col=s.power?'#ffdd67':'#6dfffa';
      ellipse('#071621ab',x,y,.62*r,.26*r);ellipse(col,x,y,.69*r,.39*r,1.6);
      if(s.power||s.shield)glow(col,x,y,r*1.65,.5);
      const row=p.dir?{right:0,left:1,up:2,down:3}[p.dir]:4;
      const i=Math.floor(time*(p.dir?25:6))%12,sz=r*3.45;
      ctx.drawImage(sheet,i*200,row*200,200,200,x-sz*.5,y-sz*.76955,sz,sz);
    }
  }
  function draw(dt){
    if(!level||!bg.naturalWidth||!sheet.naturalWidth)return;
    const s=level,p=s.p,port=w<h,side=p.dir==='right'?1:p.dir==='left'?-1:0;
    const damp=n=>1-Math.exp(-n*dt);
    time+=dt;angle+=wrap(p.a-angle)*damp(10);rad+=(p.r-rad)*damp(11);
    lean+=(side-lean)*damp(6);
    speed+=((s.started?1:0)-speed)*damp(9);
    const ca=cos(angle),sa=sin(angle),dist=rad+9+(port?1.55:.78)*speed,focus=rad-(port?1.35:3.1);
    const offset=port?1.9+.44*speed:2.7;
    cam.position.set(sa*dist,port?9.8+1.85*speed:8.6+.84*speed,ca*dist);
    cam.lookAt(sa*focus+ca*lean*offset,port?.56:0,ca*focus-sa*lean*offset);
    cam.updateMatrixWorld();vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    const sh=max(h,w*9/16)*1.06,sw=sh*bg.naturalWidth/bg.naturalHeight;
    const off=(sw-w)*.5+(reduced?0:(sin(angle*3)*.13-lean*.12)*h);
    ctx.drawImage(bg,off*bg.naturalWidth/sw,0,w*bg.naturalWidth/sw,bg.naturalHeight,0,(h-sh)/2,w,sh);
    if(s.stage){ctx.fillStyle=s.stage===1?'#30188930':'#ac0c0f33';ctx.fillRect(0,0,w,h)}
    for(const k of pieces)k.depth=k.mid[0]*sa+k.mid[2]*ca;
    pieces.sort((a,b)=>a.depth-b.depth);
    for(const k of pieces)if(!k.bridge)track(k);
    for(const k of pieces)if(k.bridge)track(k);
    thread(s.trail,p,s.fuse?'#ff3431':'#30f7ef',h*.007);
    for(const a of arcs){a.age+=dt;thread(a.trail,a.p,'#6bffff',h*.02*max(.01,1-a.age/.39))}
    arcs=arcs.filter(a=>a.age<.39);
    const group=[],add=(a,kind)=>group.push({entity:a,kind,pos:point(a.x,0,a.z)});
    for(const n of s.nodes)if(n.has)add(n,0);
    for(const m of s.foes)if(!m.wait)add(m,1);
    add(p,2);group.sort((a,b)=>a.pos[2]-b.pos[2]);group.forEach(actor);
    for(const b of burst){
      b.age+=dt;b.x+=b.vx*dt;b.z+=b.vz*dt;b.y+=b.vy*dt;b.vy-=8*dt;
      const [x,y,z]=point(b.x,b.y,b.z);
      ctx.fillStyle=b.c;ctx.fillRect(x,y,.05*z,.07*z);
    }
    burst=burst.filter(b=>b.age<.38);
  }
  return {loaded,resize,draw,init,effect,project,measure(){}};
}
