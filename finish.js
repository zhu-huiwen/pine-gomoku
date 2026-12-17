import {black} from './rules.js'

const $=id=>document.getElementById(id)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const paper=$('result'), canvas=$('particles')
let frame

export const crown='<svg class="crown" viewBox="0 0 60 44" aria-hidden="true"><path d="M9 35 4 10l15 10L30 4l11 16 15-10-5 25Z" fill="#ffcc54" stroke="#9d571c" stroke-width="2.2" stroke-linejoin="round"/><path d="M7 15q24 26 46 0l-3 18H10Z" fill="#ed932c"/><rect x="8" y="33" width="44" height="7" rx="3.5" fill="#ffda67" stroke="#984923" stroke-width="2"/><path fill="#bf482a" stroke="#fff5bd" stroke-width="1.5" d="M30 17l5 6-5 6-5-6Z"/><g fill="#ffe289" stroke="#b26d23" stroke-width="1.8"><circle cx="4" cy="10" r="3"/><circle cx="56" cy="10" r="3"/><circle cx="30" cy="4" r="3"/></g></svg>'

function mascot(kind,seat){
  if(kind==='draw')return '<img src="birds.svg" alt="">'
  const win=kind==='win', dark=seat===0
  const fur=dark?'#36413f':'#fffcf2', outline=dark?'#1a2824':'#78573d'
  const ink=dark?'#ffefc9':'#55372b'
  const pattern=dark?'<path fill="#25312e" d="M36 33l5 10 3-12 5 13 5-13 3 12 6-10Z"/>':'<path fill="#e8a359" d="M51 32Q60 31 66 34Q87 11 87 45Q75 34 71 42Q55 59 51 32"/>'
  const eyes=win?'M25 55q7-12 15 0m20 0q7-12 15 0':'M26 55q8 4 14-3m20 0q7 7 14 3'
  const mouth=win?'<path d="M42 64q9 18 16 0Z" fill="#d97568" stroke="'+ink+'" stroke-width="1.8"/>':'<path d="M44 70q6-6 12 0" fill="none" stroke="'+ink+'" stroke-width="2.5"/>'
  const mood=win?'<path fill="#e4a32a" d="M8 30l2 7 6 2-6 2-2 7-2-7-6-2 6-2zM94 66l1.7 5 5 1.5-5 1.5-1.7 5-1.6-5-5-1.5 5-1.5z"/>':'<path fill="#94cee5" stroke="#577e9a" d="M28 58q-10 11-1 12 7 0 1-12"/><g stroke="#75899a" stroke-width="2.6" stroke-linecap="round"><path d="M29 16l-1 7m7-10-1 10m7-10-1 7"/></g>'
  return '<svg class="cat" viewBox="0 0 100 100">'+
    '<g stroke="'+outline+'" stroke-linejoin="round" stroke-width="2.2" fill="'+fur+'"><path d="M15 47Q11 11 34 34Q50 29 66 34Q89 10 86 47C110 100-10 100 15 47Z"/></g>'+pattern+
    '<path d="M19 43q-3-19 10-7Zm62 0q3-19-10-7Z" fill="#e1987e"/>'+
    '<g fill="#f18a73" opacity=".8"><ellipse cx="25" cy="64" rx="6" ry="3"/><ellipse cx="75" cy="64" rx="6" ry="3"/></g>'+
    '<g stroke-linecap="round"><path stroke="'+ink+'" stroke-width="3.2" fill="none" d="'+eyes+'"/><path d="M43 59h14l-7 5Z" fill="#d88870"/>'+mouth+
    '<path stroke="'+(dark?'#98a09c':'#9e7f6b')+'" stroke-width="1.5" d="M5 60l12 2M6 70l12-3m77-7-12 2m11 8-12-3"/>'+mood+'</g>'+
    '<g fill="'+fur+'" stroke="'+outline+'" stroke-width="2"><path d="M20 81q0-16 15-9 8 4 5 13-17 6-20-4Zm60 0q0-16-15-9-8 4-5 13 17 6 20-4Z"/></g></svg>'+(win?crown:'')
}

