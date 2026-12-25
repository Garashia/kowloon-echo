// The floor rotates under the player. Keep the controls aligned with the bottom
// of the map, even when the camera is easing into a turn.
function drawRadar(canvas,s,threat,expanded=false) {
  const g=canvas.getContext('2d'), {nodes,p,foes}=s, half=canvas.width/2;
  const scale=half/21.2, tau=Math.PI*2, ink='#041018';
  const direction={up:0,down:Math.PI,left:-Math.PI/2,right:Math.PI/2};
  function marker(x,y,r,fill,border,lineWidth){
    g.beginPath();g.arc(x,y,r,0,tau);
    if(fill){g.fillStyle=fill;g.fill()}
    if(border){g.strokeStyle=border;g.lineWidth=lineWidth;g.stroke()}
  }
  function stroke(c,width){
    g.strokeStyle=c;g.lineWidth=width;g.stroke();
  }
  function diamond(n,r){
    g.moveTo(n.x,n.z-r);g.lineTo(n.x+r,n.z);
    g.lineTo(n.x,n.z+r);g.lineTo(n.x-r,n.z);g.closePath();
  }
  g.save();
  g.setTransform(scale,0,0,scale,half,half);
  g.clearRect(-22,-22,44,44);g.lineJoin='round';g.lineCap='round';
  marker(0,0,21,'#04121bee','#57798a',expanded?.08:.18);
  g.rotate(p.a);
  // Draw only traversable edges. Breaks in a ring are deliberately left open.
  g.beginPath();
  for(const n of nodes){
    if(n.exits.right!=null){
      const a=Math.PI/2-n.a;
      g.moveTo(n.x,n.z);g.arc(0,0,n.r,a,a-tau/24,true);
    }
    if(n.exits.up!=null){
      const b=nodes[n.exits.up];g.moveTo(n.x,n.z);g.lineTo(b.x,b.z);
    }
  }
  stroke('#2a4a5d',expanded?1.15:.95);stroke('#608093',expanded?.48:.5);
  // The current wire and its anchor occupy the exact same graph as the avatar.
  if(s.trail.length){
    const start=nodes[s.trail[0]],warn=s.fuse>0;
    g.beginPath();g.moveTo(start.x,start.z);
    for(let i=1;i<s.trail.length;i++){
      const n=nodes[s.trail[i]];g.lineTo(n.x,n.z);
    }
    g.lineTo(p.x,p.z);
    stroke(warn?'#832734':'#05787f',expanded?1.32:1.58);
    stroke(warn?'#ff905e':'#65fff4',expanded?.54:.9);
    marker(start.x,start.z,expanded?.51:.77,ink,warn?'#ff875a':'#7bfff7',.3);
  }
  g.beginPath();
  for(const n of nodes)if(n.has&&!n.gold)diamond(n,expanded?.43:.65);
  g.fillStyle='#83f9f6';g.fill();
  g.beginPath();
  for(const n of nodes)if(n.has&&n.gold)diamond(n,expanded?.76:1.07);
  stroke('#422610',expanded?.22:.45);g.fillStyle='#ffcd37';g.fill();

  for(const e of foes){
    if(e.wait>0)continue;
    const danger=threat?.index===e.index;
    g.save();g.translate(e.x,e.z);g.rotate((direction[e.dir]||0)-e.a);
    if(expanded)g.scale(.68,.68);
    if(danger){
      const wave=Math.sin(s.clock*10);
      marker(0,0,2.58+.2*wave,'#ff183656','#ff6352',.38);
    }
    if(e.marked)marker(0,0,2.04,null,'#ffb347',.44);
    if(e.dir){
      g.beginPath();g.moveTo(-.92,-1.17);g.lineTo(0,-2.5);g.lineTo(.92,-1.17);
      g.closePath();stroke(ink,.57);
      g.fillStyle=e.marked?'#ffb347':'#ff9688';g.fill();
    }
    marker(0,0,1.68,ink);
    marker(0,0,1.3,'#ff322e',e.marked?'#ffda7a':'#ffb1a7',.27);
    if(danger&&expanded){
      g.rotate(e.a-p.a-(direction[e.dir]||0));
      g.fillStyle='white';g.textAlign='center';g.textBaseline='middle';
      g.font='900 2.35px sans-serif';g.fillText('!',0,.15);
    }
    g.restore();
  }
  g.rotate(-p.a);
  if(expanded){
    g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffffff';
    g.font='bold 1.75px sans-serif';g.fillText('自分',0,4.9);
    g.beginPath();g.moveTo(0,6.1);g.lineTo(0,p.r-1.65);
    g.setLineDash([.4,.44]);stroke('#c6f8ff',.15);g.setLineDash([]);
  }
  g.translate(0,p.r);g.rotate(direction[p.dir]||0);
  if(expanded)g.scale(.67,.67);
  if(s.power||s.shield)marker(0,0,2.38,null,s.power?'#ffda63':'#84f9ff',.36);
  // A solid white dart stays recognisable even at a 100 CSS pixel diameter.
  g.beginPath();g.moveTo(0,-2.34);g.lineTo(1.87,1.65);
  g.lineTo(0,1.06);g.lineTo(-1.87,1.65);g.closePath();
  stroke(ink,.91);g.fillStyle='white';g.fill();
  g.restore();
}
