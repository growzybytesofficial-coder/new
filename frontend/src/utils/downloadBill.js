import { billingText } from '../../../shared/billing.mjs'
import { jsPDF } from 'jspdf'
import { autoTable } from 'jspdf-autotable'
import { getIndianStateName } from '../../../shared/invoiceTax.mjs'

const money = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const amount = value => money.format(Number(value || 0))
const navy = [17, 37, 64]
const teal = [0, 109, 102]
const slate = [72, 90, 111]

export function downloadBill({ order, rows, summary, gstRate, supply, settings }) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const date = new Date(order?.createdAt || Date.now()).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
  const title = order ? 'Order bill' : 'Cart estimate'
  const origin = getIndianStateName(rows[0].sellerStateCode)
  const gstin = settings?.storeGstin
  doc.setProperties({ title: 'IT SAATHI - ' + title })
  const text = (value, x, y, size, color, bold = false, align = 'left') => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size).setTextColor(...color)
    doc.text(String(value), x, y, { align })
  }
  const margin = { top: 36, bottom: 19, left: 12, right: 12 }
  const shipping = [order?.customerName, order?.customerPhone, order?.shippingAddress,
    order?.shippingArea, order?.shippingState, order?.shippingPincode].filter(Boolean).join(', ')
  const details = order?.billingAddress ? 'Bill to: ' + billingText(order.billingAddress) + '\nShip to: ' + shipping : shipping
  doc.setFont('helvetica', 'normal').setFontSize(9)
  const address = details ? doc.splitTextToSize(details, 180) : []
  const startY = 56 + address.length * 4
  doc.setFillColor(239, 245, 249).roundedRect(12, 34, 186, startY - 26 - 12, 2, 2, 'F')
  text('PLACE OF SUPPLY', 16, 40, 7.5, slate, true)
  text(supply, 16, 46, 9, navy, true)
  text('QUANTITY', 131, 40, 7.5, slate, true)
  text(rows.reduce((sum, r) => sum + Number(r.qty), 0), 131, 46, 10, navy, true)
  text('PRICING', 162, 40, 7.5, slate, true)
  text('GST inclusive', 162, 46, 9, teal, true)
  address.forEach((line, i) => text(line, 16, 51 + i * 4, 9, slate))
  const taxLabel = summary.some(([label]) => label.includes('IGST')) ? 'IGST' : 'GST'
  autoTable(doc, {
    margin, startY, rowPageBreak: 'avoid',
    head: [['#', 'Product / SKU', 'Qty', 'Rate', 'Taxable', taxLabel + ' %', taxLabel + ' Amt', 'Amount']],
    body: rows.map((r, i) => {
      const product = [r.name, [r.sku, r.hsn && 'HSN ' + r.hsn].filter(Boolean).join('   ')]
      if (r.originalPrice != null && r.originalPrice !== r.price) product.push('List rate ' + amount(r.originalPrice))
      if (r.instantCashback) product.push('Cashback -' + amount(r.instantCashback))
      if (r.couponDiscount) product.push('Coupon -' + amount(r.couponDiscount))
      return [i + 1, product.filter(Boolean).join('\n'), r.qty, amount(r.price),
        amount(r.taxableAmount), gstRate == null ? '-' : gstRate + '%',
        amount(r.gstAmount), amount(r.totalWithTax)]
    }),
    styles: { fontSize: 8, halign: 'right', valign: 'middle', cellPadding: 1.8, textColor: navy },
    headStyles: { fillColor: navy, textColor: 255, cellPadding: 2, minCellHeight: 9 },
    alternateRowStyles: { fillColor: [245, 248, 251] },
    columnStyles: { 0: { cellWidth: 9 }, 1: { cellWidth: 53, halign: 'left' }, 7: { fontStyle: 'bold' } },
    didParseCell: ({ section, column, cell }) => {
      if (section === 'head' && column.index === 1) cell.styles.halign = 'left'
    },
  })
  const height = summary.length * 7 + 3
  let y = doc.lastAutoTable.finalY + 6
  if (y + height > 277) { doc.addPage(); y = 36 }
  text('TAX DETAILS', 12, y + 5, 8, teal, true)
  text('GST is included in the amount shown.', 12, y + 12, 8.5, navy)
  text('All amounts are in Indian rupees (INR).', 12, y + 17, 8.5, slate)
  if (!order) text('Estimate only. This is not a tax invoice.', 12, y + 24, 8, slate)
  summary.forEach(([label, value], index) => {
    const final = index === summary.length - 1
    const top = y + index * 7
    if (final) doc.setFillColor(...teal).roundedRect(102, top, 96, 10, 1.5, 1.5, 'F')
    const color = final ? [255, 255, 255] : navy
    text(label, 105, top + (final ? 6.5 : 4.8), final ? 11 : 9, color, final)
    text(amount(value), 195, top + (final ? 6.5 : 4.8), final ? 11 : 9, color, true, 'right')
  })
  const count = doc.getNumberOfPages()
  for (let page = 1; page <= count; page++) {
    doc.setPage(page)
    doc.setFillColor(...teal).rect(0, 0, 210, 2, 'F')
    text('IT SAATHI', 12, 16, 20, navy, true)
    text([origin, gstin && 'GSTIN ' + gstin].filter(Boolean).join('   /   '), 12, 23, 8, slate)
    text(title.toUpperCase(), 198, 15, 13, teal, true, 'right')
    text([order?.orderId, date].filter(Boolean).join('   /   '), 198, 23, 9, navy, false, 'right')
    doc.setDrawColor(212, 221, 229).line(12, 29, 198, 29).line(12, 282, 198, 282)
    text('IT SAATHI    /    ' + title, 12, 289, 8, slate)
    text('Page ' + page + ' of ' + count, 198, 289, 8, slate, false, 'right')
  }
  const name = 'IT-Saathi-' + (order ? 'Order-' + order.orderId : 'Cart-estimate').replace(/[^a-z0-9_-]+/gi, '-') + '.pdf'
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
