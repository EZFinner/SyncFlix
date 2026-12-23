import {valid,plan} from './core.js'

export function session(dc, host, shared, read, apply, status, mode, follow) {
  let target, delay = 0, busy = false, pending, lastEvent = -Infinity
  const send = msg => {
    if (dc.readyState === 'open' && dc.bufferedAmount < 16384) dc.send(JSON.stringify(msg))
  }
  function localEvent(state) {
    if ((!host && follow && state?.id !== target) || !valid(state) || busy || !(host || shared)) return
    lastEvent = performance.now()
    send({state,shared})
  }
  async function receive(remote) {
    if (busy) { pending = remote; return }
    busy = true
    try {
      const local = await read()
      if (dc.readyState !== 'open') return
      if (!host && follow) {
        target = remote.id
        if (!await follow(remote.id,local)) return
      }
      const command = plan(local, remote, delay)
      if (!command) { status('Abre el mismo episodio en ambos equipos.'); return }
      if (command.id && !(await apply(command))) {
        status('Pulsa reproducir en Netflix para habilitar el video.')
        return
      }
      status('En línea · ' + Math.round(delay * 2000) + ' ms de ida y vuelta')
    } finally {
      busy = false
      if (pending) { const next = pending; pending = null; void receive(next) }
    }
  }
  dc.onmessage = e => {
    if (typeof e.data !== 'string' || e.data.length > 1024) return
    let msg
    try { msg = JSON.parse(e.data) } catch { return }
    if (!msg) return
    if (Number.isFinite(msg.ping)) { send({pong:msg.ping}); return }
    if (Number.isFinite(msg.pong)) {
      delay = Math.max(0, Math.min(1,(performance.now()-msg.pong)/2000))
      return
    }
    if (msg.wait && !host) {
      status('En sala · el anfitrión está eligiendo')
      return
    }
    if (!valid(msg.state)) return
    if (!host) { shared = msg.shared === true; mode(shared) }
    if (host && !shared) return
    if (msg.beat && performance.now()-lastEvent < 750) return
    void receive(msg.state)
  }
  async function tick() {
    send({ping:performance.now()})
    if (host && !busy) {
      const state = await read()
      if (valid(state)) {
        send({state,shared,beat:true})
        status('En línea · ' + Math.round(delay * 2000) + ' ms de ida y vuelta')
      } else {
        send({wait:true})
        status('En sala · elige una película en Netflix o prueba tu suerte')
      }
    }
  }
  const timer = setInterval(tick,2000)
  dc.addEventListener('close', () => clearInterval(timer))
  void tick()
  return localEvent
}
