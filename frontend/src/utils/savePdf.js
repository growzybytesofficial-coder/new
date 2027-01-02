export function savePdf(doc, name) {
  const cap = window.Capacitor
  const files = cap?.Plugins?.BillFiles
  if (files?.save || cap?.getPlatform?.() === 'android' || /; wv\)/i.test(navigator.userAgent)) {
    const payload = { name, data: doc.output('datauristring').split(',')[1] }
    if (files?.save) return files.save(payload)
    if (cap?.nativePromise && cap.PluginHeaders?.some(plugin => plugin.name === 'BillFiles')) {
      return cap.nativePromise('BillFiles', 'save', payload)
    }
    return { updateRequired: true }
  }
  const blob = doc.output('blob')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  document.body.appendChild(link)
  try {
    link.click()
  } finally {
    link.remove()
    setTimeout(() => URL.revokeObjectURL(link.href), 60000)
  }
  return { blob, name }
}
