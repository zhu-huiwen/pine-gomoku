import {black,turn,nameOf,undoCount} from './rules.js'
import {Room,newRoom,read,save} from './room.js'
import {icon} from './icons.js?v=2'
import {finish, dismiss, crown, outcome} from './finish.js'
const $=id=>document.getElementById(id)
document.querySelectorAll('[data-icon]').forEach(e=>e.outerHTML=icon(e.dataset.icon))
let review=null, autoplay=null, aim=-1, guideEnabled=false
const voices=new Set()
let toastTimer, soundOn=read('pine.sound')!==false, ctx, anim=-1, cursor=112
const room=new Room({update:render,change,chat:addBubble,ack})
const actions=$('actions'), dialog=$('dialog')
function toast(text){
  clearTimeout(toastTimer)
  $('toast').textContent=text; $('toast').classList.add('show')
  toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2400)
}
function audio(){
  try{ctx ||= new AudioContext(); if(ctx.state==='suspended')ctx.resume()}catch{}
}
addEventListener('pointerdown',audio,{once:true})
addEventListener('keydown',audio,{once:true})
function note(freq,duration,volume=0.08,delay=0,chime=false){
  if(!soundOn||!ctx)return
  const osc=ctx.createOscillator(), gain=ctx.createGain(), t=ctx.currentTime+delay
  osc.frequency.setValueAtTime(freq,t);if(!chime)osc.frequency.exponentialRampToValueAtTime(freq*.87,t+duration)
  gain.gain.setValueAtTime(volume,t);gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
  voices.add(osc);osc.onended=()=>voices.delete(osc)
  osc.connect(gain).connect(ctx.destination);osc.start(t);osc.stop(t+duration)
}
function clickSound(white=false){
  const f=white?870:690
  note(f,.095,.155);note(f*2.43,.042,.055);note(f*.46,.12,.075)
}
function setIcon(btn,key,label){btn.innerHTML=icon(key);btn.title=label;btn.setAttribute('aria-label',label)}
function soundIcon(){
  setIcon($('sound'),soundOn?'sound':'mute',soundOn?'关闭音效':'开启音效')
  $('sound').setAttribute('aria-pressed',String(soundOn))
}
soundIcon()
$('sound').onclick=()=>{
  soundOn=!soundOn;soundIcon();save('pine.sound',soundOn)
  if(soundOn)clickSound()
  else for(const osc of voices)osc.stop()
  toast(soundOn?'已开启音效':'已关闭音效')
}
$('fullscreen').onclick=async()=>{
  try {if(document.fullscreenElement)await document.exitFullscreen()
       else await document.documentElement.requestFullscreen()}
  catch{toast('请使用浏览器菜单进入全屏')}
}
document.addEventListener('fullscreenchange',()=>setIcon($('fullscreen'),document.fullscreenElement?'shrink':'expand',document.fullscreenElement?'退出全屏':'全屏'))
function button(place,txt,func,kind='',symbol='',disabled=false){
  const b=document.createElement('button')
  b.className='action '+kind;b.disabled=disabled;b.type='button'
  if(symbol)b.innerHTML=icon(symbol)
  b.append(txt);b.onclick=func;place.append(b)
  return b
}
function modal(title,html,confirm,fn,danger=false){
  $('title').textContent=title;$('content').innerHTML=html
  const o=$('options');o.replaceChildren()
  if(fn)button(o,'取消',()=>dialog.close())
  button(o,confirm||'知道了',()=>{dialog.close();fn?.()},'primary'+(danger?' danger':''))
  dialog.showModal()
}
$('close').onclick=()=>dialog.close()
$('help').onclick=()=>modal('五子棋玩法',
 '<p><strong>邀请好友</strong>　把房间链接发给好友，两人打开同一条链接即可开局。第一位进入的人执黑。</p>'+
 '<p><strong>轮流落子</strong>　黑棋先行。单击交叉点落子，也可以用方向键移动，按空格或回车确认。红点标记上一手。</p>'+
 '<p><strong>五子连珠</strong>　横、竖、斜任意方向先连成五子或以上即胜，无禁手。和棋不计分，再来一局交换先后手。</p>'+
 '<p><strong>复盘</strong>　结束后点「复盘」查看手数，拖动进度条，或用 ← → 逐手回看。按 Esc 可退出。只有你能看到自己的复盘进度。</p>'+
 '<p><strong>回到棋局</strong>　用原浏览器重新打开房间链接即可续下。更换浏览器时，可新开房间再邀请。</p>')
