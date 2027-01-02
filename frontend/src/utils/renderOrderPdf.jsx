import React from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { jsPDF } from 'jspdf'
import { toCanvas } from 'html-to-image'
import OrderInvoice from '../../../shared/OrderInvoice.jsx'
import { savePdf } from './savePdf.js'

export async function renderOrderPdf(data, print) {
  const host = document.createElement('div')
  host.id = 'order-pdf-host'
  document.body.appendChild(host)
  const root = createRoot(host)
  try {
    flushSync(() => root.render(<OrderInvoice {...data} />))
    const sheet = host.firstElementChild
    await Promise.all([...sheet.querySelectorAll('img')].map(img => img.decode()))
    await document.fonts.ready
    if (print) return window.print()

    const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
    const width = sheet.offsetWidth
    const height = sheet.scrollHeight
    const pageHeight = Math.floor(width * 281 / 198)
    const top = sheet.getBoundingClientRect().top
    const blocks = [...sheet.querySelectorAll('tr, :scope > .grid, :scope > div:first-child, :scope > div:last-child')]
      .map(node => node.getBoundingClientRect())
    // Keep the signature and footer together when the last page is nearly full.
    blocks[blocks.length - 2] = { top: blocks.at(-2).top, bottom: top + height }
    // Render one page at a time to stay within mobile canvas limits.
    for (let offset = 0; offset < height;) {
      let end = height - offset < pageHeight * 1.10 ? height : offset + pageHeight
      const split = blocks.find(box => box.top - top < end && box.bottom - top > end && box.top - top > offset + 1)
      if (split) end = Math.floor(split.top - top)
      const page = document.createElement('div')
      page.style.cssText = 'overflow:hidden;background:white;width:' + width + 'px;height:' + (end - offset) + 'px'
      const clone = sheet.cloneNode(true)
      clone.style.marginTop = -offset + 'px'
      page.appendChild(clone)
      host.appendChild(page)
      const canvas = await toCanvas(page, { pixelRatio: 2, backgroundColor: '#fff', skipFonts: true })
      page.remove()
      if (offset) doc.addPage()
      const scale = Math.min(198 / width, 281 / (end - offset))
      doc.addImage(canvas.toDataURL('image/jpeg', 0.96), 'JPEG', (210 - width * scale) / 2, 8, width * scale, (end - offset) * scale)
      offset = end
    }
    return savePdf(doc, 'IT-Saathi-' + data.invoiceData.invoiceNumber.replace(/[^a-z0-9_-]+/gi, '-') + '.pdf')
  } finally {
    root.unmount()
    host.remove()
  }
}
