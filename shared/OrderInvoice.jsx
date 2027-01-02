import React from 'react'
import Logo from '../admin/src/components/Logo.jsx'
import { numberToWordsINR } from '../admin/src/utils/numberToWords.js'

export default function OrderInvoice({ invoiceData, totals, invoiceStateCode, placeOfSupplyLabel, invoicePrintRef }) {
  return (
          <div
            id="tax-invoice-printable"
            ref={invoicePrintRef}
            className="w-full max-w-[850px] bg-white p-8 sm:p-12 shadow-2xl border border-slate-200 text-slate-900 font-sans text-[12px] leading-tight print:m-0 print:w-full print:max-w-none print:p-6 print:shadow-none print:border-none print:text-black"
          >
            {/* INVOICE HEADER */}
            <div className="border-b-2 border-slate-900 pb-5">
              <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                {/* Company Logo & details */}
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <Logo variant="horizontal" size="md" showTagline={false} />
                  </div>
                  <div>
                    <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 uppercase">
                      {invoiceData.companyName}
                    </h1>
                    <p className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                      {invoiceData.companyTagline}
                    </p>
                  </div>
                  <p className="text-xs text-slate-600 max-w-sm pt-0.5">
                    {invoiceData.companyAddress}
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-slate-700 pt-0.5">
                    <span>GST: <span className="font-mono">{invoiceData.companyGstin}</span></span>
                  </div>
                  <div className="text-[11px] text-slate-600 font-semibold">
                    Phone: {invoiceData.companyPhone} &nbsp;|&nbsp; Email: {invoiceData.companyEmail}
                  </div>
                </div>

                {/* Big Tax Invoice Badge & Meta */}
                <div className="text-left sm:text-right space-y-1 self-stretch sm:self-auto">
                  <div className="inline-block bg-slate-900 text-white px-4 py-1.5 rounded-lg text-sm font-black tracking-wider uppercase">
                    Order PDF
                  </div>
                  <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                    Original for Recipient
                  </div>
                  <div className="pt-2 text-xs space-y-1">
                    <div><span className="text-slate-500 font-semibold">Invoice No:</span> <span className="font-mono font-black text-slate-900">{invoiceData.invoiceNumber}</span></div>
                    <div><span className="text-slate-500 font-semibold">Invoice Date:</span> <span className="font-bold">{invoiceData.invoiceDate}</span></div>
                    <div><span className="text-slate-500 font-semibold">Order ID:</span> <span className="font-mono font-bold">{invoiceData.orderId}</span></div>
                    <div><span className="text-slate-500 font-semibold">Place of Supply:</span> <span className="font-bold">{placeOfSupplyLabel || 'State not specified'}</span></div>
                  </div>
                </div>
              </div>
            </div>

            {/* BUYER / SHIPPER SECTION */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-b border-slate-200 text-xs">
              {/* Billed to */}
              <div className="space-y-1 bg-slate-50/60 p-3.5 rounded-xl border border-slate-100">
                <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Details of Receiver (Billed To)
                </div>
                <div className="font-black text-slate-900 text-sm">{invoiceData.billingName}</div>
                {invoiceData.billingCompany && (
                  <div className="font-bold text-slate-700">{invoiceData.billingCompany}</div>
                )}
                {invoiceData.billingGstin && (
                  <div className="font-bold text-red-700 font-mono text-[11px]">
                    GSTIN: {invoiceData.billingGstin}
                  </div>
                )}
                <div className="text-slate-600">{invoiceData.billingStreet}</div>
                <div className="text-slate-600">{invoiceData.billingCityPin}</div>
                <div className="text-slate-600">State: {invoiceData.billingState}</div>
                <div className="text-slate-600 font-medium">Contact: {invoiceData.billingPhone} | {invoiceData.billingEmail}</div>
              </div>

              {/* Shipped to */}
              <div className="space-y-1 bg-slate-50/60 p-3.5 rounded-xl border border-slate-100">
                <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Details of Consignee (Shipped To)
                </div>
                <div className="font-black text-slate-900 text-sm">{invoiceData.shippingName || invoiceData.billingName}</div>
                {invoiceData.shippingCompany && (
                  <div className="font-bold text-slate-700">{invoiceData.shippingCompany}</div>
                )}
                <div className="text-slate-600">{invoiceData.shippingStreet || invoiceData.billingStreet}</div>
                <div className="text-slate-600">{invoiceData.shippingCityPin || invoiceData.billingCityPin}</div>
                <div className="text-slate-600">State: {invoiceData.shippingState || invoiceData.billingState} (Code: {invoiceStateCode || '—'})</div>
                <div className="text-slate-600 font-medium">Payment Terms: <span className="font-bold text-slate-900">{invoiceData.paymentMethod}</span></div>
                <div className="text-slate-600 font-medium">Reverse Charge: <span className="font-bold">{invoiceData.reverseCharge || 'No'}</span></div>
              </div>
            </div>

            {/* LINE ITEMS TABLE */}
            <div className="py-4">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-y-2 border-slate-900 bg-slate-100 font-black text-[10px] uppercase tracking-wider text-slate-700">
                    <th className="p-2.5 text-center w-10">#</th>
                    <th className="p-2.5">Item Description & Spec</th>
                    <th className="p-2.5 text-center">HSN</th>
                    <th className="p-2.5 text-center">Qty</th>
                    <th className="p-2.5 text-right">Unit Rate</th>
                    <th className="p-2.5 text-right">Taxable Amt</th>
                    <th className="p-2.5 text-center">GST %</th>
                    <th className="p-2.5 text-right">GST Amt</th>
                    <th className="p-2.5 text-right">Total (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {invoiceData.items.map((item, idx) => {
                    const rate = Number(item.taxRate) || 0;
                    const lineBase = totals.itemTaxableAmounts[idx] || 0;
                    const lineTax = totals.itemTaxAmounts[idx] || 0;
                    const lineTotal = totals.itemGrossAmounts[idx] || 0;

                    return (
                      <tr key={idx} className="align-top">
                        <td className="p-2.5 text-center font-bold text-slate-500">{idx + 1}</td>
                        <td className="p-2.5">
                          <div className="font-bold text-slate-900">{item.description}</div>
                          {item.sku}
                          {item.instantCashback > 0 && <div>₹{item.originalPrice} each · Cashback −₹{item.instantCashback}</div>}
                          {item.couponDiscount > 0 && <div>Coupon −₹{item.couponDiscount}</div>}
                        </td>
                        <td className="p-2.5 text-center font-mono font-medium text-slate-600">{item.hsn || '85258900'}</td>
                        <td className="p-2.5 text-center font-bold text-slate-900">{item.qty} PCS</td>
                        <td className="p-2.5 text-right font-medium">₹{Number(item.unitPrice).toFixed(2)}</td>
                        <td className="p-2.5 text-right font-medium">₹{lineBase.toFixed(2)}</td>
                        <td className="p-2.5 text-center font-bold text-slate-700">{rate}%</td>
                        <td className="p-2.5 text-right font-medium">₹{lineTax.toFixed(2)}</td>
                        <td className="p-2.5 text-right font-black text-slate-900">₹{lineTotal.toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* TOTALS & TAX BREAKDOWN */}
            <div className="border-t-2 border-slate-900 pt-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-start">
                
                {/* Left: Amount in Words & Bank Details */}
                <div className="space-y-4">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Total Invoice Amount in Words:</div>
                    <div className="font-black text-xs text-slate-900 mt-1 italic">
                      {numberToWordsINR(totals.finalAmount)}
                    </div>
                  </div>

                  {/* Bank info */}
                  <div className="border border-slate-200 p-3 rounded-xl space-y-1 text-[11px]">
                    <div className="font-black text-slate-800 uppercase text-[10px] tracking-wider">Bank &amp; UPI Payment Details:</div>
                    <div><span className="text-slate-500">Bank Name:</span> <span className="font-bold text-slate-900">{invoiceData.bankName}</span></div>
                    <div><span className="text-slate-500">Account Name:</span> <span className="font-bold text-slate-900">{invoiceData.bankAccountName}</span></div>
                    <div><span className="text-slate-500">Account No:</span> <span className="font-mono font-bold text-slate-900">{invoiceData.bankAccountNo}</span></div>
                    <div><span className="text-slate-500">IFSC Code:</span> <span className="font-mono font-bold text-slate-900">{invoiceData.bankIfsc}</span></div>
                    <div><span className="text-slate-500">UPI VPA:</span> <span className="font-mono font-bold text-slate-900">{invoiceData.upiId}</span></div>
                  </div>
                </div>

                {/* Right: Calculations breakdown */}
                <div className="space-y-1.5 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div className="flex justify-between text-slate-600">
                    <span>Items subtotal (GST inclusive):</span>
                    <span className="font-bold text-slate-900">₹{totals.itemsSubtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Taxable value (excluding GST):</span>
                    <span className="font-bold text-slate-900">₹{totals.taxableSubtotal.toFixed(2)}</span>
                  </div>


                  {totals.taxRows.map((row) => (
                    <div key={row.label} className="flex justify-between text-slate-600">
                      <span>+ {row.label}:</span>
                      <span className="font-bold text-slate-900">₹{row.amount.toFixed(2)}</span>
                    </div>
                  ))}
                  {totals.isInterState === null && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-[10px] font-semibold text-amber-800" role="alert">
                      GST state code could not be determined. Verify the seller GSTIN and place of supply before issuing this invoice.
                    </div>
                  )}

                  {totals.processingFee > 0 && <div className="flex justify-between text-slate-600"><span>Plateform Fess:</span><strong>₹{totals.processingFee.toFixed(2)}</strong></div>}
                  {totals.shipping > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>Shipping / fixed charges (GST inclusive):</span>
                      <span className="font-bold text-slate-900">₹{totals.shipping.toFixed(2)}</span>
                    </div>
                  )}

                  {totals.discount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Additional discount:</span>
                      <span className="font-bold">-₹{totals.discount.toFixed(2)}</span>
                    </div>
                  )}


                  {totals.walletApplied > 0 && (
                    <>
                      <div className="flex justify-between">
                        <span>Order total before wallet:</span>
                        <span className="font-bold text-slate-900">₹{totals.invoiceTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                      <div className="flex justify-between text-emerald-700">
                        <span>Wallet applied:</span>
                        <span className="font-bold">-₹{totals.walletApplied.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    </>
                  )}

                  <div className="border-t-2 border-slate-900 pt-2 mt-2 flex justify-between items-center text-sm font-black text-slate-900">
                    <span>Grand Total / Final Amount Due (INR):</span>
                    <span className="shrink-0 whitespace-nowrap text-base sm:text-lg text-red-700">₹{totals.finalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* TERMS & SIGNATURE */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 mt-6 border-t border-slate-200 text-[11px] items-end">
              <div className="space-y-1 text-slate-500 leading-normal">
                <div className="font-black uppercase text-[10px] text-slate-700">Terms & Conditions:</div>
                <ol className="list-decimal pl-4 space-y-0.5 text-[10px]">
                  {invoiceData.terms.map((t, idx) => (
                    <li key={idx}>{t}</li>
                  ))}
                </ol>
              </div>

              <div className="text-center sm:text-right space-y-8">
                <div className="font-black text-slate-900 text-xs uppercase">
                  {invoiceData.authorisedSignatoryFor}
                </div>
                <div className="pt-8">
                  <div className="inline-block border-t border-slate-400 px-8 pt-1 text-[10px] font-bold text-slate-500 uppercase">
                    Authorised Signatory
                  </div>
                </div>
              </div>
            </div>

            {/* FOOTER BAR */}
            <div className="mt-8 pt-3 border-t border-slate-200 text-center text-[10px] text-slate-400 font-medium">
              This is a computer-generated tax invoice issued by IT SAATHI (Jain IT Solutions) • Agra, Uttar Pradesh
            </div>
          </div>
  )
}
