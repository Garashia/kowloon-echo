// A hollow cylindrical stage. Curved gallery panels and neon rails are batched by material.
function createView(canvas) {
  const T=THREE, {sin,cos,PI,random,max,min}=Math, tau=2*PI;
  const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'high-performance'});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(57,1,.08,115);
  scene.background=new T.Color(0x103547);scene.fog=new T.FogExp2(0x124152,.024);
  const sun=new T.DirectionalLight(0xe7f8ff,1.9);sun.position.set(3,8,6);
  scene.add(sun,new T.HemisphereLight(0xc7efff,0xff9d9d,1.5));
  const city=createCity(scene), runner=createRunner();
  scene.add(runner.root);runner.root.scale.setScalar(1.17);
  let stage,level,angle=0,heading=0,rad=18,t=0,speed=0,lean=0,shock=0,trailFX=[],pixelLimit=1.8,frames=0,evalTime=0;
  const tmp=new T.Object3D(),color=new T.Color(),v=new T.Vector3(),pale=0x5bffed,red=0xff3628,amber=0xffbc37;
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const wrap=a=>Math.atan2(sin(a),cos(a));
  function texture(w,h,paint){
    const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);
    const map=new T.CanvasTexture(c);map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());map.colorSpace=T.SRGBColorSpace;return map;
  }
  function grad(c,x,y,size,clr){
    const a=c.createRadialGradient(x,y,0,x,y,size);a.addColorStop(0,clr);a.addColorStop(1,'transparent');return a;
  }
  const soft=texture(96,96,c=>{const a=c.createRadialGradient(48,48,0,48,48,48);
    for(const [f,n] of [[0,1],[.15,.83],[.34,.44],[.6,.17],[1,0]])a.addColorStop(f,'rgba(255,255,255,'+n+')');
    c.fillStyle=a;c.fillRect(0,0,96,96)});
  const metal=texture(512,256,(c,w,h)=>{
    const fill=(x,y,s,l,col)=>{c.fillStyle=col;c.fillRect(x,y,s,l)};
    fill(0,0,w,h,'#101a25');
    for(let j=0;j<4;j++){
      const x=j*128;
      fill(x+2,1,125,254,['#2c3c49','#324653','#243544','#283944'][j]);
      fill(x+3,3,2,250,'#5f7480');
      for(let y of [24,205]){
        fill(x+11,y,106,29,'#172632');fill(x+12,y+1,104,1,'#718d9a');
        for(let k=0;k<12;k++)fill(x+14+8.5*k,y+4,3,20,'#0b151d');
      }
      for(let y of [62,190])for(let u of [14,113]){fill(x+u-3,y-3,6,6,'#0c1820');fill(x+u-2,y-2,4,3,'#748b93')}
      fill(x+20,79,90,96,'#162834');fill(x+22,81,87,92,'#334854');
      fill(x+23,81,84,1,'#627982');
      for(let i=0;i<5;i++)fill(x+29+12*i,90,8,3,'#ffffff30');
    }
    for(let i=0;i<16000;i++)fill(random()*w,random()*h,1+random()*6,1,random()<.48?'#aed9f514':'#0c1c2730');
    for(let y of [0,256]){
      fill(0,y-16,w,32,'#0d333f');fill(0,y?237:17,w,3,'#5b8c96');
      for(let i=0;i<w;i+=32)fill(i,y-11,20,22,'#37636d');
      fill(0,0,w,h,grad(c,170,y,150,'#1fbac650'));
    }
    fill(0,0,w,h,grad(c,450,230,174,'#f26b423a'));
  });
  const bridgeTex=texture(256,256,(c,w,h)=>{
    c.fillStyle='#2d3f47';c.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=17){
      c.fillStyle='#112330';c.fillRect(0,y,w,6);
      c.fillStyle='#54727b';c.fillRect(0,y+6,w,2);
    }
    c.fillStyle='#142d38';for(const x of [12,35,207,232])c.fillRect(x,0,11,h);
    for(let y of [76,180]){
      c.lineJoin='miter';c.lineWidth=12;c.strokeStyle='#b9fff3';
      const d=y===76?1:-1;
      c.beginPath();c.moveTo(75,y+26*d);c.lineTo(128,y-12*d);c.lineTo(181,y+26*d);c.stroke();
    }
  });
  const deckMat=new T.MeshBasicMaterial({map:metal,side:T.DoubleSide});
  const bridgeMat=new T.MeshBasicMaterial({map:bridgeTex,side:T.DoubleSide});
  const structure=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  function batch(){
    const vert=[],cols=[],uv=[],index=[];
    return {
      quad(a,b,c,d,tint=0xffffff,l=0,r=1){
        const i=vert.length/3;vert.push(...a,...b,...c,...d);color.set(tint);
        for(let j=0;j<4;j++)cols.push(color.r,color.g,color.b);
        uv.push(l,0,r,0,r,1,l,1);index.push(i,i+1,i+2,i,i+2,i+3);
      },
      mesh(mat){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(vert,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
        g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.setIndex(index);
        const mesh=new T.Mesh(g,mat);level.add(mesh);return mesh;
      }
    };
  }
  function tracks(){
    const panels=batch(),bar=batch(),bridges=batch(), polar=(a,r,y,x=0)=>[r*sin(a)+x*cos(a),y,r*cos(a)-x*sin(a)];
    const h=1.11;
    for(const n of stage.nodes){
      const {a,r,exits}=n,next=stage.nodes[exits.right],p=(u,w,y)=>polar(a,r+w,y,u);
      // Cap a broken span just beyond the centre of the junction.
      for(const d of [-1,1])if(exits[d===1?'right':'left']==null){
        const f=(u,w,y)=>p(u*d,w,y);
        panels.quad(f(0,-h,0),f(.98,-h,0),f(.98,h,0),f(0,h,0),0xffffff,0,.25);
        bar.quad(f(.98,-h,0),f(.98,h,0),f(.98,h,-.55),f(.98,-h,-.55),0x511c21);
        bar.quad(f(.91,-h,.02),f(1,-h,.02),f(1,h,.02),f(.91,h,.02),0xff4830);
        for(let i=0;i<8;i++){
          let z=-1.07+i*.26;
          bar.quad(f(.48,z,.013),f(.85,z+.14,.013),f(.85,z+.27,.013),f(.48,z+.13,.013),0xff9335);
        }
      }
      if(next){
        for(let j=0;j<5;j++){
          const b=a+j/5*Relay.theta,k=b+Relay.theta/5;
          const f=(t,z,y)=>polar(t,r+z,y);
          panels.quad(f(b,-h,0),f(k,-h,0),f(k,h,0),f(b,h,0),0xffffff,j/5,(j+1)/5);
          for(const d of [-1,1]){
            const z=h*d,hot=n.row===2?0x58e5fb:0x38d7ce;
            const face=(h0,h1,c)=>bar.quad(f(b,z,h0),f(k,z,h0),f(k,z,h1),f(b,z,h1),c);
            face(0,-.17,0x396170);face(-.17,-.5,0x101924);face(-.5,-.55,0x304757);
            face(-.075,-.125,0x1b9b9b);
            const side=d===1?'down':'up';
            if((exits[side]==null||j>0)&&(next.exits[side]==null||j<4))
              bar.quad(f(b,z,.017),f(k,z,.017),f(k,z-d*.061,.017),f(b,z-d*.061,.017),hot);
            if(j===2)bar.quad(f(b,z,-.21),f(k,z,-.21),f(k,z,-.27),f(b,z,-.27),0xa7edfa);
          }
        }
      }
      if(exits.up!=null){
        const w=.89;
        bridges.quad(p(-w,-3.03,.024),p(w,-3.03,.024),p(w,-1,.024),p(-w,-1,.024));
        for(const d of [-1,1]){
          const u=d*w;
          bar.quad(p(u,-3,.02),p(u,-1,.02),p(u,-1,-.3),p(u,-3,-.3),0x172c36);
          bar.quad(p(u,-3,.04),p(u,-1,.04),p(u-d*.075,-1,.04),p(u-d*.075,-3,.04),0x6fffe4);
        }
      }
      for(const d of [-1,1]){
        if(exits[d===1?'down':'up']==null)continue;
        for(const b of [-1,1]){
          const z=.91*d;
          bar.quad(p(0,z,.04),p(.36*b,z-.23*d,.04),p(.36*b,z-.13*d,.04),p(0,z+.1*d,.04),0x92fff5);
        }
      }
      if(n.i%3===0){
        for(const d of [-1,1])bar.quad(p(.09,d*.86,-.4),p(-.09,d*.86,-.4),p(-.09,-.5,-6),p(.09,-.5,-6),0x1a3440);
        bar.quad(p(-.1,-.5,-.5),p(-.1,-.5,-8),p(.1,-.5,-8),p(.1,-.5,-.5),0x0c1c2b);
      }
    }
    panels.mesh(deckMat);bridges.mesh(bridgeMat);bar.mesh(structure);
  }
  function inst(g,mat,k){
    const o=new T.InstancedMesh(g,mat,k);o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(o);return o;
  }
  const crystal=inst(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),72);
  const framesGold=inst(new T.TorusGeometry(.5,.025,5,20),new T.MeshBasicMaterial({color:0xffc54f}),6);
  const lightMaterial=new T.MeshBasicMaterial({map:soft,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.79,side:T.DoubleSide,forceSinglePass:true});
  const glow=inst(new T.PlaneGeometry(),lightMaterial,240),glint=inst(new T.PlaneGeometry(),lightMaterial,240);
  const ring=inst(new T.RingGeometry(.47,.5,32),new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,opacity:.85,depthWrite:false}),100);
  const shadow=new T.Mesh(new T.PlaneGeometry(2.3,1.6),new T.MeshBasicMaterial({map:soft,color:0x01010a,depthWrite:false,transparent:true,opacity:.96}));
  shadow.rotation.x=-PI/2;scene.add(shadow);
  function append(o,c){
    const i=o.count++;tmp.updateMatrix();o.setMatrixAt(i,tmp.matrix);if(c!=null)o.setColorAt(i,color.set(c));
  }
  function light(x,y,z,size,c,floor=false){
    tmp.position.set(x,y,z);tmp.scale.set(size,size,1);
    if(floor)tmp.rotation.set(-PI/2,0,0);else tmp.quaternion.copy(camera.quaternion);
    append(floor?glint:glow,c);
  }
  // Floating sentinels, dark ceramic armour with a split vermilion visor.
  function sentinel(){
    const g=new T.Group(),geo=new T.OctahedronGeometry(1),mat=new T.MeshToonMaterial({color:0x21102b,emissive:0x160921,fog:false}),
      shine=new T.MeshBasicMaterial({color:0xff1c23,fog:false}),ivory=new T.MeshBasicMaterial({color:0xfff5dc,fog:false});
    g.userData.visor=shine;
    for(const d of [-1,1]){
      function part(x,y,z,w,h,l,tilt,m){
        const o=new T.Mesh(geo,m);o.position.set(d*x,y,z);o.scale.set(w,h,l);o.rotation.z=d*tilt;g.add(o);
      }
      part(.19,0,0,.48,.69,.5,-.26,mat);part(.245,.04,.38,.34,.157,.16,.33,shine);
      part(.57,.29,.04,.198,.62,.31,-.56,shine);
      part(.54,.28,.15,.107,.44,.21,-.56,mat);
      part(.63,-.31,-.09,.135,.53,.21,.72,shine);
    }
    const eye=new T.Mesh(geo,ivory);eye.scale.set(.1,.22,.14);eye.position.z=.44;g.add(eye);
    const hoop=new T.Mesh(new T.TorusGeometry(.87,.044,5,32),shine);hoop.position.z=-.15;g.add(hoop);
    scene.add(g);return g;
  }
  const guards=Array.from({length:5},sentinel);
  const debris=inst(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),280);
  const sparks=[];
  function spray(x,y,z,c,num){
    for(let i=0;i<num;i++){
      const a=random()*tau,f=1+random()*3;
      sparks.push({x,y,z,c,vx:sin(a)*f,vy:1+random()*4,vz:cos(a)*f,age:0,life:.21+random()*.43});
    }
    if(sparks.length>260)sparks.splice(0,sparks.length-260);
  }
  const cords=inst(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial(),750);
  function cable(path,tip,c,w){
    for(let j=0;j<path.length;j++){
      const a=stage.nodes[path[j]],b=j===path.length-1?tip:stage.nodes[path[j+1]];
      const dx=b.x-a.x,dz=b.z-a.z;
      tmp.position.set((a.x+b.x)*.5,.19,(a.z+b.z)*.5);
      tmp.scale.set(w,w,Math.hypot(dx,dz)+.05);tmp.rotation.set(0,Math.atan2(dx,dz),0);
      append(cords,c);
      if(j%2===0)light(a.x,.2,a.z,w*13,c);
    }
  }
  let w,h;
  function resize(){
    w=innerWidth;h=innerHeight;
    renderer.setPixelRatio(min(pixelLimit,devicePixelRatio,Math.sqrt(2050000/(w*h))));
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?68:57;camera.updateProjectionMatrix();
  }
  // The overlay uses CSS screen pixels, independently of dynamic render resolution.
  function project(x,y,z){
    const q=v.set(x,y,z).project(camera);
    return {x:(q.x+1)*w/2,y:(1-q.y)*h/2,
      visible:Math.abs(q.z)<=1&&Math.abs(q.x)<=1&&Math.abs(q.y)<=1};
  }
  resize();
  function init(s){
    stage=s;
    if(level){scene.remove(level);for(const m of level.children)m.geometry.dispose()}
    level=new T.Group();scene.add(level);tracks();
    angle=0;heading=PI+.45;rad=18;speed=0;lean=0;shock=0;sparks.length=0;trailFX=[];
    resize();draw(0);
  }
  function effect(type,d){
    const p=stage.p;
    if(type==='pickup')spray(d.node.x,.39,d.node.z,d.node.gold?amber:pale,9);
    if(type==='bank'){
      trailFX.push({path:d.trail,tip:{x:p.x,z:p.z},age:0,loop:d.loop});
      spray(p.x,.8,p.z,pale,42);shock=d.loop?.15:.045;
    }
    if(type==='kill'){spray(d.x,1,d.z,red,36);shock=.14}
    if(type==='hit'||type==='cut'){spray(p.x,.92,p.z,red,32);shock=.21}
  }
  function draw(dt){
    t+=dt;
    const s=stage,p=s.p,portrait=camera.aspect<1;
    const damp=n=>1-Math.exp(-n*dt);
    angle+=wrap(p.a-angle)*damp(10);rad+=(p.r-rad)*damp(11);
    const dir=p.dir,side=dir==='right'?1:dir==='left'?-1:0;
    lean+=(side-lean)*damp(6);
    // Pull upward over the outer lane; the first row of balconies starts at r=25.
    const offset=portrait?1.45+.46*speed:2.25;
    const dist=min(24.48,rad+(portrait?6.15+1.35*speed:5.7+.66*speed));
    const focus=rad-(portrait?1.55:2.95);
    const ca=cos(angle),sa=sin(angle);
    shock*=Math.exp(-7*dt);
    camera.position.set(sa*dist,portrait?6.65+1.6*speed:5.8+.66*speed,ca*dist);
    if(shock>.001&&!reduced)camera.position.add(v.set(random()-.5,random()-.5,random()-.5).multiplyScalar(shock));
    camera.lookAt(sa*focus+ca*lean*offset,portrait?.6:.19,ca*focus-sa*lean*offset);
    if(!reduced)camera.rotateZ(-lean*.026);
    heading+=wrap(p.a+(side?-side*PI/2:dir==='up'?0:PI+.45*(dir?0:1))-heading)*damp(17);
    speed+=((s.started?1:0)-speed)*damp(12);
    runner.root.position.set(p.x,.035,p.z);runner.root.rotation.y=heading;
    runner.update(t*1.32,speed,s.power>0?1:s.shield>0?.5+.4*sin(21*t):0);
    shadow.position.set(p.x,.051,p.z);city.update(t,s.stage);
    const batches=[glow,glint,crystal,framesGold,ring,debris,cords];
    for(const m of batches)m.count=0;
    for(const n of s.nodes)if(n.has){
      const y=.6+.073*cos(t*3+n.id),sz=n.gold?.32:.189,clr=n.gold?0xffcf49:0x9bfffe;
      tmp.position.set(n.x,y,n.z);tmp.rotation.set(0,n.i+t*2,0);tmp.scale.set(sz,sz*1.43,sz);append(crystal,clr);
      light(n.x,y,n.z,sz*7,n.gold?0xff8d0b:0x0edfcc);
      light(n.x,.074,n.z,sz*7,n.gold?0xd85500:0x13b5c7,true);
      if(n.gold){
        tmp.position.set(n.x,y,n.z);tmp.quaternion.copy(camera.quaternion);tmp.scale.setScalar(1+.05*sin(5*t));append(framesGold);
        tmp.position.y=.085;tmp.rotation.set(-PI/2,0,0);tmp.scale.setScalar(1.24);append(ring,amber);
      }
    }
    for(let i=0;i<guards.length;i++){
      const o=guards[i],m=s.foes[i];o.visible=!!m&&m.wait<=0;if(!o.visible)continue;
      const y=1.04+.105*sin(t*3.7+i),glare=m.marked?0xff9b16:0xff0a28;
      o.userData.visor.color.set(m.marked?0xffbc38:0xff243e);
      o.position.set(m.x,y,m.z);o.quaternion.copy(camera.quaternion);o.rotateZ(sin(t*2+i)*.1);
      light(m.x,y,m.z,3.35,glare);light(m.x,.06,m.z,2.75,glare,true);
      tmp.position.set(m.x,.071,m.z);tmp.rotation.set(-PI/2,0,0);tmp.scale.setScalar(1.69+.12*sin(5*t));append(ring,m.marked?0xffd48b:red);
    }
    const arc=s.power>0?0xffed67:s.shield>0?0xe2faff:0x65fff1;
    tmp.position.set(p.x,.064,p.z);tmp.rotation.set(-PI/2,0,0);tmp.scale.setScalar(s.power||s.shield?1.79:1.24);append(ring,arc);
    if(s.power||s.shield){
      light(p.x,.12,p.z,2.8,arc,true);
      for(let i=0;i<4;i++){
        const a=t*5+i*PI/2;
        light(p.x+sin(a)*.82,1+sin(a*2)*.39,p.z+cos(a)*.82,.46,arc);
      }
    }
    cable(s.trail,p,s.fuse>0?red:0x4cfff7,.094);
    for(let i=trailFX.length-1;i>=0;i--){
      const a=trailFX[i];a.age+=dt;
      if(a.age>.42){trailFX.splice(i,1);continue}
      cable(a.path,a.tip,a.loop?0xffee51:0xedffff,.32*(1-a.age/.43));
    }
    for(let i=sparks.length-1;i>=0;i--){
      const b=sparks[i];b.age+=dt;
      if(b.age>b.life){sparks.splice(i,1);continue}
      b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.vy-=8*dt;
      tmp.position.set(b.x,b.y,b.z);tmp.rotation.set(t+i,i,i);const r=.06*(1-b.age/b.life);tmp.scale.set(r,r*3,r);
      append(debris,b.c);
    }
    for(const m of batches){
      m.instanceMatrix.needsUpdate=true;
      if(m.instanceColor)m.instanceColor.needsUpdate=true;
    }
    renderer.render(scene,camera);
  }
  function measure(dt){
    if(dt<=0||dt>.25)return;
    evalTime+=dt;frames++;
    if(evalTime>2.4){
      const fps=frames/evalTime;
      if(fps<38&&renderer.getPixelRatio()>.84){pixelLimit=max(.81,renderer.getPixelRatio()*.82);resize()}
      evalTime=0;frames=0;
    }
  }
  return {init,draw,effect,resize,measure,project};
}
