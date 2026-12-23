(() => {
  let quietUntil = 0
  function video() {
    return [...document.querySelectorAll('video')].filter(v => v.readyState && v.clientWidth)
      .sort((a,b) => b.clientWidth - a.clientWidth)[0]
  }
  function read() {
    const v = video(), id = location.pathname.match(/^\/watch\/(\d+)/)?.[1]
    return v && id ? {id, time:v.currentTime, paused:v.paused, loading:v.seeking || v.readyState < 3} : null
  }
  for (const name of ['play','pause','seeked']) {
    document.addEventListener(name, e => {
      if (e.target !== video() || Date.now() < quietUntil) return
      chrome.runtime.sendMessage({event:read()}).catch(() => {})
    }, true)
  }
  chrome.runtime.onMessage.addListener((msg, sender, reply) => {
    const state = read(), v = video()
    if (msg.read) { reply(state); return }
    if (!state || state.id !== msg.id) { reply(false); return }
    quietUntil = Date.now() + 650
    if (Number.isFinite(msg.seek) && msg.seek >= 0 && msg.seek <= 86400) {
      const fallback = document.dispatchEvent(new CustomEvent('syncflix-seek', {
        detail:msg.seek, cancelable:true
      }))
      if (fallback) v.currentTime = msg.seek
    }
    if (msg.paused) v.pause()
    else if (v.paused) {
      v.play().then(() => reply(true), () => reply(false))
      return true
    }
    reply(true)
  })
})()
