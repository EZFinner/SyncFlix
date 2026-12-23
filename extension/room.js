import {genres,choose,invite,parseCode,follower} from './discovery.js'
import {connect} from './link.js'
import {session} from './session.js'

const $ = id => document.getElementById(id)
const tab = Number(new URLSearchParams(location.search).get('tab'))
const status = text => { $('status').textContent = text }
const mode = shared => { $('mode').textContent = shared ? 'Control compartido' : 'Control exclusivo del anfitrión' }
const message = data => chrome.tabs.sendMessage(tab,data).catch(() => null)
const read = () => message({read:true})
const openTitle = id => message({go:'/watch/'+id})
const follow = follower(openTitle)
let event, target, starting = false
async function syncTitle(id, local, retry = false) {
  target = id
  const state = await follow(id,local,retry)
  $('retry').hidden = state !== 'blocked'
  if (state === 'blocked') status('No se pudo abrir. Revisa tu sesión, perfil y disponibilidad del título.')
  if (state === 'opening') status('Abriendo la película del anfitrión…')
  return state === 'ready'
}
$('retry').onclick = async () => syncTitle(target,await read(),true)
chrome.runtime.onMessage.addListener((msg, sender) => {
  if (sender.tab?.id === tab && msg.event) event?.(msg.event)
})
chrome.tabs.onRemoved.addListener(id => { if (id === tab) window.close() })
async function start(host) {
  if (starting) return
  starting = true
  const token = host ? await invite() : $('code').value
  const code = await parseCode(token)
  if (!code) {
    starting = false
    return status('Código incorrecto o incompleto. Vuelve a copiarlo.')
  }
  if (!await message({page:true})) {
    starting = false
    return status('Abre Netflix, recarga la página y usa la extensión desde esa pestaña.')
  }
  $('shuffle').hidden = !host
  $('lobby').hidden = true
  $('room').hidden = false
  $('role').textContent = host ? 'Tu sala' : 'Sala de dos'
  $('invite').value = token.trim()
  const shared = host && $('shared').checked
  if (host) mode(shared)
  else $('copy').hidden = true
  try {
    await connect(code,host,status,dc => {
      status('Conectado · esperando el video')
      event = session(dc,host,shared,read,message,status,mode,syncTitle)
    })
  } catch { status('No se pudo conectar. Sal de la sala y vuelve a intentarlo.') }
}
$('create').onclick = () => start(true)
$('join').onclick = () => start(false)
$('leave').onclick = () => window.close()
$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('invite').value)
    $('copy').textContent = 'Copiado'
    setTimeout(() => { $('copy').textContent = 'Copiar código' },1800)
  } catch { $('invite').select(); status('Copia el código seleccionado.') }
}
$('code').onkeydown = e => { if (e.key === 'Enter') start(false) }
const previous = new Set()
for (const [name,id] of Object.entries(genres)) $('genre').add(new Option(name,id))
const wait = ms => new Promise(resolve=>setTimeout(resolve,ms))
$('lucky').onclick = async () => {
  const genre = $('genre').value
  const result = text => { $('result').textContent = text }
  const path = '/browse/genre/'+genre
  const page = await message({page:true})
  if (!page) return result('Abre la extensión desde Netflix y elige tu perfil.')
  for (const key of ['lucky','genre','create','join','code']) $(key).disabled = true
  try {
    result('Buscando películas en tu catálogo…')
    if (page !== path && !await message({go:path})) return result('No pude abrir el género. Recarga Netflix.')
    let ids = []
    for (let i=0; i<25; i++) {
      await wait(600)
      const found = await message({catalog:genre})
      if (found?.length) ids = found
      if (ids.length >= 8 || (i >= 7 && ids.length)) break
    }
    if (await message({page:true}) !== path || !ids.length) {
      return result('No encontré películas. Revisa tu perfil o prueba otro género.')
    }
    const id = choose(ids,previous)
    if (!id || !await openTitle(id)) return result('No pude abrir la película. Prueba de nuevo.')
    result('Selección entre '+ids.length+' títulos. Pulsa de nuevo para cambiar.')
  } finally {
    for (const key of ['lucky','genre','create','join','code']) $(key).disabled = false
  }
}
message({page:true}).then(page => {
  if (!starting) status(page ? 'Netflix listo' : 'Abre SyncFlix desde Netflix y elige tu perfil.')
})
