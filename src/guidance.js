// Bind the same labels to the 3D scene and its software projection.
function createMarkers(canvas){
  const c=canvas.getContext('2d'),{min,max,abs}=Math;
  let w,h,k,blocked=[],font;
  function layout(){
    w=innerWidth;h=innerHeight;k=min(1.65,devicePixelRatio);
    if(canvas.width!==Math.round(w*k))canvas.width=Math.round(w*k);
    if(canvas.height!==Math.round(h*k))canvas.height=Math.round(h*k);
    c.setTransform(k,0,0,k,0,0);
    font=w>800&&h>540?14:12;
    blocked=['objective','timer','mapBtn','utility','prompt','pad','stick','charge','route','hazard'].map(id=>document.getElementById(id).getBoundingClientRect()).filter(b=>b.width>0);
  }
  let before='';
  return function draw(view,s,threat,hold){
    const status=[innerWidth,innerHeight,s.started,!!s.fuse,s.pending,!!threat,document.getElementById('app').dataset.control].join('_');
    if(before!==status){before=status;layout()}
    c.clearRect(0,0,w,h);c.font='900 '+font+'px sans-serif';c.textAlign='center';c.textBaseline='middle';
    const clamp=(x,l,r)=>min(max(l,x),r),portrait=h>w,hh=font+9;
    const boxes=[...blocked],p=s.p,player=view.project(p.x,1,p.z),ptop=view.project(p.x,2.2,p.z);
    const hero=abs(player.y-ptop.y);
    boxes.push({left:player.x-hero*.5,right:player.x+hero*.5,top:ptop.y,bottom:player.y+hero});
    const intersects=(x,y,ww)=>boxes.some(r=>x+ww*.5+3>r.left&&x-ww*.5-3<r.right&&y+hh*.5+3>r.top&&y-hh*.5-3<r.bottom);
    function tag(label,x,y,ink,bg,anchor=null,urgent=false){
      const ww=Math.ceil(c.measureText(label).width)+14;
      x=clamp(x,ww/2+6,w-ww/2-6);y=clamp(y,hh/2+7,h-hh/2-7);
      let bx=x,by=y,best=1e6;
      for(let j=0;j<10;j++){
        for(const dy of [0,1,-1]){
          const cy=y+j*(hh+4)*dy;
          if(cy<hh/2+6||cy>h-hh/2-6)continue;
          for(let m=0;m<=3;m++){
            for(let d of [1,-1]){
              const cx=x+(ww+6)*m*d;
              if(cx<ww/2+5||cx>w-ww/2-5)continue;
              const dist=abs(cy-y)+abs(cx-x)*1.48;
              if(dist<best&&!intersects(cx,cy,ww)){best=dist;bx=cx;by=cy}
              if(!m)break;
            }
            if(best===0)break;
          }
          if(best===0)break;
        }
        if(best===0)break;
      }
      boxes.push({left:bx-ww/2,right:bx+ww/2,top:by-hh/2,bottom:by+hh/2});
      if(anchor&&Math.hypot(bx-anchor.x,by-anchor.y)>hh*.65){
        const distance=Math.hypot(bx-anchor.x,by-anchor.y);
        const factor=(anchor.radius||0)/distance;
        const ax=anchor.x+(bx-anchor.x)*factor,ay=anchor.y+(by-anchor.y)*factor;
        c.beginPath();c.moveTo(bx,by);c.lineTo(ax,ay);
        c.strokeStyle='#030712';c.lineWidth=3;c.stroke();
        c.strokeStyle=ink;c.lineWidth=1.4;c.stroke();
        c.beginPath();c.arc(ax,ay,2.3,0,Math.PI*2);c.fillStyle=ink;c.fill();
      }
      c.beginPath();
      if(c.roundRect)c.roundRect(bx-ww/2,by-hh/2,ww,hh,5);else c.rect(bx-ww/2,by-hh/2,ww,hh);
      c.fillStyle=bg;c.fill();c.strokeStyle=ink;c.lineWidth=urgent?2:1.15;c.stroke();
      c.fillStyle=urgent?'#fff':ink;c.fillText(label,bx,by+1);
    }
    // Each side aggregates distant threats. Imminent hits are always labelled separately.
    const sides={left:[],right:[],down:[],up:[]};
    const priority=e=>e.index===threat?.index?0:e.marked?1:2;
    const active=s.foes.filter(e=>!e.wait).sort((a,b)=>priority(a)-priority(b));
    for(const e of active){
      const pos=view.project(e.x,1.04,e.z),head=view.project(e.x,2.16,e.z);
      const danger=threat?.index===e.index,marked=e.marked&&!danger;
      const fg=danger?'#ffebe1':marked?'#ffe28f':'#ff877b',bg=danger?'#d83128':marked?'#442006f5':'#450e19f5';
      const name=danger?'危険':marked?'放電で撃破':'敵';
      const near=abs(pos.y-head.y);
      if(!pos.visible||pos.x<12||pos.x>w-12||pos.y<8||pos.y>h*.77){
        const dir=pos.y>h*.77&&pos.x>=0&&pos.x<=w?'down':pos.x<12?'left':pos.x>w-12?'right':'up';
        if(!danger&&!marked){sides[dir].push(e);continue}
        const left=dir==='left',right=dir==='right';
        tag((left?'◀ ':dir==='down'?'▼ ':dir==='up'?'▲ ':'')+name+(right?' ▶':''),left?0:right?w:pos.x,clamp(pos.y,.37*h,.58*h),fg,bg,null,danger);
        continue;
      }
      const r=clamp(near*1.25,10,74);
      c.lineWidth=danger?3:1.7;c.strokeStyle=danger?'#ff4132':marked?'#ffda6d':'#ff5446';
      for(let i=0;i<4;i++){
        c.beginPath();c.arc(pos.x,pos.y,r,Math.PI*i/2+.27,Math.PI*i/2+1.29);c.stroke();
      }
      boxes.push({left:pos.x-r*.65,right:pos.x+r*.65,top:pos.y-r*.65,bottom:pos.y+r*.65});
      tag(name,pos.x,pos.y-r-hh*.68,fg,bg,{x:pos.x,y:pos.y,radius:r*.75},danger);
    }
    for(const dir of Object.keys(sides)){
      const group=sides[dir];if(!group.length)continue;
      const left=dir==='left',right=dir==='right';
      const count=group.length>1?'×'+group.length:'';
      const label=(left?'◀ ':dir==='down'?'▼ ':dir==='up'?'▲ ':'')+'敵'+count+(right?' ▶':'');
      tag(label,left?0:right?w:w/2,dir==='down'?.65*h:dir==='up'?.2*h:h*(portrait?.415:.47),'#ffb1a4','#67101aed');
    }
    if(!s.started){
      const a=s.nodes[24],q=view.project(a.x,.75,a.z);
      tag('光',q.x+38,q.y-21,'#78ffed','#032735fa',q);
      tag('自分',ptop.x-50,ptop.y-10,'#ffffff','#102231fa',ptop);
    }
  };
}

