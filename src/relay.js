// Pure simulation: one angular step is 15 degrees. Direction keys are screen-relative.
const Relay = (() => {
  const N=24, TAU=Math.PI*2, radius=[18,14,10], theta=TAU/N;
  const zones=[
    {floor:'09',name:'電脳夜市',goal:24,limit:105,
     cuts:[[8,17],[3,13,21],[7,15]],bridges:[[0,3,6,8,9,12,15,17,18,21],[1,3,4,7,10,13,16,19,21,22]],enemies:[32,43,60]},
    {floor:'27',name:'雨水庭園',goal:32,limit:110,
     cuts:[[5,14,20],[2,9,17,22],[6,12,19]],bridges:[[0,2,4,6,8,10,13,15,17,19,21,23],[0,3,5,7,9,11,13,16,18,20,22]],enemies:[30,43,57,65]},
    {floor:'99',name:'天頂変電所',goal:40,limit:120,
     cuts:[[4,10,16,22],[1,7,13,19],[3,9,15,21]],bridges:[[0,2,4,5,7,10,11,13,16,17,19,22],[1,3,4,6,8,10,12,14,15,17,19,21,22]],enemies:[31,42,58,53,67]}
  ];
  const reverse={left:'right',right:'left',up:'down',down:'up'};
  const wrap=i=>(i+N)%N;
  function build(stage) {
    const z=zones[stage];
    const nodes=Array.from({length:72},(_,id)=>{
      const i=id%N,row=Math.floor(id/N),a=i*theta,r=radius[row];
      const exits={};
      if(!z.cuts[row].includes(i)) exits.right=row*N+wrap(i+1);
      if(!z.cuts[row].includes(wrap(i-1))) exits.left=row*N+wrap(i-1);
      if(z.bridges[row]?.includes(i)) exits.up=id+N;
      if(z.bridges[row-1]?.includes(i)) exits.down=id-N;
      return {id,i,row,a,r,x:Math.sin(a)*r,z:Math.cos(a)*r,exits,
        gold: [4,19,35,53,64].includes(id),has:id!==0};
    });
    for(const n of nodes){
      const dist=n.dist=Array(nodes.length).fill(1000);
      dist[n.id]=0;
      const queue=[n.id];
      for(let head=0;head<queue.length;head++){
        const id=queue[head];
        for(const e of Object.values(nodes[id].exits)){
          if(dist[e]>dist[id]+1){dist[e]=dist[id]+1;queue.push(e)}
        }
      }
    }
    return nodes;
  }
  function setPosition(m,nodes){
    const a=nodes[m.from],b=nodes[m.to],t=m.t;
    let d=b.i-a.i;if(d>1)d-=N;if(d<-1)d+=N;
    m.a=(a.i+t*d)*theta;m.r=a.r+(b.r-a.r)*t;
    m.x=Math.sin(m.a)*m.r;m.z=Math.cos(m.a)*m.r;
  }
  function make(stage=0,score=0,hp=3,emit=()=>{}){
    const z=zones[stage], nodes=build(stage);
    function actor(id){const m={from:id,to:id,t:0,dir:null};setPosition(m,nodes);return m}
    const p=actor(0);
    const foes=z.enemies.map((id,index)=>({...actor(id),index,spawn:id,wait:0,steps:0,marked:false}));
    const s={stage,zone:z,nodes,p,foes,score,hp,started:false,ended:false,clock:0,time:z.limit,
      pending:null,side:'right',trail:[],cargo:[],sum:0,banked:0,power:0,shield:0,
      fuse:0,fullFuse:0,totalKills:0,loops:0,bestChain:0,
      get mult(){return Math.min(4,1+Math.floor(s.cargo.length/5))},
      get value(){return s.sum*s.mult},
      get ready(){return s.cargo.length>0}};
    function send(type,data={}){emit(type,data,s)}
    function loseCargo(){
      for(const id of s.cargo)nodes[id].has=true;
      reset();
    }
    function reset(){
      s.trail=[];s.cargo=[];s.sum=0;s.fuse=0;
      foes.forEach(m=>m.marked=false);
    }
    function finish(result){
      if(s.ended)return;
      s.ended=result;
      if(result==='clear')s.score+=Math.ceil(s.time)*10+s.hp*300;
      send('end',{result});
    }
    function kill(m){
      s.totalKills++;s.score+=300;
      send('kill',{x:m.x,z:m.z});
      m.wait=4.8;
      m.marked=false;
    }
    function bank(loop=false){
      if(!s.started||s.ended||!s.ready)return;
      const amount=s.value*(loop?2:1),count=s.cargo.length,trail=s.trail.slice();
      s.score+=amount;s.banked+=count;
      s.bestChain=Math.max(s.bestChain,count);
      if(loop)s.loops++;
      const blast=loop?5.8:count>=5?3.4:1.65;
      for(const m of foes)if(m.wait<=0&&(m.marked||distance(m,p)<blast||touches(m)))kill(m);
      if(count>=5||loop)s.power=Math.max(s.power,loop?4:Math.min(3,1.4+count*.075));
      reset();
      send('bank',{amount,count,loop,trail});
      if(s.banked>=z.goal)finish('clear');
    }
    function arrive(){
      const node=nodes[p.from],id=node.id,thread=s.trail;
      // Retracing an edge unwinds it. A genuine loop takes at least four edges.
      const back=thread.length>=2&&thread.at(-2)===id;
      const start=thread.lastIndexOf(id), loop=!back&&start>=0&&thread.length-start>=4;
      if(node.has){
        node.has=false;s.cargo.push(id);s.sum+=100+node.row*50+(node.gold?150:0);
        if(node.gold)s.power=Math.max(s.power,3.8);
        send('pickup',{node,count:s.cargo.length});
      }
      if(s.ready&&thread.at(-1)!==id){
        if(back)thread.pop();else thread.push(id);
        if(loop)bank(true);
      }
    }
    function move(m,dir){
      const to=nodes[m.from].exits[dir];
      if(to==null)return false;
      m.dir=dir;m.to=to;
      if(m===p&&(dir==='up'||dir==='down'))send('bridge');
      return true;
    }
    function choose(){
      const e=nodes[p.from].exits;
      if(s.pending){
        const wanted=s.pending;
        if(move(p,wanted)){s.pending=null;return}
        if(wanted==='left'||wanted==='right')s.pending=null;
        if((wanted==='up'&&nodes[p.from].row===2)||(wanted==='down'&&nodes[p.from].row===0))s.pending=null;
      }
      if(move(p,s.side))return;
      const across=e.up!=null?'up':'down';
      if(across!==reverse[p.dir]&&move(p,across))return;
      s.side=reverse[s.side];
      if(!move(p,s.side))move(p,across);
    }
    function direction(dir){
      if(s.ended||!reverse[dir])return;
      const lateral=dir==='left'||dir==='right';
      if(lateral)s.side=dir;
      if(!s.started){s.started=true;send('go')}
      if(p.from===p.to){s.pending=dir;choose();return}
      if(reverse[p.dir]===dir){
        [p.from,p.to]=[p.to,p.from];p.t=1-p.t;p.dir=dir;s.pending=null;
        return;
      }
      s.pending=dir===p.dir?null:dir;
    }
    function pursue(m){
      const n=nodes[m.from],i=m.index;
      let target=p.to;
      if(i%3===1){
        for(let k=0;k<3;k++)target=nodes[target].exits[s.side]??target;
      }else if(i%3===2&&s.trail.length>2)target=s.trail[1];
      const ways=Object.keys(n.exits);
      const choices=ways.filter(d=>d!==reverse[m.dir]||ways.length===1);
      const bias=d=>{
        const v=n.exits[d],w=nodes[v].dist[target];
        const occupied=foes.some(a=>a!==m&&!a.wait&&a.to===v);
        return w+(occupied?3:0)+((v*19+m.steps*11+i*3)%13)/15;
      };
      choices.sort((a,b)=>bias(a)-bias(b));
      move(m,choices[0]);m.steps++;
    }
    function advance(m,dt,speed,decide){
      if(m.to===m.from)decide(m);
      const step=nodes[m.to].row===nodes[m.from].row?m.r*theta:4;
      m.t+=dt*speed/step;
      if(m.t>=1){
        m.t-=1;m.from=m.to;
        if(m===p)arrive();
        decide(m);
      }
      setPosition(m,nodes);
    }
    function distance(a,b){return Math.hypot(a.x-b.x,a.z-b.z)}
    function touches(m){
      if(!s.ready)return false;
      const a=s.trail;
      for(let i=0;i<a.length;i++){
        const n=nodes[a[i]],q=i===a.length-1?p:nodes[a[i+1]];
        const x=q.x-n.x,y=q.z-n.z;
        const t=Math.min(1,Math.max(0,((m.x-n.x)*x+(m.z-n.z)*y)/(x*x+y*y||1)));
        if(Math.hypot(n.x+x*t-m.x,n.z+y*t-m.z)<.78)return true;
      }
      return false;
    }
    function tick(dt){
      if(!s.started||s.ended)return;
      s.time=Math.max(0,s.time-dt);s.clock+=dt;
      if(s.time===0)return finish('time');
      s.shield=Math.max(0,s.shield-dt);s.power=Math.max(0,s.power-dt);
      advance(p,dt,8.6,choose);
      if(s.ended)return;
      for(const m of foes){
        if(m.wait>0){
          m.wait=Math.max(0,m.wait-dt);
          if(!m.wait){
            const id=nodes[m.spawn].dist[p.to]<4?48+wrap(nodes[p.to].i+9):m.spawn;
            Object.assign(m,actor(id));
          }
          continue;
        }
        advance(m,dt,(3.3+stage*.55+m.index*.14+Math.min(s.cargo.length,16)*.089)*(m.marked?.58:1),pursue);
        if(distance(m,p)<1.13){
          if(s.power>0){kill(m);continue}
          if(s.shield===0){
            s.hp--;s.shield=3;const count=s.cargo.length;loseCargo();
            send('hit',{count,index:m.index});
            if(!s.hp)return finish('lost');
            continue;
          }
        }
        if(touches(m)&&s.shield===0){
          m.marked=true;
          if(s.fuse<=0){s.fullFuse=s.fuse=Math.max(1.5,3.35-stage*.33-s.cargo.length*.052);send('warn')}
        }
      }
      if(s.fuse>0){
        if(!foes.some(m=>m.marked)){s.fuse=0;return}
        s.fuse-=dt;
        if(s.fuse<=0){
          const count=s.cargo.length;loseCargo();send('cut',{count});
        }
      }
    }
    return Object.assign(s,{direction,tick,bank});
  }
  return {N,theta,make,zones};
})();
