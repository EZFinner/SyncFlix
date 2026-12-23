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
  function catalog() {
    const ids = new Set()
    for (const a of document.querySelectorAll('a[href]')) {
      let url
      try { url = new URL(a.href,location.href) } catch { continue }
      if (url.origin !== location.origin) continue
      const id = url.searchParams.get('jbv') || url.pathname.match(/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?(?:watch|title)\/(\d+)\/?$/i)?.[1]
      if (id && /^\d{1,16}$/.test(id)) ids.add(id)
    }
    for (const card of document.querySelectorAll('.title-card [data-video-id], .title-card[data-video-id]')) {
      const id = card.getAttribute('data-video-id')
      if (/^\d{1,16}$/.test(id)) ids.add(id)
    }
    if (!ids.size) {
      for (const card of document.querySelectorAll('.title-card [data-ui-tracking-context]')) {
        try {
          const meta = JSON.parse(decodeURIComponent(card.getAttribute('data-ui-tracking-context')))
          const id = String(meta.video_id ?? meta.videoId)
          if (/^\d{1,16}$/.test(id)) ids.add(id)
        } catch { /* Skip cards without a recognized title ID. */ }
      }
    }
    return [...ids]
  }
  chrome.runtime.onMessage.addListener((msg, sender, reply) => {
    if (msg.page) { reply(location.pathname); return }
    if (msg.catalog) {
      reply(location.pathname === '/browse/genre/'+msg.catalog ? catalog() : null)
      return
    }
    if (msg.go) {
      if (!/^\/(?:watch|browse\/genre)\/\d{1,16}$/.test(msg.go)) { reply(false); return }
      reply(true)
      location.assign('https://www.netflix.com'+msg.go)
      return
    }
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
