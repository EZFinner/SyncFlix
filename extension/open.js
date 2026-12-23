chrome.action.onClicked.addListener(async tab => {
  const url = chrome.runtime.getURL('room.html?tab=' + tab.id)
  const existing = (await chrome.tabs.query({})).find(t => t.url === url)
  if (existing) {
    await chrome.tabs.update(existing.id, {active:true})
    await chrome.windows.update(existing.windowId, {focused:true})
  } else {
    await chrome.windows.create({url, type:'popup', width:424, height:730})
  }
})
