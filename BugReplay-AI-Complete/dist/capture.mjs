// Capture video pixels, not the browser's controls, sidebar, or other tabs.
export function captureFrame(video, canvas) {
  if (!video || video.error || video.readyState < 2 || video.seeking ||
      !video.videoWidth || !video.videoHeight) {
    throw new Error('Wait for a video frame to appear, then capture again.')
  }
  video.pause()
  const timestamp = video.currentTime
  canvas.width = video.videoWidth
  canvas.height = video.videoHeight
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas is unavailable in this browser.')
  context.drawImage(video, 0, 0)
  return timestamp
}

export function addScreenshotButton({button, video, modal, toast}) {
  let url
  const dialog = document.querySelector('#modal')
  dialog.addEventListener('close', () => {
    if (!url) return
    URL.revokeObjectURL(url)
    url = null
    dialog.classList.remove('shotDialog')
    document.querySelector('#body').replaceChildren()
  })
  button.addEventListener('click', async () => {
    if (dialog.open) return
    const canvas = document.createElement('canvas')
    try {
      const second = captureFrame(video, canvas).toFixed(2)
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
      if (!blob) throw new Error('PNG export was unavailable for this frame.')
      if (dialog.open) return
      url = URL.createObjectURL(blob)
      dialog.classList.add('shotDialog')
      modal('Screenshot at ' + second + 's',
        '<div id="shotPreview"></div><a class="primary" id="saveShot">Download PNG</a>')
      canvas.setAttribute('aria-label', 'Captured video frame at ' + second + ' seconds')
      document.querySelector('#shotPreview').append(canvas)
      const save = document.querySelector('#saveShot')
      save.href = url
      save.download = 'BugReplay-' + second + 's.png'
      save.focus()
    } catch (error) {
      toast(error.message || 'Could not capture a frame. Try another video.')
    }
  })
}
