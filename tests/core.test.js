import test from 'node:test'
import assert from 'node:assert/strict'
import {makeCode,mailbox,plan} from '../extension/core.js'
import {session} from '../extension/session.js'
const s = {id:'123',time:10,paused:false}
test('no corrige desfases pequeños',()=>assert.deepEqual(plan(s,{...s,time:10.4}),{}))
test('pausa sin salto',()=>assert.deepEqual(plan(s,{...s,paused:true}),{id:s.id,paused:true}))
test('compensa la latencia al saltar',()=>assert.equal(plan(s,{...s,time:25},.1).seek,25.1))
test('descarta episodios distintos y tiempos inválidos',()=>{
  for (const bad of [{id:'456'},{time:NaN},{time:-1},{paused:'yes'}]) assert.equal(plan(s,{...s,...bad}),null)
})
test('clave privada y mensajes autenticados',async()=>{
  const code = makeCode(), a = await mailbox(code), b = await mailbox(code)
  const packet = await a.seal(s)
  assert.equal(a.topic,b.topic)
  assert.deepEqual(await b.open(packet),s)
  await assert.rejects((await mailbox(makeCode())).open(packet))
  await assert.rejects(mailbox('bad'))
})
for(const shared of [true,false]) test('dos clientes, control compartido = '+shared, async()=>{
  const pair = [new EventTarget(),new EventTarget()]
  const states = [s,{...s,time:50,paused:true}]
  const wait = () => new Promise(resolve=>setImmediate(resolve))
  let count = 0
  pair.forEach((dc,i)=>{
    dc.readyState = 'open'
    dc.bufferedAmount = 0
    dc.send = data => { count++; queueMicrotask(()=>pair[1-i].onmessage({data})) }
  })
  const events = pair.map((dc,i)=>session(dc,!i,shared,async()=>states[i],async cmd=>{
    states[i] = {...states[i],time:cmd.seek ?? states[i].time,paused:cmd.paused}
    events[i](states[i])
    return true
  },()=>{},()=>{}))
  try {
    await wait()
    assert.equal(states[1].paused,false)
    assert.ok(Math.abs(states[1].time-10)<.2)
    events[1]({...s,paused:true})
    await wait()
    assert.equal(states[0].paused,shared)
    assert.ok(count<10)
  } finally { pair.forEach(dc=>dc.dispatchEvent(new Event('close'))) }
})
