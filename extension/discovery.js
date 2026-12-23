import {makeCode} from './core.js'

export const genres = {
  'Acción y aventura':1365, Comedia:6548, 'Ciencia ficción y fantasía':1492,
  Drama:5763, Romance:8883, Suspenso:8933, Terror:8711, 'Infantiles y familiares':783
}

export function choose(ids, previous, random = Math.random) {
  const pool = [...new Set(ids.filter(id=>typeof id === 'string' && /^\d{1,16}$/.test(id)))]
  const fresh = pool.filter(id=>!previous.has(id))
  if (!fresh.length) previous.clear()
  const options = fresh.length ? fresh : pool
  const id = options[Math.floor(random()*options.length)]
  if (id) previous.add(id)
  return id
}

// A short checksum catches transcription errors. The secret remains 128 bits.
export async function invite(key = makeCode()) {
  const bytes = await crypto.subtle.digest('SHA-256',new TextEncoder().encode('invite:'+key))
  const check = [...new Uint8Array(bytes,0,3)].map(v=>v.toString(16).padStart(2,'0')).join('')
  return 'SF1-' + key + '-' + check
}
export async function parseCode(input) {
  const value = input.trim().toLowerCase()
  if (/^[a-f0-9]{32}$/.test(value)) return value
  const key = value.match(/^sf1-([a-f0-9]{32})-[a-f0-9]{6}$/)?.[1]
  return key && (await invite(key)).toLowerCase() === value ? key : null
}

export function follower(open, now = Date.now) {
  let target, started, failed
  return async function follow(id, local, retry = false) {
    if (typeof id !== 'string' || !/^\d{1,16}$/.test(id)) return 'invalid'
    if (target !== id || retry) {
      target = id
      failed = false
      started = now()
      if (local?.id !== id) failed = !await open(id)
    }
    if (local?.id === id) return 'ready'
    return failed || now()-started >= 18000 ? 'blocked' : 'opening'
  }
}
