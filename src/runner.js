// A miniature articulated character. Static surfaces share a buffer per joint.
// Body coordinates are in metres, +Y up and -Z forwards.
function createRunner() {
  const {sin,cos,PI,abs,max,min,sqrt,acos,atan2} = Math, tau=2*PI;
  const root = new THREE.Group(), power = {value:0};
  const fills = new THREE.ShaderMaterial({
    uniforms:{power}, side:THREE.DoubleSide, forceSinglePass:true,
    vertexShader:`
      attribute vec3 color;
      attribute float glow;
      varying vec3 vC,vN,vV; varying float vG;
      void main() {
        vC = color;
        vG = glow;
        vec4 p = modelViewMatrix * vec4(position,1.);
        vN = normalMatrix * normal;
        vV = -p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader:`
      varying vec3 vC,vN,vV; varying float vG;
      uniform float power;
      void main() {
        vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.);
        vec3 v = normalize(vV);
        float l = dot(n,vec3(-.50,.70,.49));
        vec3 light = mix(vec3(.46,.42,.60),vec3(.89,.91,1.),smoothstep(-.23,-.20,l));
        light += vec3(.21,.17,.13)*smoothstep(.6,.63,l);
        float rim = 1.-clamp(dot(v,n),0.,1.);
        vec3 edges = mix(vec3(1.,.13,.10),vec3(.07,.76,1.),smoothstep(-.25,.25,n.x));
        vec3 c = vC*light + edges * (.13 + .33*power) * smoothstep(.58,.80,rim);
        c += vec3(.02,.02,.042) * smoothstep(.82,.87,l);
        c = mix(c, vC*(1.35+power*1.85), vG);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`});
  const ink = new THREE.ShaderMaterial({side:THREE.BackSide,
    vertexShader:`
      attribute float outline;
      void main() {
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normal*outline,1.);
        gl_Position.z+=.000001*gl_Position.w;
      }`,
    fragmentShader:`void main(){gl_FragColor=vec4(.023,.015,.056,1.);}`});
  const black=0x100e22, dark=0x24203d, blue=0x3a4061, red=0xe61935, coral=0xff4131,
    garnet=0x961630, verm=0xf52331, silver=0xe9f3ff, gray=0x8293aa, skin=0xffccba,
    cyan=0x50fff9, gold=0xffb73c, purple=0x4c4d7b, hair=0x141327, denim=0x212240;
  const colors = new Map();
  function col(c){
    if(!colors.has(c)) colors.set(c,new THREE.Color(c));
    return colors.get(c);
  }
  let geo, group;
  const parts=[];
  function part(parent,x=0,y=0,z=0){
    group=new THREE.Group();
    group.position.set(x,y,z);
    parent.add(group);
    geo={p:[],c:[],i:[],e:[],g:[],group};
    parts.push(geo);
    return group;
  }
  function vertex(x,y,z,c,e=0,g=+(c===cyan)){
    const {r,g:green,b}=col(c);
    geo.p.push(x,y,z); geo.c.push(r,green,b); geo.e.push(e); geo.g.push(g);
    return geo.e.length-1;
  }
  function quad(a,b,c,d){ geo.i.push(a,b,d,b,c,d) }
  function panel(c,ps,g=+(c===cyan)){
    const a=geo.e.length;
    for(const p of ps)vertex(...p,c,0,g);
    for(let k=2;k<ps.length;k++) geo.i.push(a,a+k-1,a+k);
  }
  // Bottom to top sections [height, half width, half depth, z, x].
  function loft(c,sections,n=12,e=.0035){
    let last;
    for(const [y,rx,rz,z=0,x=0] of sections){
      const a=geo.e.length;
      for(let j=0;j<n;j++)vertex(x+sin(tau*j/n)*rx,y,z-cos(tau*j/n)*rz,c,e);
      if(last!==undefined)for(let j=0;j<n;j++){
        const k=(j+1)%n;
        quad(last+j,a+j,a+k,last+k);
      }
      last=a;
    }
    const first=last-(sections.length-1)*n;
    for(let j=2;j<n;j++)geo.i.push(first,first+j-1,first+j,last,last+j,last+j-1);
  }
  function band(c,y,h,rx,rz,z=0,x=0,n=12,e=.0002){
    loft(c,[[y-h/2,rx,rz,z,x],[y+h/2,rx,rz,z,x]],n,e);
  }
  function block(c,x,y,z,w,h,d,rx=0,ry=0,rz=0,e=0.001){
    const a=geo.e.length, v=new THREE.Vector3(), r=new THREE.Euler(rx,ry,rz);
    for(let j=0;j<8;j++){
      v.set((j&1?.5:-.5)*w,(j&2?.5:-.5)*h,(j&4?.5:-.5)*d).applyEuler(r);
      vertex(v.x+x,v.y+y,v.z+z,c,e);
    }
    for(const [i,j,k,l] of [[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]])quad(a+i,a+j,a+k,a+l);
  }
  function ball(c,x,y,z,w,h,d,n=10,e=.001){
    const rows=[];
    const steps=n<=6?2:3;
    for(let j=-steps;j<=steps;j++){
      const t=j*PI*.495/steps;
      rows.push([y+sin(t)*h,cos(t)*w,cos(t)*d,z,x]);
    }
    loft(c,rows,n,e);
  }
  const hips=part(root);
  loft(black,[[-.067,.117,.067,.004],[-.016,.149,.096,.005],[.046,.144,.095],[.094,.119,.078]],16);
  band(dark,.056,.045,.145,.098,0,0,16);
  for(let s of [-1,1]) {
    block(blue,s*.087,.062,-.079,.044,.048,.017,0,-s*.41,0);
    block(gray,s*.09,.063,-.089,.015,.034,.004,0,-s*.41,0);
    block(black,s*.093,.05,.081,.078,.084,.045,0,s*.44,0);
    block(blue,s*.099,.068,.105,.066,.034,.008,0,s*.44,0);
    block(coral,s*.106,.049,.112,.017,.041,.005,0,s*.44,0);
  }
  block(silver,0,.061,-.102,.075,.049,.013);
  block(black,0,.061,-.11,.063,.032,.004);
  block(cyan,0,.061,-.113,.047,.007,.002);

  const body=part(hips,0,.074,0);
  loft(dark,[[.001,.132,.083],[.069,.103,.071],[.14,.108,.077,-.004],[.209,.126,.09,-.009],[.245,.143,.101,-.013],[.292,.153,.108,-.012],[.35,.157,.093,-.004],[.386,.166,.076],[.425,.12,.059],[.448,.057,.048]],16);
  loft(skin,[[.396,.061,.058],[.53,.053,.048,.002]]);
  loft(black,[[.014,.089,.084],[.175,.089,.087,-.001],[.267,.093,.103,-.015],[.34,.079,.098,-.01],[.408,.087,.07]],14,.001);
  loft(black,[[.39,.075,.066],[.445,.072,.064],[.468,.063,.057]],12);
  band(cyan,.45,.009,.073,.065);
  // Short flight jacket and padded back, with a split front.
  loft(garnet,[[.159,.129,.088,.005],[.181,.143,.099,.004],[.266,.158,.116],[.368,.184,.096,.01],[.405,.152,.092,.01],[.437,.1,.073]],16);
  loft(red,[[.193,.145,.099,.01],[.221,.164,.11,.015],[.287,.176,.116,.013],[.396,.182,.101,.006],[.435,.095,.08]],16);
  band(black,.181,.022,.148,.102,.008,0,16);
  for(const s of [-1,1]){
    panel(black,[[0,.43,-.097],[s*.106,.354,-.102],[s*.09,.275,-.127],[s*.053,.166,-.109],[0,.164,-.111]]);
    panel(dark,[[0,.18,-.114],[s*.051,.224,-.125],[s*.072,.29,-.137],[0,.338,-.121]]);
    panel(verm,[[s*.08,.27,-.124],[s*.101,.378,-.112],[s*.077,.426,-.078],[s*.158,.377,-.065],[s*.146,.246,-.066],[s*.066,.166,-.111]]);
    panel(silver,[[s*.074,.415,-.099],[s*.09,.372,-.12],[s*.049,.178,-.119],[s*.063,.185,-.116],[s*.105,.381,-.115]]);
    block(cyan,s*.114,.312,-.12,.032,.014,.008,.1,0,s*.015);
    block(black,s*.09,.313,.111,.032,.24,.018,0,0,-s*.46);
    block(silver,s*.121,.377,.118,.027,.028,.009,0,0,-s*.46);
    block(blue,s*.068,.27,.117,.036,.022,.012,0,0,-s*.46);
    block(silver,s*.114,.223,.099,.05,.015,.006,0,s*.62,s*.3);
  }
  block(cyan,0,.304,-.138,.023,.024,.009,0,0,PI/4);
  // Power cell.
  block(black,0,.298,.129,.119,.147,.046);
  block(blue,0,.292,.152,.105,.122,.013);
  block(black,0,.294,.162,.086,.086,.006,0,0,PI/4);
  block(cyan,0,.294,.166,.06,.06,.003,0,0,PI/4,0);
  block(black,0,.294,.169,.038,.038,.003,0,0,PI/4,0);
  block(silver,0,.294,.172,.021,.021,.003,0,0,PI/4,0);
  block(cyan,0,.219,.156,.059,.007,.005);
  // Scarf collar and knot.
  loft(red,[[.385,.129,.104],[.431,.146,.116],[.472,.116,.097],[.482,.083,.084]],16);
  loft(coral,[[.404,.144,.111,-.006],[.444,.149,.12,-.008],[.462,.135,.11,-.006]],16,.001);
  ball(garnet,-.073,.43,.111,.068,.048,.061);
  block(gold,-.095,.435,.146,.042,.042,.023,0,-.52,.09);
  const head=part(body,0,.472,-.005);
  const face=[[-.01,.012,.013,-.067],[.006,.047,.048,-.036],[.037,.081,.073,-.019],[.069,.104,.09,-.006],[.115,.113,.105,.001],[.149,.114,.104,.004],[.202,.096,.092,.007],[.239,.046,.05,.012]];
  loft(skin,face,28,.0024);
  function f(x,y,off){
    let j=1; while(j<face.length-1 && face[j][0]<y)j++;
    const a=face[j-1],b=face[j],s=(y-a[0])/(b[0]-a[0]),rx=a[1]+s*(b[1]-a[1]),rz=a[2]+s*(b[2]-a[2]);
    return [x,y,a[3]+s*(b[3]-a[3])-rz*sqrt(max(.001,1-x*x/(rx*rx)))-off];
  }
  function paint(c,xy,off,g=.62){panel(c,xy.map(([x,y])=>f(x,y,off)),g)}
  function oval(c,x,y,rx,ry,off){
    const a=geo.e.length;
    vertex(...f(x,y,off),c,0,.5);
    for(let j=0;j<=16;j++){
      vertex(...f(x+rx*cos(j*PI/8),y+ry*sin(j*PI/8),off),c,0,.5);
      if(j)geo.i.push(a,a+j+1,a+j);
    }
  }
  for(const s of [-1,1]){
    ball(skin,s*.107,.075,.002,.017,.027,.018);
    paint(0xfffcf9,[[.014,.077],[.023,.094],[.047,.104],[.075,.102],[.073,.082],[.061,.07],[.035,.069]].map(([x,y])=>[s*x,y]),.0038);
    oval(black,.044*s,.085,.018,.019,.0054);
    oval(0x047e91,.044*s,.084,.015,.017,.0063);
    oval(0x55fff7,.044*s,.078,.013,.01,.0070);
    oval(black,.044*s,.089,.008,.014,.0079);
    oval(0xffffff,.050*s,.094,.005,.0047,.0088);
    oval(0xf5ffff,.037*s,.076,.002,.002,.0088);
    const stroke=(c,xy,z)=>paint(c,xy.map(([x,y])=>[x*s,y]),z,.33);
    stroke(black,[[.014,.077],[.022,.096],[.046,.108],[.076,.105],[.087,.111],[.076,.094],[.064,.099],[.047,.1],[.024,.09]],.0091);
    stroke(black,[[.066,.103],[.083,.115],[.075,.098]],.0091);
    stroke(0x592a40,[[.049,.066],[.065,.069],[.076,.082],[.064,.067]],.004);
    stroke(0x74354b,[[.014,.113],[.053,.13],[.076,.124],[.056,.124],[.016,.109]],.004);
    for(let j=0;j<3;j++)stroke(0xff918b,[[.052+j*.006,.06],[.055+j*.006,.06],[.047+j*.006,.052]],.003);
  }
  paint(0xc36969,[[-.016,.031],[.006,.029],[.021,.033],[.008,.026]],.003);
  paint(0xe48c7c,[[-.003,.061],[.004,.054],[.004,.059]],.003);
  // Angular bob cap and overlapping swooped, tapered locks.
  loft(hair,[[-.026,.075,.072,.058],[.024,.129,.105,.049],[.097,.138,.115,.042],[.168,.14,.131,.023],[.213,.124,.124,.02],[.25,.086,.092,.017],[.266,.038,.051,.018],[.269,.008,.01,.011]],22,.003);
  function lock(c,path,hi){
    const a=geo.e.length;
    for(const [x,y,z,w,d] of path){
      for(let j=0;j<6;j++)vertex(x+w*sin(tau*j/6),y,z-d*cos(tau*j/6),c,.001);
    }
    for(let l=1;l<path.length;l++)for(let j=0;j<6;j++){
      const k=(j+1)%6,p=a+6*l;
      quad(p+j,p-6+j,p-6+k,p+k);
    }
    if(hi!==undefined){
      const [x,y,z,w,d]=path[1], [X,Y,Z,W,D]=path[2];
      panel(hi,[[x,y,z-1.06*d],[x+w*.55,y-.005,z-.79*d],[X,Y,Z-1.09*D]]);
    }
  }
  for(const s of [-1,1]){
    const curl=(c,rows,hi)=>lock(c,rows.map(([x,...v])=>[s*x,...v]),hi);
    curl(denim,[[.035,.249,-.039,.033,.029],[.093,.198,-.066,.04,.041],[.114,.124,-.052,.034,.048],[.12,.04,-.049,.028,.042],[.111,-.026,-.073,.002,.002]],purple);
    curl(hair,[[.077,.215,-.081,.025,.019],[.098,.157,-.074,.036,.043],[.1,.091,-.074,.018,.037],[.083,.023,-.08,.001,.001]],denim);
    curl(denim,[[.082,.21,.022,.031,.083],[.127,.144,.035,.028,.087],[.137,.039,.024,.027,.065],[.162,-.003,.034,.001,.001]]);
    curl(hair,[[.062,.217,.088,.026,.022],[.104,.166,.108,.036,.032],[.13,.073,.1,.029,.039],[.143,.005,.111,.001,.001]]);
    curl(denim,[[.037,.229,.11,.04,.027],[.077,.143,.136,.059,.032],[.086,.05,.139,.044,.033],[.122,-.023,.125,.001,.001]]);
    curl(hair,[[.03,.216,.131,.025,.013],[.046,.16,.151,.061,.028],[.051,.056,.155,.049,.028],[.074,-.042,.118,.001,.001]]);
    curl(hair,[[.114,.157,.005,.021,.038],[.136,.084,.004,.025,.041],[.137,.022,-.018,.023,.032],[.159,-.026,-.02,.001,.001]],denim);
    curl(denim,[[.085,.165,.098,.026,.033],[.115,.103,.135,.022,.032],[.132,.017,.159,.022,.024],[.164,-.019,.156,.001,.001]]);
    curl(hair,[[.134,.143,.029,.011,.036],[.142,.086,.065,.014,.059],[.155,.036,.104,.011,.041],[.18,.006,.12,.001,.001]],purple);
    curl(hair,[[.077,.151,.144,.016,.015],[.092,.074,.148,.021,.025],[.09,.011,.14,.016,.023],[.124,-.038,.15,.001,.001]]);
    // Illuminated sliding hairpins.
    for(const y of [.143,.167]){
      block(verm,s*.122,y,-.091,.009,.014,.072,-.51,s*.66,0,.001);
      block(0xff805d,s*.126,y+.003,-.095,.006,.008,.068,-.51,s*.66,0,0);
      if(y>.16)block(garnet,s*.128,y+.003,-.096,.006,.005,.06,-.51,s*.66,0,0);
    }
  }
  lock(denim,[[.013,.254,-.045,.04,.025],[-.037,.215,-.096,.065,.028],[-.072,.17,-.101,.047,.029],[-.091,.085,-.086,.002,.001]],purple);
  lock(hair,[[.014,.251,-.041,.026,.034],[-.012,.205,-.102,.049,.031],[-.048,.155,-.113,.036,.02],[-.073,.119,-.097,.002,.001]],denim);
  lock(denim,[[.042,.246,-.054,.034,.021],[.058,.192,-.093,.044,.032],[.068,.154,-.102,.033,.029],[.091,.089,-.08,.001,.001]],purple);
  lock(hair,[[.021,.256,-.046,.021,.022],[.027,.208,-.109,.049,.026],[.014,.147,-.119,.036,.023],[-.017,.087,-.105,.001,.001]],denim);
  lock(verm,[[-.016,.247,-.079,.005,.004],[-.007,.201,-.137,.018,.01],[.011,.146,-.142,.015,.008],[.026,.095,-.116,.001,.001]],0xff9260);
  lock(garnet,[[-.009,.209,-.135,.001,.001],[.017,.164,-.138,.009,.01],[.029,.121,-.132,.005,.007],[.026,.093,-.119,.001,.001]]);
  lock(denim,[[-.012,.231,.106,.059,.033],[.005,.154,.16,.071,.034],[.006,.069,.159,.052,.033],[-.027,-.018,.131,.001,.001]]);
  for(const s of [-1,1])panel(purple,[[s*.036,.158,.183],[s*.079,.153,.173],[s*.104,.135,.161],[s*.071,.143,.177],[s*.059,.137,.183]]);
  const limbs=[];
  for(const s of [-1,1]){
    const arm=part(body,.173*s,.355,.002);
    arm.scale.set(.915,1,.943);
    loft(verm,[[-.282,.063,.066],[-.229,.075,.084],[-.176,.068,.075],[-.134,.08,.085],[-.063,.084,.09],[.008,.081,.079],[.043,.066,.059],[.062,.043,.039]]);
    band(garnet,-.22,.021,.077,.086);
    block(black,s*.052,.041,0,.048,.036,.135,0,0,-s*.41);
    for(let j=-5;j<=5;j++){
      if(j===1)continue;
      block(silver,s*(.086-.001*j*j),-.071,j*.01,.005,.035,j%3?.005:.009,.13,-s*.108*j,0,0);
    }
    block(silver,s*.079,-.144,.007,.005,.011,.091,.41,0,0,0);
    block(silver,s*.079,-.147,-.021,.005,.011,.051,-.69,0,0,0);
    block(silver,s*.079,-.161,.002,.005,.011,.047,.06,0,0,0);
    block(silver,s*.076,-.178,.024,.005,.011,.045,.41,0,0,0);
    block(black,s*.02,-.158,.072,.04,.132,.024,0,s*.346,.02);
    block(gray,s*.021,-.151,.089,.018,.105,.004,0,s*.346,.02);
    block(black,s*.022,-.123,.094,.009,.033,.003,0,s*.346,.02);
    band(garnet,-.247,.013,.074,.076);
    const elbow=part(arm,0,-.265,0);
    loft(skin,[[-.238,.038,.039],[-.178,.04,.041],[-.106,.047,.054],[-.075,.052,.057],[.01,.054,.049]]);
    loft(red,[[-.089,.061,.068],[-.074,.073,.08],[-.03,.083,.077],[.006,.069,.078],[.042,.064,.067]]);
    band(garnet,-.079,.022,.071,.078);
    band(black,-.188,.049,.053,.056);
    band(gray,-.171,.01,.056,.059);
    band(cyan,-.182,.006,.054,.056);
    block(black,.05*s,-.186,.004,.031,.072,.074);
    block(blue,.067*s,-.186,.004,.006,.052,.054);
    block(cyan,.072*s,-.186,.004,.005,.035,.012);
    loft(black,[[-.326,.021,.028,-.007],[-.295,.044,.054,-.005],[-.25,.043,.048],[-.22,.032,.036],[-.19,.034,.036]]);
    block(blue,.038*s,-.271,.001,.018,.048,.069,0,0,s*.11);
    block(red,.05*s,-.264,.001,.01,.014,.052);
    ball(dark,-.025*s,-.275,-.04,.021,.036,.026);
    for(let k=0;k<4;k++)ball(skin,-.011*s,-.318+abs(k-1)*.004,.021-.022*k,.023,.017,.012,5,.0007);
    const thigh=part(hips,.081*s,0,0);
    loft(dark,[[-.455,.046,.053,.003],[-.401,.046,.054],[-.352,.049,.057],[-.29,.057,.069,.002],[-.188,.071,.082,.001],[-.093,.077,.093],[-.021,.076,.092],[.018,.06,.078]],14);
    loft(black,[[-.121,.077,.098],[-.055,.083,.1],[.032,.073,.091]],14);
    band(gray,-.119,.011,.079,.099,0,0,14);
    band(black,-.226,.033,.07,.082);
    band(red,-.225,.016,.071,.083);
    block(black,.067*s,-.186,.006,.032,.118,.079,0,0,-s*.11);
    block(blue,.086*s,-.179,.006,.019,.098,.067,0,0,-s*.11);
    block(coral,.096*s,-.175,.006,.012,.066,.023,0,0,-s*.11);
    panel(black,[[.025*s,-.25,.076],[.047*s,-.246,.054],[.018*s,-.373,.054]]);
    const shin=part(thigh,0,-.435,0);
    loft(black,[[-.447,.043,.047],[-.323,.037,.042,.009],[-.245,.041,.052,.009],[-.148,.054,.068,.012],[-.093,.056,.064,.014],[-.013,.049,.057],[.026,.044,.048]]);
    ball(blue,0,0,-.035,.053,.061,.037);
    block(red,0,-.003,-.07,.036,.028,.009);
    loft(silver,[[-.365,.044,.05,.006],[-.294,.048,.056,.007],[-.169,.062,.071,.012],[-.105,.062,.072,.01],[-.067,.055,.066]]);
    band(garnet,-.097,.02,.064,.077,.009);
    band(red,-.106,.017,.065,.078,.009);
    block(black,0,-.21,.078,.043,.194,.018,.132);
    block(cyan,0,-.202,.091,.014,.122,.005,.132);
    block(blue,s*.054,-.21,.011,.014,.2,.046,.078,0,-s*.089);
    band(black,-.341,.04,.05,.059);
    band(coral,-.355,.015,.051,.061);
    band(black,-.397,.045,.05,.056);
    const boot=part(shin,0,-.429,0);
    loft(silver,[[-.071,.057,.12,-.06],[-.044,.059,.126,-.06],[-.02,.056,.096,-.03],[.029,.053,.064],[.06,.045,.056]]);
    loft(black,[[-.104,.059,.119,-.059],[-.086,.063,.129,-.058],[-.06,.063,.127,-.057]]);
    band(red,-.074,.018,.064,.129,-.058);
    block(black,0,-.004,.056,.072,.077,.02);
    block(cyan,0,.004,.068,.058,.013,.006);
    block(verm,0,-.031,.068,.065,.022,.015);
    block(dark,0,-.012,-.093,.081,.017,.057,-.35);
    block(red,0,-.001,-.093,.059,.009,.013,-.35);
    limbs.push({s,arm,elbow,thigh,shin,boot});
  }
  for(const {p,c,i,e,g,group} of parts){
    const b=new THREE.BufferGeometry();
    b.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    b.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
    b.setAttribute('glow',new THREE.Float32BufferAttribute(g,1));
    b.setAttribute('outline',new THREE.Float32BufferAttribute(e,1));
    b.setIndex(i);
    b.computeVertexNormals();
    // The outline pass omits tiny surface decorations and internal seams.
    const outlines=[];
    for(let j=0;j<i.length;j+=3)if(e[i[j]]>=.001)outlines.push(i[j],i[j+1],i[j+2]);
    const contour=new THREE.BufferGeometry();
    for(const attr of ['position','normal','outline'])contour.setAttribute(attr,b.getAttribute(attr));
    contour.setIndex(outlines);
    group.add(new THREE.Mesh(b,fills),new THREE.Mesh(contour,ink));
  }
  // Both streaming tails use the same dynamic buffer.
  const N=18, scarf=new THREE.BufferGeometry(), pos=new THREE.BufferAttribute(new Float32Array(2*(N+1)*4*3),3);
  const indices=[], rgbs=[], luminous=[];
  for(let k=0;k<2;k++)for(let i=0;i<=N;i++){
    const a=(k*(N+1)+i)*4;
    for(let j=0;j<4;j++){
      const stripe = (i===N-2||i===N-3) && j>0 && j<3;
      const c = col(stripe?cyan:([garnet,verm,red,coral][j]));
      rgbs.push(c.r,c.g,c.b);
      luminous.push(stripe?1:.12);
      if(i<N && j<3) indices.push(a+j,a+j+1,a+j+4,a+j+4,a+j+1,a+j+5);
    }
  }
  scarf.setIndex(indices);
  scarf.setAttribute('position',pos.setUsage(THREE.DynamicDrawUsage));
  scarf.setAttribute('color',new THREE.Float32BufferAttribute(rgbs,3));
  scarf.setAttribute('glow',new THREE.Float32BufferAttribute(luminous,1));
  const tails=new THREE.Mesh(scarf,fills);
  tails.frustumCulled=false;
  body.add(tails);
  function update(t,speed=0,charge=0){
    const run=min(1,max(0,speed)), rest=1-run;
    power.value=charge;
    const phase=t*1.66, cycle=tau*(phase-.18),side=sin(cycle), breath=sin(t*3.6);
    hips.position.set(.018*rest+.025*run*cos(cycle),.955+rest*.004*breath-(.064+.033*cos(2*cycle))*run,0);
    hips.rotation.set(0,.14*run*side,-.045*rest-.043*run*side);
    body.rotation.set(-.01-.285*run+.016*breath,-.34*run*side+.09*rest,.054*rest+.077*run*side);
    head.rotation.set(.026+.22*run+.025*breath,.19*run*side+.18*rest*sin(t*1.38),-.03*rest+.038*run*cos(cycle));
    for(const {s,arm,elbow,thigh,shin,boot} of limbs){
      const u=(phase+(s===1?0:.5))%1, air=max(0,(u-.36)/.64), swing=s*side;
      const lift=max(0,sin(air*PI)), kick=lift*(1+.58*cos(air*PI));
      const z=.369*run*swing-.075*rest*s;
      const pitch=run*(-.93*kick-.26*swing);
      const height=.103*cos(pitch)+max(.06*sin(pitch),-.18*sin(pitch))+.231*run*kick;
      const dy=hips.position.y-height+.081*s*sin(hips.rotation.z);
      const d=min(.86397,sqrt(z*z+dy*dy));
      const angle=atan2(-z,dy);
      const alpha=acos(min(1,(d*d+.435*.435-.429*.429)/(2*d*.435)));
      const beta=acos(min(1,(d*d+.429*.429-.435*.435)/(2*d*.429)));
      thigh.rotation.set(angle+alpha,0,.06*s-hips.rotation.z);
      shin.rotation.x=-alpha-beta;
      boot.rotation.set(-angle+beta+pitch,-.09*s,0);
      arm.rotation.set(-.15+.04*breath+run*(-.32+.95*swing),-.11*s,s*(.24+.08*run));
      elbow.rotation.set(.34+run*(.95+.21*swing),0,-s*(.15+.24*run));
    }
    for(let k=0;k<2;k++)for(let i=0;i<=N;i++){
      const u=i/N,len=k?.7:1, a=u*len, wave=t*9.3-8*u+1.4*k;
      const x=-.08+a*((k?.36:-.31)+.099*sin(wave*.68));
      const y=.44+a*(-.72*rest-.4*run+.102*cos(wave))+.06*sin(u*PI);
      const z=.136+a*(.39+.68*run)+.08*sin(u*PI);
      for(let j=0;j<4;j++){
        const offset=(j===0?-.5:j===1?-.36:j===2?.39:.5)*(k?.097:.126)*(1-.44*u);
        const b=.55+.61*sin(wave*.77);
        pos.setXYZ((k*(N+1)+i)*4+j,
          x+offset*cos(b),y+offset*sin(b)+(j===1?.012:0),z+offset*(.29+.2*cos(wave))+(i===N?.046*(j===0||j===3):0));
      }
    }
    pos.needsUpdate=true;
    scarf.computeVertexNormals();
  }
  update(0);
  return {root,update};
}
