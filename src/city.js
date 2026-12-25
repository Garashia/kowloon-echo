// The residential wall, service galleries and main void share one generated texture.
function createCity(scene) {
  let seed = 2445;
  function rnd() { seed = (Math.imul(1664525,seed) + 1013904223) >>> 0; return seed / 4294967296; }
  const choose = a => a[Math.floor(rnd()*a.length)], tau = Math.PI*2;
  const canvas = document.createElement('canvas');
  const S = canvas.width = canvas.height = 2048, ctx = canvas.getContext('2d');
  function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  function grad(x,y,w,h,colors,across=false){
    const g=ctx.createLinearGradient(x,y,x+(across?w:0),y+(across?0:h));
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));rect(x,y,w,h,g);
  }
  function disc(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill()}
  function ac(x,y,scale) {
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    rect(-5,6,118,82,'#030e19cc');rect(0,0,110,74,'#14282d');
    grad(1,1,108,65,['#8aa5a0','#385458','#233b47']);
    disc(36,34,32,'#13232c');disc(36,34,26,'#071622');
    for(let j=-25;j<30;j+=5) {
      const w=Math.sqrt(820-j*j);rect(36-w,34+j,w*2,2,'#516061');
    }
    disc(36,34,10,'#274250');
    for(let j=78;j<103;j+=5) rect(j,16,3,29,'#081728');
    rect(78,49,9,4,'#ff6243');rect(90,49,12,4,'#081e2c');
    ctx.restore();
  }
  function apartment(i) {
    ctx.save();ctx.translate((i%4)*512,(i>>2)*352);
    ctx.beginPath();ctx.rect(0,0,512,352);ctx.clip();
    const day=i%4===1, tile=choose(['#36565a','#375562','#58453f','#405b5a','#50706a','#554551']);
    grad(0,0,512,352,['#0a1621',tile,'#1a3139','#061624']);
    if (i%2) {
      for(let y=0;y<352;y+=21)rect(0,y,512,1,'#000a1d62');
      for(let x=0;x<512;x+=28)rect(x,0,1,352,'#000a1d59');
    }
    for(let j=0;j<170;j++) rect(rnd()*512,rnd()*352,1+rnd()*14,rnd()*130,choose(['#110d0b36','#436c7622','#05102138','#839aa214']));
    rect(0,4,512,8,'#729589');rect(0,11,512,7,'#15212b');
    rect(0,340,512,2,'#5a7071');
    const lights=['#ffc590','#ff8047','#ffe4be','#90fff3','#60bce7'];
    const cols=i%3===0?3:2, cwidth=423/cols;
    for(let n=0;n<cols;n++){
      const x=51+n*cwidth,w=cwidth-15,h=(i%5===0?188:143),y=58+rnd()*19;
      const lit=day||rnd()<.42, c=choose(lights);
      rect(x-5,y-7,w+10,h+19,'#051220');rect(x-4,y+h,w+8,5,'#486168');
      if(lit) {
        grad(x,y,w,h,[c,'#643734','#321b21']);
        for(let k=0;k<14;k++)rect(x+rnd()*(w-16),y+h,8+rnd()*22,-rnd()*67,'#101728aa');
        rect(x+8,y+4,w-16,6,'#fff4d8');
      } else grad(x,y,w,h,['#051420','#163744','#081720']);
      for(let k=0;k<3;k++)if(rnd()<.63)rect(x+k*w/3,y,w/3,h,choose(['#0a253653','#071a29d9','#00182599']));
      for(let k=0;k<4;k++){rect(x+k*w/3-3,y,6,h,'#0d2029');rect(x+k*w/3-3,y,1.5,h,'#416471')}
      rect(x,y+38,w,6,'#111f2c');rect(x,y+40,w,1,'#709094');
      if(i%3!==1)for(let k=1;k<6;k++)rect(x+k*w/6,y,2,h,'#091a27');
      if (lit) grad(x-6,y+h,w+12,80,[c+'62','#05152000']);
      if(i%2===0&&n===1)ac(x+w-101,y+h+11,.94);
      if(n===0&&i%3===2)ac(x-6,y+63,1.1);
    }
    for(let j=0;j<5;j++){
      const x=choose([13,27,482,496]),w=choose([4,9,12]);
      rect(x-6,0,w+5,352,'#0d1923');grad(x,0,w,352,['#253a40',choose(['#527982','#88513d','#557678']),'#101924'],true);
      rect(x-2,48,w+3,8,'#1a2126');rect(x-2,244,w+3,8,'#1a2126');
    }
    if(i%3===0){
      rect(3,236,506,12,'#08111e');rect(3,235,506,3,'#52838a');rect(0,301,512,5,'#061723');
      for(let x=0;x<512;x+=22)rect(x,245,4,83,'#091323');
      for(let j=0;j<5;j++){
        const x=34+rnd()*334;
        grad(x,236,34+rnd()*32,25+rnd()*55,[choose(['#94483b','#7e8080','#989579','#295166']),'#182733']);
      }
    }
    if(i%4===0){
      rect(13,24,323,23,'#241b21');grad(13,20,323,15,['#741b1b','#b8321c','#70201b']);
      for(let x=16;x<331;x+=30)rect(x,22,7,21,'#ffd49b77');
    }
    for(let k=0;k<4;k++){
      ctx.beginPath();ctx.moveTo(-3,15+k*4);ctx.quadraticCurveTo(158+k*57,27+k*k*8,520,15+k*3);
      ctx.strokeStyle='#060e1c';ctx.lineWidth=k===0?5:2;ctx.stroke();
    }
    grad(0,0,512,352,['#03101785','#03101700','#03101700','#0310176e'],true);
    ctx.restore();
  }
  for(let i=0;i<16;i++)apartment(i);
  const words=['九龍茶樓','萬福飯店','長樂冰室','電氣公司','無線電台','大華藥房','龍城酒家','霓虹旅社','永安戲院','香江麵家','翠玉商行','百樂遊戲'];
  const neons=['#ff3416','#ff6834','#23e9ec','#ff5235','#37c2f4','#ff3344','#ff5628','#23cab9','#ff3258','#ef5225','#1dcdaf','#f73727'];
  for(let i=0;i<12;i++){
    ctx.save();ctx.translate(i*128,1408);
    const c=neons[i],cool=c[1]!=='f'&&i!==9;
    rect(0,0,128,512,'#0b101a');
    rect(4,5,120,502,c);rect(7,8,114,496,'#080f1f');
    grad(11,11,106,490,cool?['#077b85','#052637','#077b85']:['#b72112','#52101a','#b72112'],true);
    ctx.shadowBlur=11;ctx.shadowColor=c;
    ctx.strokeStyle=c;ctx.lineWidth=5;ctx.strokeRect(14,16,100,480);
    ctx.strokeStyle='#ffecd5';ctx.lineWidth=1.3;ctx.strokeRect(14,16,100,480);
    for(let y of [40,472]){
      rect(30,y-1,68,2,c);disc(64,y,8,c);disc(64,y,4,'#fffacb');
    }
    ctx.font='bold 83px "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif';
    ctx.textAlign='center';ctx.textBaseline='middle';
    [...words[i]].forEach((s,j)=>{
      ctx.strokeStyle=c;ctx.lineWidth=6;ctx.strokeText(s,64,107+j*97);
      ctx.fillStyle=cool?'#cdffff':'#fff1c3';ctx.fillText(s,64,107+j*97);
    });
    ctx.restore();
  }
  grad(1536,1408,512,512,['#334b5e','#39585e','#142533']);
  for(let i=0;i<8;i++)for(let j=0;j<6;j++){
    const x=1536+i*64,y=1408+j*91;
    rect(x,y,64,2,'#111d28');rect(x,y,2,91,'#0d1827');
    if(i%3===2)for(let m=0;m<12;m++)rect(x+6,y+5+m*6,51,4,'#182935');
    else rect(x+4,y+9,53,62,choose(['#213546','#354453','#142b32']));
  }
  for(let i=0;i<240;i++)rect(1536+rnd()*512,1408+rnd()*512,rnd()*9,7+rnd()*57,'#16232f54');
  rect(0,1920,2048,128,'white');
  ac(1536,1926,1.47);
  const tex=new THREE.CanvasTexture(canvas);
  tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=2;
  const blank=[256,1980,4,4],roof=[1536,1408,512,512],fan=[1536,1926,160,111];
  const paint=new Map();
  function batch(){
    const pos=[],rgb=[],uv=[],idx=[];
    function quad(a,b,c,d,tint,texel=blank){
      const base=pos.length/3;
      const [x,y,w,h]=texel, u=(x+1.5)/S,v=1-(y+h-1.5)/S,U=(x+w-1.5)/S,V=1-(y+1.5)/S;
      uv.push(u,v,U,v,U,V,u,V);pos.push(...a,...b,...c,...d);
      if (!paint.has(tint))paint.set(tint,new THREE.Color(tint));
      const col=paint.get(tint);
      for(let j=0;j<4;j++)rgb.push(col.r,col.g,col.b);
      idx.push(base,base+1,base+2,base,base+2,base+3);
    }
    function build(material){
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
      g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      g.setIndex(idx);
      const mesh=new THREE.Mesh(g,material);mesh.frustumCulled=false;scene.add(mesh);
      pos.length=rgb.length=uv.length=idx.length=0;
      return mesh;
    }
    return {quad,build};
  }
  const stone=batch(),halo=batch();
  const p=(a,r,y)=>[r*Math.sin(a),y,r*Math.cos(a)];
  function wall(angle,r,y,tilt=0){
    const a=angle+tilt,c=Math.cos(a),s=Math.sin(a),o=p(angle,r,y);
    function pt(x,h,z){return [o[0]-x*c-z*s,y+h,o[2]+x*s-z*c]}
    function panel(x,h,z,w,height,tint,t=blank,b=stone){
      b.quad(pt(x-w/2,h,z),pt(x+w/2,h,z),pt(x+w/2,h+height,z),pt(x-w/2,h+height,z),tint,t);
    }
    function block(x,h,z,w,height,d,face,top,side,tp=blank,tt=blank){
      panel(x,h,z,w,height,face,tp);
      const l=x-w/2,r=x+w/2,k=h+height,b=z-d;
      stone.quad(pt(l,k,z),pt(r,k,z),pt(r,k,b),pt(l,k,b),top,tt);
      for(const t of [l,r])stone.quad(pt(t,h,z),pt(t,h,b),pt(t,k,b),pt(t,k,z),side);
    }
    return {pt,panel,block};
  }
  const dark='#07141d',steel='#1d363d',edge='#456067',pipe='#46636b';
  function sign(a,r,y,n,h,ang=0) {
    const w=h*.252,c=neons[n],o=wall(a,r,y,ang);
    o.block(0,-h/2,0,w,h,.24,'white',edge,dark,[n*128,1408,128,512]);
    o.panel(0,-h/2,-.24,-w,h,'#d0caca',[n*128,1408,128,512]);
    o.panel(0,-h*.85,.03,w*3.5,1.7*h,c,[0,0,S,S],halo);
  }
  function district(N,R,base,floors,pitch,inner=false){
    const da=tau/N;
    for(let i=0;i<N;i++) {
      const a=i*da,r=R+rnd()*2.2,w=2*Math.tan(da/2)*r+.05;
      const low=base-(inner?rnd()*2.6:0),topY=low+pitch*floors;
      const b=wall(a,r,low),value=choose(['#cedede','#a4b6cd','#f1f2ea','#e8c7bd','#afbcbf']);
      for(let j=0;j<floors;j++){
        const y=pitch*j,z=(j%4<2?1.1:.2)*rnd();
        const t=Math.floor(rnd()*16);
        b.block(0,y,z,w,pitch,3,value,steel,dark,[(t%4)*512,(t>>2)*352,512,352]);
        if(rnd()<.51) {
          b.block(0,y-.09,z+.44,w,.13,.5,steel,edge,dark);
          if(rnd()<.6){
            for(let u=-.5;u<=.5;u+=.25)b.panel(u*w,y,z+.45,.047,.75,dark);
            b.panel(0,y+.68,z+.45,w,.07,steel);
          }
        }
        if(rnd()<.35){
          const x=(rnd()-.5)*w*.64;
          b.block(x,y+.38,z+.41,.83,.56,.44,'#d3d6dc',edge,steel,fan);
        }
        if(rnd()<.17){
          const c=choose(['#17dddc','#fa542e','#ffac71']);
          b.panel(0,y+.12,z+.47,w*.73,.058,c);
          b.panel(0,y-.64,z+.50,w*1.45,1.6,c,[0,0,S,S],halo);
        }
      }
      if(inner){
        const cap=wall(a,r,topY);
        cap.block(0,-.46,1.2,w+.05,.49,5.4,dark,'#bed9da',dark,blank,roof);
        const lamp=choose(['#ef452b','#29bdc1','#bf6c38']);
        for(let j=0;j<2;j++){
          const x=w*(j-.5)*.45,z=.25-rnd()*2.6;
          cap.block(x,.03,z,w*.32,.66,1.3,'#758c96','#8499a8',dark,fan,roof);
          cap.block(x,.68,z,w*.32,.07,.055,lamp,lamp,dark);
        }
        cap.block(0,.035,.94,w*.94,.11,.075,steel,edge,dark);
        cap.block(.39*w,.03,.78,.17,.2,4,steel,choose([edge,pipe,'#6b3a2c']),dark);
        if(i%3!==0){
          cap.block(0,-.32,1.25,w*.72,.08,.12,lamp,lamp,steel);
          cap.panel(0,-.85,1.30,w,1.2,lamp,[0,0,S,S],halo);
        }
      }
      const h=floors*pitch;
      const x=w*.43;
      b.block(x,0,1.25,.23,h,.6,steel,edge,dark);
      b.panel(x-.06,0,1.26,.04,h,pipe);
      if(i%3!==0)b.panel(x-.24,0,1.26,.067,h,choose([pipe,'#716054','#094151']));
      for(let j=1;j<floors;j++)b.panel(x-.09,j*pitch+.31,1.28,.64,.14,dark);
      if(!inner || i%2===0) {
        const H=inner?3+rnd()*2:4.5+rnd()*3;
        const sy=inner?-3.1-H*.5-rnd()*.95:-3+rnd()*10;
        const loc=wall(a,r,sy);
        for(let j of [-1,1])loc.block(-.19*w,j*H*.39,2.2,.19,.12,2.3,steel,edge,dark);
        if(inner)loc.block(-.19*w,-H,1.54,.12,H*1.46,.11,steel,edge,dark);
        sign(a+.19*da,r-2.3,sy,(3*i+(i>>1)+N)%12,H,(rnd()-.5)*1.7);
        if(!inner&&i%2===0)sign(a-.12*da,r-2.4,sy+H+3,Math.floor(rnd()*12),H*.68);
      }
    }
  }
  district(42,28.6,-19.5,15,2.8);
  district(24,12.6,-32.8,10,2.62,true);
  district(32,21.9,-14.9,4,2.6,true);
  for(let j=0;j<80;j++) {
    const a=j*tau/80,b=(j+1)*tau/80;
    stone.quad(p(a,14,-9.9),p(b,14,-9.9),p(b,30,-9.9),p(a,30,-9.9),'#465e73',roof);
  }

  // Concentric layers of service platforms and trusses inside the shaft.
  function gallery(R,Y,N,lit){
    const step=tau/N;
    for(let j=0;j<N;j++) {
      const a=j*step,b=a+step,w=R*step;
      function band(r,y,dr,dy,tint){
        stone.quad(p(a,r,y),p(b,r,y),p(b,r+dr,y+dy),p(a,r+dr,y+dy),tint);
      }
      stone.quad(p(a,R,Y),p(b,R,Y),p(b,R+2.6,Y),p(a,R+2.6,Y),'#92b1bd',roof);
      band(R,Y,0,-.41,dark);
      band(R+.14,Y+.02,.085,0,lit);band(R,Y-.08,0,-.078,lit);
      band(R,Y+.72,0,.055,dark);band(R,Y+.4,0,.037,dark);
      wall(a,R,Y).panel(0,0,0,.075,.74,steel);
      if(j%3===0)wall(a,R,Y).panel(0,-.84,.06,w*6.5,1.74,lit,[0,0,S,S],halo);
      stone.quad(p(a,R,Y-.41),p(a,R,Y-.26),p(a,R+2,Y-1.8),p(a,R+2,Y-2.02),steel);
    }
  }
  gallery(25.6,1.45,120,'#29dbdc');gallery(25.7,9,120,'#35b6c5');
  gallery(9.9,-10.9,84,'#21d8e6');gallery(9,-18.7,84,'#28cbd2');gallery(8.2,-27,84,'#43e9d8');
  for(let j=0;j<22;j++){
    const r=j%2===1?26.6:11.25, y=r>20?rnd()*7:-5.1-rnd()*8;
    const a=j*tau/22,b=a+(r>20?.37+rnd()*.29:.53+rnd()*.88);
    for(let k=0;k<3;k++){
      const sag=1.6+rnd()*3,H=.029+k*.022,u=p(a,r,y),v=p(b,r,y-.43*k);
      const q=t=>[u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t-4*sag*t*(1-t),u[2]+(v[2]-u[2])*t];
      let l=u;
      for(let t=1;t<=14;t++){
        const m=q(t/14);
        stone.quad(l,m,[m[0],m[1]+H,m[2]],[l[0],l[1]+H,l[2]],'#030913');l=m;
      }
    }
  }
  // Utility wires cross the lower roofs, always beneath the traversable floors.
  for(let j=0;j<24;j++){
    const a=tau*j/24,b=a+.29+rnd()*.33;
    for(let k=0;k<3;k++){
      const R=17.9+k*.16+rnd()*.65,y=-3.4-rnd()*.34,sag=1.18+rnd();
      let l=p(a,R,y);
      for(let i=1;i<=15;i++){
        const t=i/15,m=p(a+t*(b-a),R,y-4*sag*t*(1-t));
        stone.quad(l,m,[m[0],m[1]+.056,m[2]],[l[0],l[1]+.056,l[2]],'#041018');l=m;
      }
      for(const angle of [a,b])wall(angle,R,y).block(0,-5,0,.076,5.06,.08,steel,edge,dark);
    }
  }

  const clock={value:0},depthTint={value:new THREE.Vector3(.06,.69,.71)};
  const mat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,map:tex,vertexColors:true,fog:false});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.uClock=clock;shader.uniforms.uDeep=depthTint;
    shader.vertexShader='varying vec3 cityPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncityPos=position;');
    shader.fragmentShader='varying vec3 cityPos;uniform vec3 uDeep;uniform float uClock;\n'+shader.fragmentShader.replace('#include <fog_fragment>',`
      float depth=smoothstep(0.,32.,-cityPos.y);
      float dist=length(cityPos-cameraPosition);
      float mist=smoothstep(8.,62.,dist)*.43;
      float light=max(gl_FragColor.r,gl_FragColor.g);
      vec3 atmosphere=mix(vec3(.018,.124,.165),uDeep,depth);
      float ripple=.93+.07*sin(3.*uClock+cityPos.y*.7);
      gl_FragColor.rgb=mix(gl_FragColor.rgb*(.76+light*.35),atmosphere*ripple,(.09+mist+depth*.65)*(1.-.42*light));
    `);
  };
  stone.build(mat);

  const glow=document.createElement('canvas');glow.width=glow.height=128;
  const brush=glow.getContext('2d'),g=brush.createRadialGradient(64,64,0,64,64,64);
  for(const [n,alpha] of [[0,1],[.24,.6],[.57,.22],[1,0]])g.addColorStop(n,'rgba(255,255,255,'+alpha+')');
  brush.fillStyle=g;brush.fillRect(0,0,128,128);
  const soft=new THREE.CanvasTexture(glow);
  const lightMat=new THREE.MeshBasicMaterial({map:soft,vertexColors:true,side:THREE.DoubleSide,depthWrite:false,fog:false,transparent:true,opacity:.39,blending:THREE.AdditiveBlending,forceSinglePass:true});
  halo.build(lightMat);
  const pit=new THREE.CircleGeometry(16,64),colors=[];
  for(let i=0;i<pit.attributes.position.count;i++){
    const f=i?.48:2.36;colors.push(f,f,f);
  }
  pit.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const floor=new THREE.Mesh(pit,new THREE.MeshBasicMaterial({color:0x38b9b6,fog:false,vertexColors:true}));
  floor.rotation.x=-Math.PI/2;floor.position.y=-30;scene.add(floor);
  const dust=new THREE.BufferGeometry(),dots=[];
  for(let i=0;i<450;i++)dots.push(...p(rnd()*tau,rnd()*22,-4-rnd()*18));
  dust.setAttribute('position',new THREE.Float32BufferAttribute(dots,3));
  const motes=new THREE.Points(dust,new THREE.PointsMaterial({map:soft,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,size:.17,color:0xbef8ff}));
  scene.add(motes);
  return {
    update(t,stage=0){
      clock.value=t;motes.rotation.y=t*.042;motes.position.y=Math.sin(t*.61)*.83;
      if(stage%3===1)depthTint.value.set(.24,.46,.87);
      else if(stage%3===2)depthTint.value.set(.8,.2,.23);
      else depthTint.value.set(.06,.69,.71);
      floor.material.color.setRGB(...depthTint.value.toArray(),THREE.SRGBColorSpace);
    }
  };
}
