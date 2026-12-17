import {start,step,five,turn,black} from './rules.js'
import assert from 'node:assert/strict'
let g=start("a","b")
const move=(pos)=>{g=step(g,g.players[turn(g)],{kind:'move',pos,rev:g.rev});assert.ok(g)}
const act=(id,kind)=>{g=step(g,id,{kind,rev:g.rev});assert.ok(g)}
for(let d of [1,15,14,16]){
 g=start('a','b')
 for(let i=0;i<4;i++){move(37+i*d);move(190+i)}
 move(37+4*d)
 assert.equal(g.end.winner,0);assert.equal(g.end.line.length,5)
 assert.equal(step(g,'b',{kind:'move',pos:120,rev:g.rev}),null)
 act('b','again');act('a','accept');assert.equal(black(g),1);assert.equal(g.score[0],1)
}
g=start('a','b')
for(let p of [12,100,13,101,14,102,15,103,16])move(p)
assert.equal(g.end,null)
act('b','undo');act('a','accept');assert.equal(g.moves.length,7)
act('a','undo');act('b','accept');assert.equal(g.moves.length,6)
act('a','resign');assert.equal(g.end.winner,1)
assert.equal(five([30,114,31,112,32,116,34,120,35,125,33]).length,6)
g=start("a","b")
assert.equal(step(g,'b',{kind:'move',pos:7,rev:1}),null)
move(200)
assert.equal(step(g,'b',{kind:'move',pos:200,rev:2}),null)
assert.equal(step(g,'b',{kind:'move',pos:101,rev:1}),null)
assert.equal(step(g,'b',{kind:'move',pos:-1,rev:2}),null)
assert.equal(step(g,'x',{kind:'move',pos:101,rev:2}),null)
console.log('all rules passed')

// A full board without a winning row. Adjacent rows invert pairs of stones.
g=start('a','b')
const groups=[[],[]]
for(let pos=0;pos<225;pos++){
  const stripe=(pos%15+2*Math.floor(pos/15))%4
  groups[stripe<2?0:1].push(pos)
}
for(let i=0;i<225;i++)move(groups[i%2].shift())
assert.equal(g.end.type,'draw')
assert.deepEqual(g.score,[0,0])
act('b','again');act('a','accept')
assert.equal(g.round,2)
assert.equal(turn(g),1)
assert.deepEqual(g.moves,[])
console.log('draw and rematch passed')
