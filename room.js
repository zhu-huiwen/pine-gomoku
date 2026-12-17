import { start,step } from './rules.js'
const random = n=>crypto.getRandomValues(new Uint8Array(n))
const encode = b=>btoa(String.fromCharCode(...b)).replaceAll('/','_').replaceAll('+','-').replaceAll('=','')
const decode = s=>Uint8Array.from(atob(s.replaceAll('_','/').replaceAll('-','+')),c=>c.charCodeAt(0))
const utf8=new TextEncoder(), unutf8=new TextDecoder()
const hash=async bytes=>new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
export const newRoom=()=>encode(random(16))
export function read(key,store='localStorage') {
  try {return JSON.parse(window[store].getItem(key))}catch{return null}
}
export function save(key,value,store='localStorage') {
  try {window[store].setItem(key,JSON.stringify(value))}catch{}
}
// The fragment stays in the two browsers. The relay sees an unrelated
// channel identifier and encrypted envelopes, including for chat.
export class Room {
  constructor(events){
    this.events=events; this.phase='connecting'; this.peer=false; this.inside=false
    this.state=null; this.pending=null; this.seen=new Set(); this.outbox=new Map()
    this.socket=null; this.retries=0; this.last=0; this.lastBeat=0
    this.full=false; this.queue=Promise.resolve(); this.messages=Promise.resolve()
  }
  async init(){
    let room=location.hash.slice(1)
    if(!/^[\w-]{22}$/.test(room)) {
      room=newRoom()
      history.replaceState(null,'','#'+room)
    }
    this.code=room
    this.url=(location.protocol==='file:'?'https://zhu-huiwen.github.io/pine-gomoku/':location.origin+location.pathname)+'#'+room
    if(!crypto.subtle) throw Error('需要 HTTPS 或 localhost')
    const secret=decode(room)
    this.channel='pine-v1-'+encode((await hash(secret)).slice(0,18))
    this.key=await crypto.subtle.importKey('raw',secret,'AES-GCM',false,['encrypt','decrypt'])
    await this.chooseSeat()
    this.slot=this.channel+'.'+this.id
    const saved=read(this.slot)
    if(saved?.players?.includes(this.id)) this.state=saved
    this.open()
    addEventListener('hashchange',()=>location.reload())
    addEventListener('online',()=>this.open(true))
    addEventListener('offline',()=>this.lost())
    addEventListener('pagehide',()=>{this.sleep=true;this.lost()})
    addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
    document.addEventListener('visibilitychange',()=>{
      if(!document.hidden) {
        if(!this.inside || (this.peer && Date.now()-this.last>30000))this.open(true)
        else this.beat('hello')
      }
    })
    this.timer=setInterval(()=>this.tick(),900)
  }
  async chooseSeat(){
    const store=this.channel+'.seats'
    let saved=read(store)||[]
    const prior=read(store,'sessionStorage')
    const choices=[...new Set([prior,...saved,encode(random(12))].filter(Boolean))]
    for(const id of choices){
      if(navigator.locks) {
        const available=await new Promise(resolve=>{
          navigator.locks.request(store+id,{ifAvailable:true},lock=>{
            resolve(!!lock)
            if(lock)return new Promise(done=>this.unlock=done)
          }).catch(()=>resolve(true))
        })
        if(!available)continue
      }
      this.id=id; break
    }
    this.id ||= encode(random(12))
    save(store,[...new Set([...saved,this.id])].slice(0,2))
    save(store,this.id,'sessionStorage')
  }
  get seat(){return this.state?.players.indexOf(this.id)??0}
  get live(){return !!(this.state&&this.inside&&this.peer&&!this.full)}
  update(){this.events.update()}
  open(force=false){
    if(this.sleep||this.full||(!force&&this.socket))return
    this.clear()
    this.phase=this.retries?'retry':'connecting'
    this.update()
    const ws=this.socket=new WebSocket('wss://itty.ws/c/'+this.channel)
    this.watchdog=setTimeout(()=>{if(this.socket===ws&&!this.inside)this.lost()},12000)
    ws.onclose=()=>{if(this.socket===ws)this.lost()}
    ws.onerror=()=>{if(this.socket===ws)this.lost()}
    ws.onmessage=e=>{
      if(typeof e.data!=='string'||e.data.length>20000)return
      this.messages=this.messages.then(async()=>{
        if(ws!==this.socket)return
        const env=JSON.parse(e.data)
        if(env.type==='join'){
          if(env.self){
            this.since=env.date;this.offset=env.date-Date.now();this.uid=env.uid;this.inside=true;this.phase='ready'
            this.retries=0;clearTimeout(this.watchdog)
            this.update()
          }
          this.beat('hello')
        }else if(env.type==='leave'){
          if(env.uid===this.otherUid||env.total<=1){this.peer=false;this.update()}
          this.beat('hello')
        }else if(typeof env.message==='string'){
          const packet=decode(env.message)
          const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:packet.slice(0,12)},this.key,packet.slice(12))
          const msg=JSON.parse(unutf8.decode(data))
          if(ws===this.socket&&msg.id!==this.id&&Math.abs(env.date-msg.sent)<1800000) this.receive(msg,env.uid)
        }
      }).catch(()=>{})
    }
  }
  clear(){
    clearTimeout(this.retry);clearTimeout(this.watchdog)
    const old=this.socket
    this.socket=null;this.inside=false;this.peer=false
    if(old)old.close()
  }
  lost(){
    this.clear()
    if(this.full||this.sleep)return
    this.phase='retry';this.retries++
    this.update()
    if(navigator.onLine)this.retry=setTimeout(()=>this.open(),Math.min(12000,700*1.7**this.retries))
  }
  send(msg) {
    if(!this.inside)return
    const ws=this.socket
    const bytes=utf8.encode(JSON.stringify({...msg,id:this.id,sent:Date.now()+this.offset}))
    this.queue=this.queue.then(async()=>{
      const iv=random(12)
      const data=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},this.key,bytes))
      if(this.socket===ws&&ws.readyState===1)ws.send(JSON.stringify(encode([...iv,...data])))
    }).catch(()=>{})
  }
  beat(t='state'){
    this.lastBeat=Date.now()
    this.send({t,since:this.since,s:this.state})
  }
  tick(){
    const now=Date.now()
    if(!this.inside)return
    if(this.peer&&now-this.last>21000){this.peer=false;this.update();this.beat('hello')}
    if(now-this.lastBeat>(this.peer?4800:8300))this.beat()
    if(this.pending && this.live && now-this.pending.at>1700){
      this.pending.at=now
      this.send({t:'cmd',action:this.pending.action})
    }
    for(const [mid,m] of this.outbox){
      if(now-m.start>20000) {
        this.outbox.delete(mid);this.events.ack(mid,false)
      }else if(this.live&&now-m.sent>2400){
        this.send(m.msg);m.sent=now
      }
    }
  }
  accept(s){
    const prev=this.state
    this.state=s;save(this.slot,s)
    this.pending=null
    this.events.change(prev,s)
    this.update()
  }
  receive(m,uid){
    if(!m||typeof m.id!=='string'||this.full)return
    if(m.t==='busy' && m.to===this.id && !this.state){
      this.full=true; this.clear();this.update();return
    }
    if(this.state&&!this.state.players.includes(m.id)) {
      if(m.t==='hello'||m.t==='state')this.send({t:'busy',to:m.id})
      return
    }
    if(m.t==='hello'||m.t==='state'){
      if(m.s && (!Array.isArray(m.s.players)||!m.s.players.includes(this.id)||!m.s.players.includes(m.id)))return
      const was=this.live
      if(!this.state&&!m.s) {
        // Only the first browser to arrive assigns the two seats.
        if(this.since<m.since||(this.since===m.since&&this.uid<uid)){
          this.accept(start(this.id,m.id))
        }else{
          if(m.t==='hello')this.beat()
          return
        }
      }
      this.peer=true; this.last=Date.now(); this.otherUid=uid
      if(m.s&&(!this.state||m.s.rev>this.state.rev))this.accept(m.s)
      if(!was||m.t==='hello'||!m.s||m.s.rev<this.state.rev)this.beat()
      if(!was)this.update()
      return
    }
    if(!this.state)return
    this.last=Date.now()
    if(m.t==='cmd' && this.seat===0 && m.action) {
      const result=step(this.state,m.id,m.action)
      if(result)this.accept(result)
      this.beat()
    }
    if(m.t==='chat'&&typeof m.text==='string'&&m.text.length<=600){
      this.send({t:'ack',mid:m.mid})
      if(this.seen.has(m.mid))return
      this.seen.add(m.mid)
      this.events.chat(m.text,false,m.mid)
    }
    if(m.t==='ack'&&this.outbox.has(m.mid)){
      this.outbox.delete(m.mid);this.events.ack(m.mid,true)
    }
  }
  play(kind,pos){
    if(!this.live||this.pending)return false
    const action={kind,pos,rev:this.state.rev}
    const result=step(this.state,this.id,action)
    if(!result)return false
    if(this.seat===0){this.accept(result);this.beat()}
    else {this.pending={action,at:Date.now()};this.send({t:'cmd',action});this.update()}
    return true
  }
  chat(text){
    if(!this.live||!text.trim())return
    const mid=encode(random(9)), msg={t:'chat',mid,text:text.trim()}
    const now=Date.now()
    this.outbox.set(mid,{msg,start:now,sent:now})
    this.events.chat(msg.text,true,mid)
    this.send(msg)
  }
}
