import {makeCode, valid} from './core.js'
import {connect} from './link.js'
import {session} from './session.js'

const $ = id => document.getElementById(id)
const tab = Number(new URLSearchParams(location.search).get('tab'))
const status = text => { $('status').textContent = text }
const mode = shared => { $('mode').textContent = shared ? 'Control compartido' : 'Control exclusivo del anfitrión' }
const message = data => chrome.tabs.sendMessage(tab,data).catch(() => null)
const read = () => message({read:true})
let event
chrome.runtime.onMessage.addListener((msg, sender) => {
  if (sender.tab?.id === tab && msg.event) event?.(msg.event)
})
chrome.tabs.onRemoved.addListener(id => { if (id === tab) window.close() })
async function start(host) {
  const code = host ? makeCode() : $('code').value.trim().toLowerCase()
  if (!/^[a-f0-9]{32}$/.test(code)) return status('Revisa el código de 32 caracteres.')
  if (!valid(await read())) return status('Abre un episodio y recarga Netflix. Luego abre SyncFlix desde esa pestaña.')
  $('lobby').hidden = true
  $('room').hidden = false
  $('role').textContent = host ? 'Tu sala' : 'Sala de dos'
  $('invite').value = code
  const shared = host && $('shared').checked
  if (host) mode(shared)
  try {
    await connect(code,host,status,dc => {
      status('Conectado · esperando el video')
      event = session(dc,host,shared,read,message,status,mode)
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
read().then(s => status(valid(s) ? 'Netflix listo' : 'Abre SyncFlix desde un video de Netflix.'))