function shower(kind){
  if(reduced.matches)return
  const ctx=canvas.getContext('2d')
  if(!ctx)return
  canvas.hidden=false
  const length=canvas.offsetWidth, scale=Math.min(2,devicePixelRatio)
  canvas.width=canvas.height=Math.round(length*scale)
  ctx.setTransform(canvas.width/800,0,0,canvas.height/800,0,0)
  const win=kind==='win', draw=kind==='draw'
  const palette=win?['#f9cf54','#fae19d','#d35530','#fff9dd','#cc822c']:
    draw?['#f8ce9c','#fff3d1','#f5b2a4']:['#406c63','#d89947','#8b9c56','#648580']
  const rand=Math.random, tau=Math.PI*2
  const pieces=Array.from({length:win?116:draw?35:24},(_,i)=>{
    const sign=i%2?1:-1
    return {
      x:win?400-sign*350:rand()*960-200,y:win?575+rand()*110:rand()*500-250,
      vx:win?sign*(40+rand()*490):75+rand()*115,vy:win?-390-rand()*610:120+rand()*95,
      delay:rand()*(win ? .36 : .84),phase:tau*rand(),size:(win?4:draw?7:9)+rand()*6,
      speed:2.8+4*rand(),shade:palette[i%palette.length],star:win&&i%3===0
    }
  })
  const star=new Path2D('M0 -1 Q.15 -.1 1 0 Q.15 .15 0 1 Q-.15 .15 -1 0 Q-.15 -.15 0 -1')
  const leaf=new Path2D('M-1 0Q-.25 -1 1 0Q-.2 1 -1 0')
  const start=performance.now()
  function paint(stamp){
    const time=(stamp-start)/1000, lifetime=win?2.85:3.65
    ctx.clearRect(0,0,800,800)
    if(time>lifetime||reduced.matches){canvas.hidden=true;return}
    for(const p of pieces){
      const t=time-p.delay
      if(t<=0)continue
      const a=p.phase+t*p.speed
      // Air resistance softens the launch. Falling leaves drift in a crosswind.
      const x=p.x+(win?p.vx*(1-Math.exp(-t*.68))/.68:p.vx*t)+20*Math.sin(.65*a)
      const y=p.y+p.vy*t+(win?370*t*t:12*Math.sin(a))
      if(x<-20||x>820||y<-20||y>820)continue
      ctx.save()
      ctx.globalAlpha=Math.min(1,t*6,(lifetime-time)*1.5)*(win ? .98 : .78)
      ctx.translate(x,y)
      ctx.fillStyle=p.shade
      ctx.rotate(win?a:Math.sin(a)*.85-.4)
      ctx.scale(p.size,p.size*(p.star?1.45:.36+.64*Math.abs(Math.sin(a))))
      if(p.star){ctx.shadowColor='#fff1a4';ctx.shadowBlur=9;ctx.fill(star)}
      else{
        ctx.fill(leaf)
        if(!win){ctx.fillStyle='#fcf6daaa';ctx.fillRect(-1.1,-.025,1.54,.045)}
      }
      ctx.restore()
    }
    frame=requestAnimationFrame(paint)
  }
  frame=requestAnimationFrame(paint)
}

export function dismiss(){
  cancelAnimationFrame(frame)
  canvas.hidden=true
  paper.hidden=true
}
export function outcome(s,seat){
  return s.end.winner<0?'draw':s.end.winner===seat?'win':'loss'
}
export function finish(s,seat,note){
  dismiss()
  const kind=outcome(s,seat)
  const result={
    win:['你赢啦',[523,659,784,1046,1318]],
    loss:['惜败',[659,587,494,392]],
    draw:['和棋',[523,659,587,523]]
  }[kind]
  const color=s.end.winner===black(s)?'黑棋':'白棋'
  const reason=s.end.type==='resign'?(kind==='win'?'好友认输':'你已认输'):
      kind==='draw'?'棋盘已满':color+'五子连珠'
  $('verdict').textContent=result[0]
  $('reason').textContent=reason+' · 共 '+s.moves.length+' 手'
  $('mascot').innerHTML=mascot(kind,seat)
  const line=s.end.line.length?s.end.line:s.moves.slice(-1)
  const top=Math.min(...line.map(i=>Math.floor(i/15)))
  const bottom=14-Math.max(...line.map(i=>Math.floor(i/15)))
  paper.className=kind+(bottom>top?' low':'')
  // A long vertical overline may cross both positions. Leave the whole line visible.
  if(Math.max(top,bottom)<4)paper.classList.add('compact')
  paper.hidden=false
  shower(kind)
  result[1].forEach((pitch,i)=>note(pitch,.82,.067,.19+i*(kind==='win' ? .127 : .205),true))
}
$('dismiss').onclick=dismiss
