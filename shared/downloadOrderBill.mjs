export async function downloadOrderBill(response, order) {
  const ext = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png' }[response.headers.get('content-type')?.split(';')[0]]
  if (!response.ok || !ext) throw new Error('Bill unavailable. Please refresh and try again.')
  const url = URL.createObjectURL(await response.blob())
  const link = document.createElement('a')
  link.href = url
  link.download = (order.billName + ' - ' + order.orderId).replace(/[^a-zA-Z0-9 _.-]/g, '_') + '.' + ext
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
