(() => {
'use strict';
const $=id=>document.getElementById(id), app=$('app'),audio=createSound();
const padKeys=[...document.querySelectorAll('[data-dir]')];
const digits=(v,n=6)=>(''+v).padStart(n,'0'), storeKey='kowloon-echo-hi-v1';
const icons=(id,icon)=>$(id).querySelector('use').setAttribute('href','#'+icon);
const text=(el,val)=>{if(el.textContent!==String(val))el.textContent=val};
let view=null,game=null,mode='menu',muted=true,hi=0,closeAction,last=0,anim=0,loading=false,stamp=0;
try{hi=Math.max(0,parseInt(localStorage.getItem(storeKey))||0)}catch{}
$('high').textContent=digits(hi);
for(let i=0;i<32;i++){
  const s=document.createElement('i'),z=Math.random()*3+1;
  s.style.cssText='width:'+z+'px;height:'+z*2.3+'px;left:'+Math.random()*100+'%;top:'+Math.random()*132+'%;animation-delay:-'+Math.random()*10+'s;animation-duration:'+(Math.random()*5+4)+'s';
  $('embers').append(s);
}
const prefs='kowloon-echo-settings-12';
let control='stick',assist=true,learn=true;
try{
  const saved=JSON.parse(localStorage.getItem(prefs)||'{}');
  if(saved.control==='pad')control='pad';
  assist=saved.assist!==false;learn=saved.learn!==false;
}catch{}
function savePrefs(){
  app.dataset.control=control;
  try{localStorage.setItem(prefs,JSON.stringify({control,assist,learn}))}catch{}
}
app.dataset.control=control;
const mark=createMarkers($('markers')),resetStick=attachStick($('stick'),dir);
let predictor,threat=null,reviewAt=0,hold=false,tip=null,pace=1,runTime=0,quiet=0;
const arrows={left:'←',right:'→',up:'↑',down:'↓'};
const inputs=[...padKeys,...document.querySelectorAll('[data-axis]')];
const hpBars=document.querySelectorAll('.hp i');
function settings(){
  const back=mode==='pause'?pause:hideDialog;
  dialog('CONTROLS','設定',
    '<b>移動の操作方法</b><div class="modes"><button id="pickStick">スティック</button><button id="pickPad">十字ボタン</button></div>'+
    '<p class="footnote" id="controlHelp"></p>'+
    '<button class="setting" id="assist">危険なときにスローにする<em></em></button>'+
    '<p class="footnote">衝突や断線の前に動きと時計を遅くします。警告は常に表示します。</p>'+
    '<button class="setting" id="teach">最初の光で時間を止める<em></em></button>'+
    '<p class="footnote">9階で光を1個拾うと、次の操作まで待ちます。1回で自動的にオフになります。</p>',
    [['戻る','BACK',back]],back);
  function sync(){
    for(const [id,on] of [['pickStick',control==='stick'],['pickPad',control==='pad'],['assist',assist],['teach',learn]]){
      $(id).setAttribute('aria-pressed',String(on));
      if($(id).querySelector('em'))$(id).querySelector('em').textContent=on?'ON':'OFF';
    }
    text($('controlHelp'),(control==='stick'?'左下のつまみを倒す':'左下の矢印を押す')+'とその方向へ走ります。指を離しても走り続けます。スワイプでも操作できます。');
  }
  for(const [id,choice] of [['pickStick','stick'],['pickPad','pad']]){
    $(id).onclick=()=>{control=choice;resetStick();sync();savePrefs();audio.fx('menu')};
  }
  $('assist').onclick=()=>{assist=!assist;sync();savePrefs()};
  $('teach').onclick=()=>{learn=!learn;if(!learn)hold=false;sync();savePrefs()};
  sync();
}
$('settings').onclick=settings;
function mapOpen(){
  if(mode!=='game'||loading||game.ended)return;
  const s=game;
  screen('map');cancelAnimationFrame(anim);audio.mode('pause');
  const enemyCount=s.foes.filter(m=>!m.wait).length;
  const pos=({r})=>r>16?'外周':r>12?'中周':'内周';
  dialog('MAP  /  PAUSED','全体マップ',
    '<div class="mapKey"><i>▲ 自分</i><i style="color:#ff877b">● 敵 '+enemyCount+'体</i><i style="color:#65fff1">◆ 光</i><i style="color:#ffd76f">◆ 無敵</i></div>'+
    '<canvas id="bigMap" width="900" height="900" aria-label="回廊全体の位置関係"></canvas>'+
    '<p class="mapline">'+s.zone.floor+'F '+(s.p.dir==='up'||s.p.dir==='down'?'橋の上':pos(s.p))+'　送電済み '+s.banked+'/'+s.zone.goal+'　手持ち '+s.cargo.length+'個</p>'+
    '<p class="mapline">手前が自分。赤い突起は敵の進む向き。<br>↑ で内側、↓ で外側の橋へ。</p>',
    [['ゲームに戻る','RESUME',resume]],resume);
  drawRadar($('bigMap'),s,threat,true);
}
$('mapBtn').onclick=mapOpen;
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
  resetStick();mode=name;app.dataset.mode=name;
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
    '<p>配達人リンと停電した城砦を走り、全3フロアに光を取り戻そう。右上の地図を押すと、時間を止めて敵の位置を確認できる。</p>'+
    '<ol><li><b>左右で走る、上下で橋を渡る</b>左下の'+(control==='stick'?'スティックを倒す':'十字ボタンを押す')+'と、指を離しても走り続ける。↑で内側、↓で外側へ。橋の手前でも予約できる。操作方法は「設定」で変更できる。</li>'+
    '<li><b>光を拾って「放電」する</b>放電で光と得点が確定。左上の目標数を送電すると次の階へ。5個ごとに倍率が上がる（最大4倍）。</li>'+
    '<li><b>敵が電線に触れたら反撃！</b>断線前に放電すると、電線に触れた敵を倒せる。遅れると手持ちの光を失い、直接ぶつかると体力も減る。</li>'+
    '<li><b>道をつないで輪を閉じる</b>一周して自分の電線に戻ると2倍で自動放電。金の光、5連以上の放電、輪の完成で一時的に敵を体当たりで倒せる。</li></ol>'+
    '<p class="keys">PC操作　矢印 / WASD で移動　スペースで放電　Q で地図　Esc で一時停止</p>',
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
    [['再開','RESUME',resume],['設定','SETTINGS',settings],['遊び方','HOW TO PLAY',manual],['タイトルへ','QUIT',menu]],resume);
}
function resume(){
  screen('game');paint(true);audio.mode('game');last=performance.now();cancelAnimationFrame(anim);anim=requestAnimationFrame(frame);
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
    predictor=createPrediction(game);threat=null;reviewAt=0;hold=false;tip=null;stamp=0;quiet=0;runTime=0;pace=1;
    $('flash').getAnimations().forEach(a=>a.cancel());
    audio.tension(0);audio.mode('game');paint(true);
    last=performance.now();anim=requestAnimationFrame(frame);
  }catch(e){
    console.error(e);screen('menu');
    dialog('DISPLAY ERROR','起動できませんでした','<p>通信環境を確認して、ページを再読み込みしてください。</p>',[['再読み込み','RELOAD',()=>location.reload()]],hideDialog);
  }finally{loading=false;$('loading').hidden=true}
}
$('start').onclick=()=>begin();$('manual').onclick=manual;
function note(title,description,tone='',duration=1.65){
  tip={title,description,tone,until:runTime+duration};
}
function flash(color){
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const f=$('flash');f.style.background='radial-gradient(ellipse,transparent 48%,'+color+')';
  f.animate([{opacity:.72},{opacity:0}],{duration:360,easing:'ease-out'});
}
function onEvent(type,d,s){
  view.effect(type,d);
  switch(type){
    case 'go':reviewAt=0;break;
    case 'pickup':
      quiet=0;
      if(learn&&s.stage===0&&!s.banked&&d.count===1)hold=true;
      if(d.node.gold){audio.fx('power');note('金の光で無敵！','赤い敵にぶつかると倒せる','power',1.25)}
      else audio.fx('pickup',d.count);
      break;
    case 'kill':audio.fx('kill');reviewAt=0;break;
    case 'bridge':audio.fx('jump');break;
    case 'warn':audio.fx('warn');reviewAt=0;break;
    case 'bank':
      if(learn&&!s.stage){learn=false;savePrefs()}
      hold=false;reviewAt=0;audio.fx('bank');flash(d.loop?'#ffb226':'#12a6c1');
      note((d.loop?'輪が完成！ 2倍　':'')+d.count+'個送電　あと'+Math.max(0,s.zone.goal-s.banked)+'個',
        (s.power?'無敵の間は体当たりで倒せる':s.banked===d.count?'次は5個ためて放電すると無敵！':'電線に敵が触れたら放電で反撃'),s.power?'power':'',1.85);
      break;
    case 'cut':audio.fx('hit');flash('#ff1b18');reviewAt=0;note('断線！ 手持ちを'+d.count+'個失った','次は警告中に放電して敵を倒そう','danger',2.25);break;
    case 'hit':audio.fx('hit');flash('#ff1b18');reviewAt=0;
      note('敵に接触　体力 −1'+(d.count?'　光 −'+d.count+'個':''),'防御中は敵をすり抜けられる','shield',2.05);break;
    case 'end':finish(d.result);break;
  }
}
function promptFor(s,n,canZap){
  const need=s.zone.goal-s.banked;
  const slow=pace<1?' 〈スロー〉':'';
  if(!s.started)return ['光を'+s.zone.goal+'個送るとクリア',
    (control==='stick'?'スティックを ↑ に倒す':'↑ を押す')+'と橋を渡って光を拾う',''];
  if(hold)return ['右下の「放電」で光を送ろう','時間停止中　方向入力でため続ける','power'];
  if(threat){
    const action=canZap?'今すぐ「放電」で敵を倒そう':n>=5?'「放電」で無敵になろう':threat.escape?arrows[threat.escape]+' に方向転換してよけよう':'進路を変えて敵をよけよう';
    const alert=s.power?'無敵が切れる！':s.shield?'防御が切れる！':'進路に敵！';
    return [alert+slow,action,'danger'];
  }
  if(s.fuse)return ['電線に敵！'+slow,'「放電」で撃破　遅れると手持ちを失う','danger'];
  if(n>=need)return ['あと'+need+'個でクリア！','右下の「放電」で次へ','power'];
  if(tip&&tip.until>runTime)return [tip.title,tip.description,tip.tone];
  if(s.power)return ['無敵！　体当たりで敵を倒せる',n?'「放電」で手持ちの'+n+'個を送る':'金色の間は攻めよう','power'];
  if(s.shield)return ['防御中　敵をすり抜けられる','切れる前に敵から離れよう','shield'];
  if(quiet>3&&n<5)return ['別の回廊へ移ろう','↑ は内側、↓ は外側の橋を予約',''];
  if(n>=5)return ['放電で無敵になる！','走った道を輪にすると自動で得点2倍','power'];
  if(n>0)return ['「放電」で'+n+'個送れる','あと'+(5-n)+'個ためて放電すると無敵',''];
  return ['水色の光を集めよう','左右で走る　↑ 内側の橋　↓ 外側の橋',''];
}
function paint(force=false){
  const s=game,p=s.p,sec=Math.ceil(s.time),quota=s.zone.goal,n=s.cargo.length;
  if(!hold&&(s.clock>=reviewAt||force)){
    const prev=threat;threat=predictor();reviewAt=s.clock+.085;
    if(!prev&&threat&&!s.fuse)audio.fx('warn');
  }
  const danger=threat&&s.foes[threat.index];
  const canZap=danger&&n&&(danger.marked||Math.hypot(p.x-danger.x,p.z-danger.z)<1.65);
  const counter=canZap||danger&&n>=5;
  pace=assist && threat?.seconds<1.35 ? .46 : assist && s.fuse ? .68 : 1;
  text($('clock'),digits(Math.floor(sec/60),2)+':'+digits(sec%60,2));
  $('timer').classList.toggle('low',sec<=15);
  text($('progress'),s.banked);text($('unbanked'),n);
  $('done').style.width=Math.min(100,s.banked/quota*100)+'%';
  hpBars.forEach((e,i)=>e.classList.toggle('empty',i>=s.hp));
  text($('points'),s.score);
  const bank=$('bank');
  text(bank.querySelector('strong'),n?n+'個送る':'光なし');
  text(bank.querySelector('small'),n?'+'+s.value+' pt':'');
  bank.classList.toggle('empty',!n);bank.classList.toggle('danger',!!s.fuse);
  bank.classList.toggle('guide',!!(hold||s.fuse||n>=quota-s.banked||counter));
  $('combo').classList.toggle('ready',n>=5);text($('combo').querySelector('b'),'×'+s.mult);
  $('hazard').hidden=!s.fuse;
  if(s.fuse){
    text($('hazard').querySelector('strong'),(Math.ceil(s.fuse*10)/10).toFixed(1));
    $('hazard').querySelector('i').style.width=(s.fuse/s.fullFuse*100)+'%';
  }
  const status=$('condition'),time=s.power||s.shield;
  text(status.querySelector('b'),s.power?'無敵':s.shield?'防御中':'通常');
  text(status.querySelector('span'),time?(s.power?'撃破可':'通過可')+' '+(Math.ceil(time*10)/10).toFixed(1)+'秒':'赤い敵をよける');
  status.style.setProperty('--state',s.power?'#ffdc6a':s.shield?'#a6cdff':'#75f4ec');
  status.querySelector('i').style.width=(s.power?s.power/4:s.shield/3)*100+'%';
  const [title,detail,tone]=promptFor(s,n,canZap),prompt=$('prompt');
  text(prompt.querySelector('b'),title);text(prompt.querySelector('span'),detail);
  if(prompt.dataset.tone!==tone)prompt.dataset.tone=tone;
  const queued=s.pending==='up'||s.pending==='down'?s.pending:null;
  text($('route'),queued&&!s.fuse&&!threat?'次の橋　'+arrows[queued]+(queued==='up'?' 内側へ':' 外側へ'):'');
  for(const k of inputs){
    const dir=k.dataset.dir||k.dataset.axis;
    k.classList.toggle('active',dir===(s.pending||p.dir));
    k.classList.toggle('hint',!s.started&&dir==='up');
    k.classList.toggle('avoid',dir===threat?.escape&&!counter);
  }
  if(force||hold||s.clock-stamp>=.045){drawRadar($('map'),s,threat);stamp=s.clock}
  mark(view,s,threat,hold);audio.tension(s.fuse||threat?1:Math.min(1,n/15));
}
function frame(now){
  if(mode!=='game')return;
  const elapsed=Math.max(0,(now-last)/1000),dt=Math.min(.12,elapsed);
  last=now;
  if(hold){anim=requestAnimationFrame(frame);return}
  if(game.started){
    let remain=dt*pace;
    while(remain>0&&!game.ended&&!hold){const d=Math.min(1/90,remain);game.tick(d);remain-=d}
    quiet+=dt*pace;runTime+=dt;
  }
  if(mode!=='game')return;
  view.draw(dt*pace);
  paint();if(!hold)view.measure(elapsed);
  anim=requestAnimationFrame(frame);
}
function dir(d){
  if(mode!=='game'||loading)return;
  if(hold){hold=false;learn=false;savePrefs()}
  game.direction(d);reviewAt=0;
}
function discharge(){
  if(mode!=='game'||loading||!game.started)return;
  if(!game.ready){note('まだ光を持っていない','水色の光を拾ってから放電しよう');return}
  game.bank();if(!game.ended)paint(true);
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
    if(e.code==='KeyQ'){e.preventDefault();mapOpen()}
    if(e.code==='Space'){e.preventDefault();discharge()}
  }else if(mode==='menu'&&e.code==='Enter'&&document.activeElement===document.body)begin();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='game')pause()});
document.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('resize',()=>{if(view){view.resize();if(mode!=='menu'){view.draw(0);if(mode==='game')paint(true)}}});
$('world').addEventListener('webglcontextlost',e=>{e.preventDefault();if(mode==='game')pause()});
})();
