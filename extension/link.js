import {mailbox, makeCode} from './core.js'

// One negotiation per attempt. Include a fresh nonce from each side
// so late answers cannot be applied to a replacement connection.
export async function connect(code, host, status, ready, options = {}) {
  const box = await mailbox(code)
  const service = options.service || 'ntfy.sh'
  const iceServers = options.iceServers || [{urls:'stun:stun.l.google.com:19302'}]
  let current, failures = 0
  function attempt() {
    const me = makeCode()
    const pc = new RTCPeerConnection({iceServers})
    const socket = new WebSocket('wss://' + service + '/' + box.topic + '/ws')
    let peer, channel, done = false, connected = false, timer, grace, hello
    current = pc
    status(host ? 'Esperando a la otra persona…' : 'Buscando al anfitrión…')
    function retry(reason) {
      if (done) return
      done = true
      clearTimeout(timer)
      clearTimeout(grace)
      clearInterval(hello)
      socket.close()
      channel?.close()
      pc.close()
      const wait = Math.min(30, 3 * 2 ** Math.min(failures++, 4))
      status(reason + ' · Reintento en ' + wait + ' s')
      setTimeout(attempt, wait * 1000)
    }
    async function publish(data) {
      const body = await box.seal({...data, from:me})
      if (done || connected) return
      if (body.length > 4050) throw Error('Oferta demasiado grande')
      const res = await fetch('https://' + service + '/' + box.topic, {
        method:'POST', headers:{'X-Cache':'no','X-Firebase':'no'}, body,
        credentials:'omit', signal:AbortSignal.timeout(10000)
      })
      if (!res.ok) throw Error('Señalización no disponible')
    }
    function attach(dc) {
      if (channel || dc.label !== 'syncflix') { dc.close(); return }
      channel = dc
      dc.onclose = () => retry('Canal cerrado')
      dc.onopen = () => {
        if (done) return
        connected = true
        clearInterval(hello)
        failures = 0
        clearTimeout(timer)
        socket.close()
        ready(dc)
      }
    }
    pc.ondatachannel = e => attach(e.channel)
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') retry('Falló la conexión directa')
      if (pc.connectionState === 'disconnected') {
        status('Reconectando…')
        clearTimeout(grace)
        grace = setTimeout(() => retry('Sin conexión'), 8000)
      }
      if (pc.connectionState === 'connected') clearTimeout(grace)
    }
    async function describe() {
      await pc.setLocalDescription()
      if (pc.iceGatheringState !== 'complete') await new Promise(resolve => {
        const limit = setTimeout(resolve, 5500)
        pc.onicegatheringstatechange = () => {
          if (pc.iceGatheringState === 'complete') { clearTimeout(limit); resolve() }
        }
      })
      await publish({to:peer, type:pc.localDescription.type, sdp:pc.localDescription.sdp})
    }
    socket.onclose = () => { if (!connected) retry('Señalización interrumpida') }
    timer = setTimeout(() => retry('Tiempo agotado'), 20000)
    socket.onmessage = async event => {
      if (done || connected) return
      let envelope, data
      try {
        envelope = JSON.parse(event.data)
        if (envelope.event === 'open') {
          clearTimeout(timer)
          if (!host) {
            timer = setTimeout(() => retry('Sin respuesta. Revisa el código y la ventana del anfitrión'), 30000)
            await publish({type:'hello'})
            hello = setInterval(() => {
              if (!peer && !done) publish({type:'hello'}).catch(() => retry('Sin respuesta'))
            }, 6000)
          }
          return
        }
        if (envelope.event !== 'message') return
        try { data = await box.open(envelope.message) } catch { return }
        if (done || connected || !data || data.from === me || !/^[a-f0-9]{32}$/.test(data.from)) return
        if (host && !peer && data.type === 'hello') {
          peer = data.from
          status('Conectando…')
          timer = setTimeout(() => retry('Sin respuesta'), 24000)
          attach(pc.createDataChannel('syncflix'))
          await describe()
        } else if (data.to === me && typeof data.sdp === 'string' && !/^m=(audio|video)/m.test(data.sdp)) {
          if (!host && !peer && data.type === 'offer') {
            peer = data.from
            clearInterval(hello)
            status('Conectando…')
            await pc.setRemoteDescription(data)
            await describe()
          } else if (host && peer === data.from && data.type === 'answer' && pc.signalingState === 'have-local-offer') {
            await pc.setRemoteDescription(data)
          }
        }
      } catch { retry('No se pudo enlazar') }
    }
  }
  attempt()
  return () => current?.close()
}
