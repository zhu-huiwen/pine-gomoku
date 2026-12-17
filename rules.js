export function start(a,b) {
  return { players:[a,b], score:[0,0], round:1, rev:1, moves:[], end:null, request:null }
}
export const black = s => (s.round-1)%2
export const turn = s => (black(s)+s.moves.length)%2
export const color = (s,id) => s.players.indexOf(id)===black(s)?'黑':'白'
export const nameOf = i => 'ABCDEFGHIJKLMNO'[i%15]+(15-Math.floor(i/15))

export function five(moves) {
  if(moves.length<9) return null
  const last=moves.at(-1), mine=new Set(moves.filter((_,i)=>(moves.length-i)%2===1))
  for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]) {
    const line=[last]
    for(const sign of [-1,1]) {
      let x=last%15, y=Math.floor(last/15)
      for(;;){
        x+=dx*sign; y+=dy*sign
        if(x<0||x>14||y<0||y>14||!mine.has(y*15+x)) break
        if(sign===1) line.push(y*15+x)
        else line.unshift(y*15+x)
      }
    }
    if(line.length>=5) return line
  }
  return null
}
export function undoCount(s,seat){
  return turn(s)===seat ? 2 : 1
}
// The founding player serializes commands. A revision can only be spent once.
export function step(s,id,action) {
  const seat=s.players.indexOf(id)
  if(seat<0||action.rev!==s.rev) return null
  const n={...s,rev:s.rev+1,score:[...s.score],moves:[...s.moves]}
  const finish=(winner,type,line=[])=>{
    n.end={winner,type,line}
    if(winner!==-1) n.score[winner]++
  }
  if(s.request){
    if(action.kind==='cancel' && seat===s.request.from) n.request=null
    else if(action.kind==='reject' && seat!==s.request.from) n.request=null
    else if(action.kind==='accept' && seat!==s.request.from) {
      if(s.request.kind==='undo') n.moves.splice(-undoCount(s,s.request.from))
      else { n.round++; n.moves=[]; n.end=null }
      n.request=null
    } else return null
  } else if(s.end){
    if(action.kind!=='again') return null
    n.request={kind:'again',from:seat}
  } else if(action.kind==='move') {
    const p=action.pos
    if(turn(s)!==seat || !Number.isInteger(p) || p<0 || p>=225 || s.moves.includes(p)) return null
    n.moves.push(p)
    const line=five(n.moves)
    if(line) finish(seat,'five',line)
    else if(n.moves.length===225) finish(-1,'draw')
  } else if(action.kind==='undo' && s.moves.length>=undoCount(s,seat)){
    n.request={kind:'undo',from:seat}
  } else if(action.kind==='resign' && s.moves.length>0) {
    finish(1-seat,'resign')
  } else return null
  return n
}