// The world is a network of rails. A physical tilt chooses one direction.
// A neutral zone and sector hysteresis prevent oscillation between exits.
function attachStick(el,onMove){
  const thumb=document.getElementById('thumb');
  let id=null,x=0,y=0,r=0,tilt='';
  function reset(){
    id=null;tilt='';el.classList.remove('drag');
    thumb.style.transform='translate(0,0)';
  }
  function update(e){
    if(id!==e.pointerId)return;
    e.preventDefault();
    const dx=e.clientX-x,dy=e.clientY-y,d=Math.hypot(dx,dy);
    const k=Math.min(1,.56*r/Math.max(d,.01));
    thumb.style.transform='translate('+dx*k+'px,'+dy*k+'px)';
    if(d<.14*r){tilt='';return}
    if(!tilt&&d<.23*r)return;
    const ax=Math.abs(dx),ay=Math.abs(dy);
    const horizontal=tilt==='left'||tilt==='right';
    const alongX=tilt?ax>(horizontal?.78:1.28)*ay:ax>ay;
    const next=alongX?dx>0?'right':'left':dy>0?'down':'up';
    if(next!==tilt){tilt=next;onMove(next)}
  }
  el.addEventListener('pointerdown',e=>{
    if(id!==null||e.button!==0)return;
    const box=el.getBoundingClientRect();
    id=e.pointerId;r=box.width/2;x=box.left+r;y=box.top+r;
    el.classList.add('drag');el.setPointerCapture(id);update(e);
  });
  el.addEventListener('pointermove',update);
  for(const name of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(name,e=>{if(e.pointerId===id)reset()});
  window.addEventListener('blur',reset);
  window.addEventListener('resize',reset);
  return reset;
}
