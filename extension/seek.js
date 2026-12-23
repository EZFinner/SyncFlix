// Netflix manages its own media timeline. Never expose arbitrary page methods.
document.addEventListener('syncflix-seek', event => {
  const seconds = event.detail
  if (!Number.isFinite(seconds) || seconds < 0 || seconds > 86400) return
  try {
    const api = window.netflix.appContext.state.playerApp.getAPI().videoPlayer
    const ids = api.getAllPlayerSessionIds()
    if (ids.length !== 1) return
    api.getVideoPlayerBySessionId(ids[0]).seek(Math.round(seconds * 1000))
    event.preventDefault()
  } catch { /* Fall back to HTMLMediaElement. */ }
})