$('chatinfo').onclick=()=>modal('对局聊天','聊天只在两人同时在线时发送，按回车就能发出。消息不会保存到棋局里，刷新后清空。房间链接请只发给要一起下棋的人。')
function another(){location.hash=newRoom()}
$('new').onclick=()=>modal('另开一个房间？','你将进入一个新的空棋盘。旧房间可通过原链接返回，新房间需要重新邀请好友。','新建房间',another)
async function copy(){
  if(!room.url)return
  try{await navigator.clipboard.writeText(room.url);toast('已复制房间链接，发给好友即可')}
  catch{
    modal('邀请好友','<p>复制下方链接，发给好友一起下棋。</p><input id="address" aria-label="邀请链接" readonly>')
    $('address').value=room.url;$('address').select();$('address').onclick=()=> $('address').select()
  }
}
$('link').onclick=copy
function point(i){return [i%15*50,Math.floor(i/15)*50]}
const cells=[]
let lines='<rect width="700" height="700" fill="none" stroke-width="2.2"/>'
for(let i=0;i<15;i++){
  if(i&&i!==14)lines+='<path d="M0 '+i*50+'h700M'+i*50+' 0v700"/>'
  for(const edge of [-2.62,102.62]){
    for(const horizontal of [true,false]){
      const span=document.createElement('span')
      span.textContent=horizontal?'ABCDEFGHIJKLMNO'[i]:15-i
      span.style.left=(horizontal?i*100/14:edge)+'%'
      span.style.top=(horizontal?edge:i*100/14)+'%'
      $('coords').append(span)
    }
  }
}
for(const [x,y] of [[3,3],[3,11],[7,7],[11,3],[11,11]])lines+='<circle r="5.2" cx="'+50*x+'" cy="'+50*y+'"/>'
$('lines').innerHTML=lines
function target(i){
  if(!guideEnabled||i<0||cells[i]?.classList.contains('taken'))i=-1
  if(aim===i)return
  aim=i
  const guide=$('guide')
  guide.hidden=i<0
  guide.style.setProperty('--x',i%15*100/14+'%')
  guide.style.setProperty('--y',Math.floor(i/15)*100/14+'%')
  const name=i>=0?nameOf(i):''
  for(const span of $('coords').children){
    span.classList.toggle('aim',i>=0&&(span.textContent===name[0]||span.textContent===name.slice(1)))
  }
}
$('cells').onpointerleave=()=>target(-1)
function moveFocus(i){
  cells[cursor].tabIndex=-1;cursor=i;cells[i].tabIndex=0;cells[i].focus({preventScroll:true})
}
for(let i=0;i<225;i++){
  const c=document.createElement('button')
  c.className='point';c.tabIndex=i===cursor?0:-1
  c.setAttribute('aria-label',nameOf(i))
  c.style.left=i%15*100/14+'%'; c.style.top=Math.floor(i/15)*100/14+'%'
  c.onpointerenter=()=>target(i)
  c.onfocus=()=>target(i)
  c.onblur=()=>target(-1)
  c.onclick=()=>{
    if(room.state?.end)return
    moveFocus(i)
    if(!room.live){
      if(room.full)return toast('这个房间已有两人')
      return toast(room.state?'等好友重新连上，就能继续下棋':'先邀请好友加入，再开始下棋')
    }
    if(room.pending||room.state.end||room.state.request)return
    if(turn(room.state)!==room.seat)return toast('现在轮到好友落子')
    if(room.state.moves.includes(i))return toast('这里已经有棋子了')
    room.play('move',i)
  }
  c.onkeydown=e=>{
    if(review!==null||room.state?.end)return
    const delta={ArrowLeft:-1,ArrowRight:1,ArrowDown:15,ArrowUp:-15}[e.key]
    if(!delta)return
    e.preventDefault()
    const j=i+delta
    if(j<0||j>224||(Math.abs(delta)===1&&Math.floor(i/15)!==Math.floor(j/15)))return
    moveFocus(j)
  }
  cells.push(c);$('cells').append(c)
}
function draw(s,active){
  const moves=review===null?s?.moves||[]:s.moves.slice(0,review), pending=room.pending?.action
  const path=s?.end&&(review===null||review===s.moves.length)?s.end.line:[]
  guideEnabled=active
  if(!active)target(-1)
  else if(aim===-1){
    const hovered=$('cells').querySelector('.point:hover,.point:focus-visible')
    if(hovered)target(cells.indexOf(hovered))
  }
  $('cells').classList.toggle('numbered',review!==null)
  $('cells').classList.toggle('active',active)
  const piece=new Map(moves.map((v,i)=>[v,i]))
  for(let i=0;i<225;i++){
    const c=cells[i], at=piece.get(i), taken=at!==undefined
    const white=(taken?at:moves.length)%2===1
    const here=pending?.kind==='move'&&pending.pos===i
    const number=review!==null&&taken?String(at+1):''
    if(c.dataset.order!==number)c.dataset.order=number
    const cls='point'+(path.includes(i)?' winning':'')+(taken?' taken':'')+(white?' white':'')+(here?' pending':'')+(taken&&at===moves.length-1?' latest':'')
    if(c.className!==cls && c.className!==cls+' drop'){
      c.className=cls+(i===anim?' drop':'')
      c.setAttribute('aria-label',nameOf(i)+(taken?white?' 白棋':' 黑棋':''))
    }
  }
  anim=-1
  const mark=$('win')
  if(mark.dataset.line!==path.join()){
    mark.dataset.line=path.join()
    mark.innerHTML=path.length?'<line pathLength="1" x1="'+point(path[0])[0]+'" y1="'+point(path[0])[1]+'" x2="'+point(path.at(-1))[0]+'" y2="'+point(path.at(-1))[1]+'"/>':''
  }
}
function pause(){
  clearInterval(autoplay);autoplay=null
  setIcon($('play'),'play','播放复盘')
}
function showStep(value,playing=false){
  if(review===null)return
  const s=room.state, n=s.moves.length
  const dest=Math.max(0,Math.min(n,value))
  if(!playing||dest===n)pause()
  if(playing&&dest===review+1){
    anim=s.moves[dest-1];clickSound(dest%2===0)
  }
  review=dest
  $('timeline').max=n;$('timeline').value=dest
  $('step').textContent=dest+' / '+n
  $('prev').disabled=dest===0;$('next').disabled=dest===n
  $('round').textContent=s.request?(s.request.from===room.seat?'已邀好友再战':'好友邀你再战'):dest?'复盘 · '+nameOf(s.moves[dest-1]):'复盘 · 开局'
  draw(s,false)
}
function toggleReview(){
  pause();dismiss()
  review=review===null?room.state.moves.length:null
  render()
  if(review!==null)$('timeline').focus({preventScroll:true})
}
$('timeline').oninput=e=>showStep(+e.target.value)
$('prev').onclick=()=>showStep(review-1)
$('next').onclick=()=>showStep(review+1)
$('play').onclick=()=>{
  if(autoplay)return pause()
  if(review===room.state.moves.length)showStep(0)
  setIcon($('play'),'pause','暂停复盘')
  autoplay=setInterval(()=>showStep(review+1,true),730)
  showStep(review+1,true)
}
document.addEventListener('keydown',e=>{
  if(dialog.open||e.target===$('input')||e.metaKey||e.altKey||e.ctrlKey)return
  if(e.key==='Escape'){
    if(review!==null)toggleReview()
    else dismiss()
  }
  if(review!==null&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
    e.preventDefault()
    showStep(({Home:0,End:room.state.moves.length,ArrowLeft:review-1,ArrowRight:review+1})[e.key])
  }
})
function change(old,s){
  if(!old&&s.moves.length===0){note(554,.23);note(740,.28,.08,.13)}
  if(old&&s.moves.length>old.moves.length){
    anim=s.moves.at(-1);clickSound(s.moves.length%2===0)
  }
  if(s.request&&!old?.request&&s.request.from!==room.seat){
    note(740,.32,.06,0,true);note(988,.36,.06,.15,true)
  }
  if(old?.request&&!s.request&&s.round===old.round&&old.moves.length===s.moves.length){
    const undo=old.request.kind==='undo'
    toast(old.request.from===room.seat?(undo?'悔棋请求已结束':'再战邀请已结束'):(undo?'已关闭悔棋请求':'已关闭再战邀请'))
  }
  if(old?.round<s.round){
    pause();review=null;dismiss()
    toast('新的一局，'+(black(s)===room.seat?'你执黑先行':'好友执黑先行'))
  }
  if(old?.moves.length>s.moves.length&&s.round===old.round)toast('已悔棋')
  if(s.end&&(!old?.end||old.round!==s.round)){
    if(dialog.open)dialog.close()
    finish(s,room.seat,note)
  }
}
function render(){
  const s=room.state, live=room.live, seat=room.seat, busy=!!room.pending
  if(review!==null&&!s?.end){
    pause();review=null
  }
  $('playback').hidden=review===null
  $('notice').hidden=review!==null
  $('round').classList.toggle('invite',!!s?.request&&review!==null)
  const playing=live&&!s.end&&!s.request
  const mine=playing&&turn(s)===seat&&!busy
  if(review===null)draw(s,mine)
  $('connection').className='status'+(room.inside?' ok':'')
  $('connection').textContent=room.full?'已满员':room.inside?live?'双方在线':'已连接':room.phase==='retry'?'重连中':'连接中'
  $('link').hidden=!s||room.full
  $('a').textContent=s?.score[0]??0;$('b').textContent=s?.score[1]??0
  $('round').textContent='第 '+(s?.round||1)+' 局'
  for(const k of [0,1]){
    const p=$('p'+k), white=k!==(s?black(s):0)
    p.querySelector('.stone').classList.toggle('white',white)
    p.querySelector('.identity').textContent=(k===seat?'我':'好友')+' · '+(white?'白棋':'黑棋')
    p.classList.toggle('active',playing&&turn(s)===k)
    const leads=s?.end?.winner===k
    p.classList.toggle('leading',leads)
    $(k?'b':'a').classList.toggle('scored',leads)
    const badge=p.querySelector('.crown')
    if(leads&&!badge)p.querySelector('.portrait').insertAdjacentHTML('beforeend',crown)
    if(!leads)badge?.remove()
  }
  $('input').disabled=$('emoji').disabled=!live
  $('send').disabled=!live||!$('input').value.trim()
  $('say').textContent=live?'和好友打个招呼吧':s?'等待好友重新连接':'好友加入后，就可以聊天啦'
  if(!live)$('emojis').hidden=true
  const title=s?.request&&s.request.from!==seat?(s.request.kind==='undo'?'好友请求悔棋':'好友邀你再战'):
    s?.end?({win:'你赢啦',loss:'惜败',draw:'和棋'})[outcome(s,seat)]:mine?'轮到你了':''
  document.title=(title?title+' · ':'')+'松间五子棋'
  const info=$('notice')
  actions.replaceChildren()
  const act=(label,func,kind='',ico='',disabled=busy)=>button(actions,label,func,kind,ico,disabled)
  if(review!==null)showStep(review,!!autoplay)
  if(room.full){
    info.textContent='这个房间已经有两位棋手'
    act('新开房间',another,'primary','plus',false)
  }else if(!live&&s?.end){
    info.innerHTML=icon('time')+(room.inside?'等待好友重新连接…':'正在重新连接…')
    act(review===null?'复盘':'退出复盘',toggleReview,'','replay',false)
    if(room.inside)act('邀请好友',copy,'primary','link',false)
    else act('重新连接',()=>room.open(true),'primary','again',false)
  }else if(!room.inside&&room.phase==='retry'){
    info.innerHTML=icon('again')+'网络中断，正在自动重连'
    act('立即重连',()=>room.open(true),'primary','again',false)
    act('复制链接',copy,'','link',false)
  }else if(!live){
    info.innerHTML=icon('time')+(s?'等待好友重新连接…':'等待好友加入…')
    act('复制邀请链接',copy,'primary','link',false)
  }else if(s.request){
    const from=s.request.from, own=from===seat, undo=s.request.kind==='undo'
    const phrase=undo?'悔棋（退 '+undoCount(s,from)+' 手）':'再来一局'
    info.textContent=own?'等待好友同意'+phrase:'好友想'+phrase
    if(own){
      if(s.end)act(review===null?'复盘':'退出复盘',toggleReview,'','replay')
      act('取消请求',()=>room.play('cancel'))
    }
    else{act(undo?'拒绝':'稍后',()=>room.play('reject'));act(review!==null?'同意再战':'同意',()=>room.play('accept'),'primary','check')}
  }else if(s.end){
    const kind=outcome(s,seat)
    const [symbol,cls,verdict]={
      win:['trophy','won','你赢了！'],
      loss:['leaf','lost','好友获胜'],
      draw:['draw','tied','和棋']
    }[kind]
    info.innerHTML=icon(symbol)+'<strong class="'+cls+'">'+verdict+'</strong><span class="meta">'+
      (s.end.type==='resign'?'认输结束':'共 '+s.moves.length+' 手')+'</span>'
    act(review===null?'复盘':'退出复盘',toggleReview,'','replay')
    act('再来一局',()=>room.play('again'),'primary','again')
  }else{
    const count=s.moves.length
    const label=busy?'正在同步…':mine?'轮到你落子':'等待好友落子'
    info.innerHTML='<b class="stone'+(count%2?' white':'')+'"></b><strong>'+label+'</strong><span class="meta">'+(count?'第 '+count+' 手 · '+nameOf(s.moves.at(-1)):'黑棋先行')+'</span>'
    act('悔棋',()=>room.play('undo'),'','undo',busy||count<undoCount(s,seat))
    act('认输',()=>modal('确定认输？','认输后本局结束，好友获得 1 分。','确认认输',()=>room.play('resign'),'danger'),'danger','flag',busy||!count)
  }
}
function addBubble(text,mine,mid){
  const list=$('messages')
  const msg=document.createElement('div')
  msg.textContent=text;msg.id='msg-'+mid
  msg.className='bubble'+(mine?' mine faded':'')
  list.append(msg);if(list.childElementCount>151)list.children[1].remove()
  list.scrollTop=list.scrollHeight
  if(!mine)note(750,.18,.045)
}
function ack(mid,ok){
  const msg=$('msg-'+mid)
  if(msg)msg.className='bubble mine'+(ok?'':' failed')
}
$('form').onsubmit=e=>{
  e.preventDefault()
  if(!room.live||!$('input').value.trim())return
  room.chat($('input').value)
  $('input').value='';$('send').disabled=true;$('input').focus();$('emojis').hidden=true
}
$('input').oninput=()=>$('send').disabled=!room.live||!$('input').value.trim()
$('emoji').onclick=()=>$('emojis').hidden=!$('emojis').hidden
for(const emoji of ['😄','🥰','🤔','😎','🤣','🥺','😳','🙈','👏','🤝','❤️','🎉']){
  const b=document.createElement('button');b.type='button';b.textContent=emoji
  b.onclick=()=>{
    const input=$('input')
    if(input.value.length+emoji.length<=input.maxLength)input.setRangeText(emoji,input.selectionStart,input.selectionEnd,'end')
    input.oninput();input.focus();$('emojis').hidden=true
  }
  $('emojis').append(b)
}
document.addEventListener('click',e=>{if(!e.target.closest('#emoji,#emojis'))$('emojis').hidden=true})
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('emojis').hidden=true})
render()
room.init().catch(()=>modal('连接未成功','请用最新版电脑浏览器打开完整的 HTTPS 房间链接。','重新连接',()=>location.reload()))
