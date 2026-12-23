import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {invite,parseCode,choose,follower,genres} from '../extension/discovery.js'
import {session} from '../extension/session.js'

test('invitaciones, errores de copia y compatibilidad con 0.1.0',async()=>{
  const key = 'a'.repeat(32)
  const token = await invite(key)
  assert.equal(await parseCode(' '+token.toUpperCase()+' '),key)
  assert.equal(await parseCode(token.replace('aa','ba')),null)
  assert.equal(await parseCode(token.slice(1)),null)
  assert.equal(await parseCode(key),key)
})
test('sorteo sin duplicados, catálogo vacío y nuevo ciclo',()=>{
  const history = new Set()
  const ids = ['17','17','32','https://example.org','42/']
  assert.equal(choose(ids,history,()=>0),'17')
  assert.equal(choose(ids,history,()=>0),'32')
  assert.equal(choose(ids,history,()=>0),'17')
  assert.equal(choose([],history),undefined)
  assert.equal(Object.keys(genres).length,8)
})
test('título bloqueado no se recarga en bucle y permite reintentar',async()=>{
  const opened = []
  let time = 0
  const follow = follower(async id=>opened.push(id),()=>time)
  assert.equal(await follow('321',null),'opening')
  time = 19000
  assert.equal(await follow('321',null),'blocked')
  assert.deepEqual(opened,['321'])
  assert.equal(await follow('321',null,true),'opening')
  assert.equal(await follow('321',{id:'321'}),'ready')
  assert.equal(await follow('https://example.org',null),'invalid')
  assert.deepEqual(opened,['321','321'])
})
test('el invitado abre el título, recibe su posición y sigue un cambio de película',async()=>{
  const dc = Object.assign(new EventTarget(),{readyState:'open',bufferedAmount:0,send(){}})
  const opened = [], commands = []
  const follow = follower(async id=>opened.push(id))
  let local = null
  session(dc,false,false,async()=>local,async cmd=>commands.push(cmd),()=>{},()=>{},
    async(id,state)=>(await follow(id,state))==='ready')
  const send = async id=>{
    dc.onmessage({data:JSON.stringify({state:{id,time:93,paused:true},beat:true})})
    await new Promise(resolve=>setImmediate(resolve))
  }
  try {
    await send('77')
    await send('77')
    assert.equal(commands.length,0)
    local = {id:'77',time:0,paused:false}
    await send('77')
    assert.deepEqual(commands,[{id:'77',paused:true,seek:93}])
    await send('99')
    assert.deepEqual(opened,['77','99'])
  } finally { dc.dispatchEvent(new Event('close')) }
})
test('catálogo en Netflix, filtros de origen y navegación limitada',()=>{
  const location = new URL('https://www.netflix.com/browse/genre/6548')
  let handler,dest
  location.assign = url=>{dest=url}
  const hrefs = ['/watch/12?trackId=5','/title/34','/browse?jbv=56','/watch/12','https://example.org/watch/99','/browse/genre/12']
  const document = {addEventListener(){},querySelectorAll:sel=>sel==='a[href]'?hrefs.map(href=>({href})):[]}
  const chrome = {runtime:{onMessage:{addListener:fn=>{handler=fn}}}}
  vm.runInNewContext(readFileSync(new URL('../extension/player.js',import.meta.url),'utf8'),{location,document,chrome,URL})
  function call(msg) { let value; handler(msg,{},x=>{value=x});return value }
  assert.equal(call({catalog:8711}),null)
  assert.deepEqual([...call({catalog:6548})],['12','34','56'])
  assert.equal(call({go:'//example.org/watch/1'}),false)
  assert.equal(dest,undefined)
  assert.equal(call({go:'/watch/34'}),true)
  assert.equal(dest,'https://www.netflix.com/watch/34')
})
