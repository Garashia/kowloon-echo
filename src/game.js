(() => {
'use strict';
const $=id=>document.getElementById(id), app=$('app'),audio=createSound(),map=$('map').getContext('2d');
const padKeys=[...document.querySelectorAll('[data-dir]')];
const digits=(v,n=6)=>(''+v).padStart(n,'0'), storeKey='kowloon-echo-hi-v1';
const icons=(id,icon)=>$(id).querySelector('use').setAttribute('href','#'+icon);
const text=(el,val)=>{if(el.textContent!==String(val))el.textContent=val};
let view=null,game=null,mode='menu',muted=true,hi=0,closeAction,noticeTimer,last=0,anim=0,loading=false,stamp=0,emptySeconds=0,helper=false;
try{hi=Math.max(0,parseInt(localStorage.getItem(storeKey))||0)}catch{}
$('high').textContent=digits(hi);
for(let i=0;i<32;i++){
  const s=document.createElement('i'),z=Math.random()*3+1;
  s.style.cssText='width:'+z+'px;height:'+z*2.3+'px;left:'+Math.random()*100+'%;top:'+Math.random()*132+'%;animation-delay:-'+Math.random()*10+'s;animation-duration:'+(Math.random()*5+4)+'s';
  $('embers').append(s);
}
function mute(){
  muted=!muted;audio.enable(!muted);
  $('audio').classList.toggle('on',!muted);icons('audio',muted?'mute':'sound');
  $('audio').setAttribute('aria-label',muted?'音をオンにする':'消音にする');
}
$('audio').onclick=mute;
const root=document.documentElement,full=$('full');
full.hidden=!document.fullscreenEnabled&&!document.webkitFullscreenEnabled;
full.onclick=async()=>{
  try{
    if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
    else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root);
  }catch{full.hidden=true}
};
for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,()=>{
  const big=document.fullscreenElement||document.webkitFullscreenElement;
  icons('full',big?'shrink':'expand');full.setAttribute('aria-label',big?'全画面を終了':'全画面表示');
});
function screen(name){
  mode=name;app.dataset.mode=name;
  $('gameHUD').hidden=name!=='game';$('pauseBtn').hidden=name!=='game';
  $('utility').hidden=!['menu','game'].includes(name);$('overlay').hidden=true;
  closeAction=null;
}
function dialog(kicker,title,copy,opts,closer){
  document.querySelector('.kicker').textContent=kicker;
  $('heading').textContent=title;$('details').innerHTML=copy;
  const options=$('options');options.replaceChildren();
  opts.forEach(([label,small,handler],i)=>{
    const el=document.createElement('button');el.className='action'+(i?'':' primary');
    el.innerHTML=label+'<small>'+small+'</small>';
    el.onclick=()=>{audio.fx('menu');handler()};
    options.append(el);
  });
  $('overlay').hidden=false;closeAction=closer;$('close').hidden=!closer;
  document.querySelector('.dialog').scrollTop=0;
}
$('close').onclick=()=>{audio.fx('menu');closeAction?.()};
function hideDialog(){$('overlay').hidden=true;closeAction=null}
function manual(){
  const paused=mode==='pause',back=paused?pause:hideDialog;
  audio.fx('menu');
  dialog('FIELD GUIDE　/　09 — 99F','遊び方',
    '<p>配達人リンと停電した城砦を走り、全3フロアに光を取り戻そう。</p>'+
    '<ol><li><b>左右で走る、上下で橋を渡る</b>方向ボタンかスワイプで走り続ける。↑で内側、↓で外側へ。橋の手前でも予約できる。</li>'+
    '<li><b>光を拾って「放電」する</b>放電で光と得点が確定。左上の目標数を送電すると次の階へ。5個ごとに倍率が上がる（最大4倍）。</li>'+
    '<li><b>敵が電線に触れたら反撃！</b>断線前に放電すると、電線に触れた敵を倒せる。遅れると手持ちの光を失い、直接ぶつかると体力も減る。</li>'+
    '<li><b>道をつないで輪を閉じる</b>一周して自分の電線に戻ると2倍で自動放電。金の光、5連以上の放電、輪の完成で一時的に敵を体当たりで倒せる。</li></ol>'+
    '<p class="keys">PC操作　矢印 / WASD で移動　スペースで放電　Esc で一時停止</p>',
    paused?[['一時停止に戻る','BACK',pause]]:[['ゲーム開始','START',()=>begin()]],back);
}
function menu(){
  cancelAnimationFrame(anim);screen('menu');audio.tension(0);audio.mode('menu');
  $('high').textContent=digits(hi);
}
function pause(){
  if(!game||game.ended||loading)return;
  screen('pause');cancelAnimationFrame(anim);audio.mode('pause');
  dialog('PAUSED　/　'+game.zone.floor+'F','一時停止',
    '<p>'+game.zone.name+'　　送電 '+game.banked+' / '+game.zone.goal+'　　手持ち '+game.cargo.length+'</p>',
    [['再開','RESUME',resume],['遊び方','HOW TO PLAY',manual],['タイトルへ','QUIT',menu]],resume);
}
function resume(){
  screen('game');audio.mode('game');last=performance.now();cancelAnimationFrame(anim);anim=requestAnimationFrame(frame);
}
$('pauseBtn').onclick=pause;
function finish(result){
  const s=game,clear=result==='clear',final=clear&&s.stage===2;
  const tag=final?'ALL CLEAR':clear?'FLOOR CLEAR':'GAME OVER';
  const title=final?'全棟、点灯。':clear?s.zone.name+'、復旧':result==='time'?'時間切れ':'通信途絶';
  const story=['屋台の灯が戻った。換気塔から、上の階の呼び声がする。','雨を集めるポンプが回りだした。あとは、天頂の変電所だけ。','窓がひとつ、またひとつ。リンの足元で、九龍の夜が目を覚ました。'];
  const next=Relay.zones[s.stage+1],record=s.score>hi;
  if(record){hi=s.score;try{localStorage.setItem(storeKey,hi)}catch{}}
  screen('result');audio.mode(final?'finish':clear?'clear':'lost');
  const copy='<div class="result">SCORE <b>'+digits(s.score)+'</b></div>'+
    (record?'<p class="record">NEW BEST　/　最高記録</p>':'')+
    '<p>送電 '+s.banked+' / '+s.zone.goal+'　　最大 '+s.bestChain+' 連　　撃破 '+s.totalKills+' 体</p>'+
    (clear?'<p>残り時間・体力ボーナス　+'+(Math.ceil(s.time)*10+s.hp*300)+'</p><p class="story">'+story[s.stage]+'</p>':
     '<p class="story">5個以上まとめて放電すると、少しの間だけ体当たりで敵を倒せる。赤い敵が近づいたら狙ってみよう。</p>')+
    (clear&&!final?'<p class="next">次の目的地　'+next.floor+'F　'+next.name+'</p>':'');
  const action=clear&&!final?['次の階へ','NEXT FLOOR',()=>begin(s.stage+1,s.score,Math.min(3,s.hp+1))]:['もう一度','RETRY',()=>begin()];
  dialog(tag+'　/　'+s.zone.floor+'F',title,copy,[action,['タイトルへ','TITLE',menu]]);
}
async function begin(stage=0,score=0,hp=3){
  if(loading)return;
  cancelAnimationFrame(anim);loading=true;hideDialog();$('loading').hidden=false;
  audio.fx('menu');await new Promise(f=>requestAnimationFrame(()=>requestAnimationFrame(f)));
  try{
    if(!view){
      const canvas=$('world');
      const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
      view=gl?createView(canvas):createLiteView(canvas);
      if(view.loaded)await view.loaded;
    }
    game=Relay.make(stage,score,hp,onEvent);view.init(game);
    screen('game');$('floor').textContent=game.zone.floor+'F';$('place').textContent=game.zone.name;
    $('goal').textContent='/ '+game.zone.goal;
    $('notice').className='';$('prompt').hidden=false;stamp=0;emptySeconds=0;helper=false;
    $('flash').getAnimations().forEach(a=>a.cancel());
    audio.tension(0);audio.mode('game');paint(true);
    last=performance.now();anim=requestAnimationFrame(frame);
  }catch(e){
    console.error(e);screen('menu');
    dialog('DISPLAY ERROR','起動できませんでした','<p>通信環境を確認して、ページを再読み込みしてください。</p>',[['再読み込み','RELOAD',()=>location.reload()]],hideDialog);
  }finally{loading=false;$('loading').hidden=true}
}
$('start').onclick=()=>begin();$('manual').onclick=manual;
function notify(str,color='white',time=1450){
  const n=$('notice');clearTimeout(noticeTimer);n.textContent=str;n.style.color=color;
  n.className='';void n.offsetWidth;n.className='anim';noticeTimer=setTimeout(()=>n.className='',time);
}
function flash(color){
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const f=$('flash');f.style.background='radial-gradient(ellipse,transparent 30%,'+color+')';
  f.animate([{opacity:.76},{opacity:0}],{duration:400,easing:'ease-out'});
}
function onEvent(type,d,s){
  view.effect(type,d);
  switch(type){
    case 'go':$('prompt').hidden=true;break;
    case 'pickup':
      emptySeconds=0;
      if(d.node.gold){audio.fx('power');notify('無敵　/　体当たり可能','#ffdd75')}
      else{audio.fx('pickup',d.count);
        if(d.count===5&&s.banked===0)notify('5連達成　放電で無敵！','#83fff5');
        else if(s.banked+d.count===s.zone.goal)notify('放電でフロア復旧！','#83fff5');
      }
      break;
    case 'kill':audio.fx('kill');break;
    case 'bridge':audio.fx('jump');break;
    case 'warn':audio.fx('warn');break;
    case 'bank':audio.fx('bank');flash(d.loop?'#ffb226':'#12a6c1');
      notify((d.loop?'閉回路 ×2　':d.count+' 連送電　')+'+'+d.amount,d.loop?'#ffde73':'#acfff8');break;
    case 'cut':audio.fx('hit');flash('#ff1b18');notify('断線　手持ち −'+d.count,'#ff8673');break;
    case 'hit':audio.fx('hit');flash('#ff1b18');notify('被弾　体力 −1','#ff8978');break;
    case 'end':finish(d.result);break;
  }
}
function mapPaint(){
  const s=game,m=map;
  m.setTransform(1,0,0,1,168,168);m.clearRect(-168,-168,336,336);m.rotate(s.p.a);m.scale(7.9,7.9);
  function line(a,b,c,w){
    m.beginPath();m.strokeStyle=c;m.lineWidth=w;m.moveTo(a.x,a.z);m.lineTo(b.x,b.z);m.stroke();
  }
  function dot(a,c,r){
    m.beginPath();m.fillStyle=c;m.arc(a.x,a.z,r,0,Math.PI*2);m.fill();
  }
  for(const n of s.nodes){
    for(const d of ['right','up'])if(n.exits[d]!=null)line(n,s.nodes[n.exits[d]],'#496c7b',.64);
  }
  const a=s.trail;
  a.forEach((id,i)=>line(s.nodes[id],i===a.length-1?s.p:s.nodes[a[i+1]],s.fuse?'#ff3b28':'#9ffff3',.8));
  for(const n of s.nodes)if(n.has)dot(n,n.gold?'#ffcc30':'#8ce7ee',n.gold?.85:.44);
  for(const e of s.foes)if(e.wait<=0){dot(e,'#421423',1.59);dot(e,'#ff4938',1.22)}
  dot(s.p,'#062d30',1.85);dot(s.p,'#f8fffc',1.39);
  m.rotate(-s.p.a);m.setTransform(1,0,0,1,0,0);
}
const hpBars=document.querySelectorAll('.hp i'),arrows=document.querySelectorAll('.approach');
function paint(force=false){
  const s=game,p=s.p,sec=Math.ceil(s.time),quota=s.zone.goal,n=s.cargo.length;
  text($('clock'),digits(Math.floor(sec/60),2)+':'+digits(sec%60,2));
  $('timer').classList.toggle('low',sec<=15);
  text($('progress'),s.banked);text($('unbanked'),n?'+'+n:'');
  $('carry').style.width=Math.min(100,(s.banked+n)/quota*100)+'%';
  $('done').style.width=Math.min(100,s.banked/quota*100)+'%';
  hpBars.forEach((e,i)=>e.classList.toggle('empty',i>=s.hp));
  text($('points'),digits(s.score));text($('bank').querySelector('strong'),'+'+s.value);
  $('bank').classList.toggle('empty',!n);$('bank').classList.toggle('danger',!!s.fuse);
  $('combo').classList.toggle('ready',n>=5);
  text($('combo').querySelector('span'),n);text($('combo').querySelector('b'),'×'+s.mult);
  $('hazard').hidden=!s.fuse;
  if(s.fuse){
    text($('hazard').querySelector('strong'),s.fuse.toFixed(1));
    $('hazard').querySelector('i').style.width=(s.fuse/s.fullFuse*100)+'%';
  }
  $('buff').hidden=!s.shield&&!s.power;
  if(s.shield||s.power){
    text($('buff').querySelector('b'),s.power?'無敵　/　体当たり':'シールド');
    $('buff').querySelector('i').style.width=(s.power?s.power/4:s.shield/3)*100+'%';
  }
  for(const k of padKeys)k.classList.toggle('active',k.dataset.dir===(s.pending||p.dir));
  let left=0,right=0;
  if(!s.power&&!s.shield&&s.started)for(const e of s.foes){
    if(e.wait||Math.abs(e.r-p.r)>2.8)continue;
    const dx=Math.sin(e.a-p.a)*p.r;
    if(Math.hypot(e.x-p.x,e.z-p.z)<8.2){
      if(dx<0)left=1;else right=1;
    }
  }
  arrows[0].hidden=!left;arrows[1].hidden=!right;
  if(force||s.clock-stamp>.04){mapPaint();stamp=s.clock}
  audio.tension(s.fuse?1:Math.min(1,n/15));
}
function frame(now){
  if(mode!=='game')return;
  const elapsed=Math.max(0,(now-last)/1000),dt=Math.min(.12,elapsed);
  last=now;
  if(game.started){
    let remain=dt;
    while(remain>0&&!game.ended){const d=Math.min(1/90,remain);game.tick(d);remain-=d}
    emptySeconds+=dt;
    if(!helper&&emptySeconds>3.8){notify('↑ ↓ で別の回廊へ');helper=true}
  }
  if(mode!=='game')return;
  paint();view.draw(dt);view.measure(elapsed);
  anim=requestAnimationFrame(frame);
}
function dir(d){if(mode==='game'&&!loading)game.direction(d)}
function discharge(){
  if(mode!=='game'||loading||!game.started)return;
  if(!game.ready){notify('光を拾うと放電できる');return}
  game.bank();
}
for(const button of padKeys){
  button.addEventListener('pointerdown',e=>{e.preventDefault();dir(button.dataset.dir)});
  button.onclick=e=>{if(e.detail===0)dir(button.dataset.dir)};
}
$('bank').addEventListener('pointerdown',e=>{e.preventDefault();discharge()});
$('bank').onclick=e=>{if(e.detail===0)discharge()};
let touch;
$('world').addEventListener('pointerdown',e=>{
  if(mode!=='game')return;
  touch={x:e.clientX,y:e.clientY,id:e.pointerId};
  $('world').setPointerCapture(e.pointerId);
});
function swipe(e){
  if(!touch||e.pointerId!==touch.id)return;
  const x=e.clientX-touch.x,y=e.clientY-touch.y;
  if(Math.hypot(x,y)>22){
    dir(Math.abs(x)>Math.abs(y)?x>0?'right':'left':y>0?'down':'up');touch=null;
  }
}
$('world').addEventListener('pointermove',swipe);
$('world').addEventListener('pointerup',e=>{swipe(e);touch=null});
$('world').addEventListener('pointercancel',()=>touch=null);
const dirs={ArrowRight:'right',KeyD:'right',ArrowLeft:'left',KeyA:'left',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down'};
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||loading)return;
  if(e.code==='Escape'||e.code==='KeyP'){
    e.preventDefault();
    if(!$('overlay').hidden)closeAction?.();
    else if(mode==='game')pause();
    return;
  }
  if(!$('overlay').hidden)return;
  if(e.code==='KeyM'){mute();return}
  if(mode==='game'){
    if(dirs[e.code]){e.preventDefault();dir(dirs[e.code])}
    if(e.code==='Space'){e.preventDefault();discharge()}
  }else if(mode==='menu'&&e.code==='Enter'&&document.activeElement===document.body)begin();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='game')pause()});
document.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('resize',()=>{if(view){view.resize();if(mode!=='menu')view.draw(0)}});
$('world').addEventListener('webglcontextlost',e=>{e.preventDefault();if(mode==='game')pause()});
})();
