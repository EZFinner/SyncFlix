export function valid(s) {
  return s && typeof s.id === 'string' && /^\d{1,16}$/.test(s.id) &&
    Number.isFinite(s.time) && s.time >= 0 && s.time <= 86400 &&
    typeof s.paused === 'boolean'
}

export function plan(local, remote, delay = 0) {
  if (!valid(local) || !valid(remote) || local.id !== remote.id) return null
  const target = Math.min(86400, remote.time + (remote.paused || remote.loading ? 0 : Math.min(delay, 1)))
  const seek = Math.abs(local.time - target) > (remote.paused ? 0.25 : 0.85)
  if (!seek && local.paused === remote.paused) return {}
  return {id:local.id, paused:remote.paused, ...(seek ? {seek:target} : {})}
}

export function makeCode() {
  return [...crypto.getRandomValues(new Uint8Array(16))]
    .map(x => x.toString(16).padStart(2,'0')).join('')
}

export async function mailbox(code) {
  if (!/^[0-9a-f]{32}$/.test(code)) throw Error('Código inválido')
  const bytes = Uint8Array.from(code.match(/../g), x => parseInt(x,16))
  const key = await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt','decrypt'])
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  const topic = 'sf-' + [...new Uint8Array(hash,0,24)].map(x => x.toString(16).padStart(2,'0')).join('')
  return {
    topic,
    async seal(data) {
      const iv = crypto.getRandomValues(new Uint8Array(12))
      const plain = new TextEncoder().encode(JSON.stringify(data))
      const result = await crypto.subtle.encrypt({name:'AES-GCM',iv}, key, plain)
      return btoa(String.fromCharCode(...iv,...new Uint8Array(result)))
    },
    async open(text) {
      if (typeof text !== 'string' || text.length > 4096) throw Error('Mensaje inválido')
      const raw = Uint8Array.from(atob(text), c => c.charCodeAt(0))
      const result = await crypto.subtle.decrypt({name:'AES-GCM',iv:raw.slice(0,12)},key,raw.slice(12))
      return JSON.parse(new TextDecoder().decode(result))
    }
  }
}
