import { PROCESSING_FEE, orderTotalWithFee } from './orderPolicy.mjs'
import { calculateInvoiceTax, resolveIndianStateCode, getIndianStateName } from './invoiceTax.mjs'

export const withStateCode = (state, code) => {
  const stateName = String(state || '').replace(/\s*\(\s*\d{2}\s*\)\s*$/, '').trim();
  return code ? `${stateName} (${code})` : stateName;
};

export const DEFAULT_ADMIN_INVOICE = {
  companyName: 'IT SAATHI',
  companyTagline: 'COMPLETE IT ACCESSORIES PARTNER',
  companyAddress: 'Plot No. 14A, Green Palace, Nagla Rambal, Near Uma Mangalam Garden, 80 Feet Road, Kalindi Vihar, Agra - 282006, Uttar Pradesh',
  companyGstin: '09AAJCI1415P1Z7',
  companyPhone: '+91 80060 33345',
  companyEmail: 'Support@itsaathi.com',
  bankName: 'Kotak Mahindra Bank',
  bankAccountName: 'IT SAATHI GLOBAL IMPORTS (OPC) PVT. LTD.',
  bankAccountNo: '6153943928',
  bankIfsc: 'KKBK0005006',
  bankBranch: '',
  upiId: 'itsaathi.ltd@kotak',

  // Invoice Meta
  invoiceNumber: 'ITS-01-26-27',
  orderId: 'ITS-ORD-2026-0001',
  invoiceDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' }),
  customerId: 'CUST-1029',
  paymentMethod: 'Direct bank transfer / NEFT',
  orderStatus: 'DELIVERED',
  placeOfSupply: 'Delhi (07)',
  reverseCharge: 'No',

  // Billing Address
  billingName: 'Shivam Gupta',
  billingCompany: 'Delhi Electronics & CCTV Solutions',
  billingGstin: '07AAAAA1111A1Z1',
  billingStreet: 'Plot 42, Main Electronic Market, Sadar',
  billingCityPin: 'New Delhi - 110006',
  billingState: 'Delhi',
  billingEmail: 'shivam.delhi@gmail.com',
  billingPhone: '+91 80060 33345',

  // Shipping Address
  shippingName: 'Shivam Gupta',
  shippingCompany: 'Delhi Electronics & CCTV Solutions',
  shippingStreet: 'Plot 42, Main Electronic Market, Sadar',
  shippingCityPin: 'New Delhi - 110006',
  shippingState: 'Delhi',
  stateCode: '07',

  // Line items
  items: [
    {
      id: '1',
      description: 'CP Plus 2MP Full HD IR Dome CCTV Camera (CP-VAC-D24L2-V3)',
      hsn: '85258900',
      qty: 4,
      unitPrice: 1350,
      taxRate: 18,
    },
    {
      id: '2',
      description: 'Hikvision 4-Channel 1080P Turbo HD DVR with Audio (DS-7204HGHI-K1)',
      hsn: '85219090',
      qty: 1,
      unitPrice: 2850,
      taxRate: 18,
    },
    {
      id: '3',
      description: 'Consistent 8-Port 10/100 Mbps Desktop Fast PoE Switch',
      hsn: '85176290',
      qty: 1,
      unitPrice: 1650,
      taxRate: 18,
    }
  ],

  processingFee: PROCESSING_FEE,
  shippingCharge: 0,
  extraDiscount: 0,
  walletApplied: 0,
  sourceOrderTotal: null,

  terms: [
    'Goods once sold will not be taken back or exchanged unless approved by authorized IT Saathi warranty center.',
    'All disputes are subject to Agra jurisdiction only.',
    'Manufacturer Testing warranty valid with this original tax invoice.',
    'This is a computer-generated tax invoice issued by authorized IT SAATHI billing desk.'
  ],

  authorisedSignatoryFor: 'IT SAATHI'
};

export function invoiceFromOrder(order, numbers, storeSettings, activeGstRate) {
    const sourceOrderTotal = Number(order.totalAmount) || 0;
    const storedOrderGstRate = order.gstRate == null ? Number.NaN : Number(order.gstRate);
    const orderGstRate = Number.isFinite(storedOrderGstRate) && storedOrderGstRate > 0 && storedOrderGstRate <= 100
      ? storedOrderGstRate
      : activeGstRate;
    const buyerGstin = order.gstin || order.user?.gstin || '';
    const buyerState = order.shippingState || order.shippingAddress?.state ||
      order.billingAddress?.state || order.billingState || '';
    const buyerStateCode = resolveIndianStateCode(buyerState, buyerGstin) ||
      resolveIndianStateCode('', buyerGstin);
    const placeOfSupply = getIndianStateName(buyerStateCode) || buyerState;

    const formattedItems = (order.items && order.items.length > 0)
      ? order.items.map((it, idx) => ({
          id: String(idx + 1),
          description: it.name || it.description || 'Hardware Item',
          hsn: it.hsn || '—',
          sku: it.sku,
          originalPrice: it.originalPrice,
          instantCashback: it.instantCashback,
          couponDiscount: it.couponDiscount,
          qty: Number(it.quantity || it.qty || 1),
          unitPrice: Number(it.price || it.unitPrice || 0),
          taxRate: Number.isFinite(Number(it.taxRate ?? it.gstRate)) &&
            Number(it.taxRate ?? it.gstRate) > 0 && Number(it.taxRate ?? it.gstRate) <= 100
            ? Number(it.taxRate ?? it.gstRate)
            : orderGstRate
        }))
      : [
          {
            id: '1',
            description: 'EIRA Hardware / Surveillance Equipment',
            hsn: '85258900',
            qty: 1,
            unitPrice: Math.max(0, sourceOrderTotal - Number(order.processingFee || 0)),
            taxRate: orderGstRate
          }
        ];

    return {
      ...DEFAULT_ADMIN_INVOICE,
      companyAddress: storeSettings.storeAddress || DEFAULT_ADMIN_INVOICE.companyAddress,
      ...numbers,
      sourceOrderId: order._id || order.orderId,
      invoiceDate: order.createdAt
        ? new Date(order.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })
        : new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' }),
      customerId: order.user?._id || order.userId || 'CUST-RETAIL',
      paymentMethod: order.paymentMethod || 'Online Payment',
      orderStatus: order.status || 'PROCESSING',
      placeOfSupply: withStateCode(placeOfSupply, buyerStateCode),
      
      billingName: order.billingAddress?.name || order.shippingAddress?.fullName || order.customerName || order.user?.name || 'Customer Name',
      billingCompany: order.billingAddress?.company || order.companyName || order.user?.companyName || '',
      billingGstin: order.gstin || order.user?.gstin || '',
      billingStreet: order.billingAddress?.street || order.shippingAddress?.address || (typeof order.shippingAddress === 'string' && order.shippingAddress) || 'Customer Address',
      billingCityPin: order.billingAddress?.pin ? [order.billingAddress.city, order.billingAddress.pin].join(", ") : `${order.shippingAddress?.city || order.shippingArea || ''}, ${order.shippingAddress?.postalCode || order.shippingPincode || ''}`,
      billingState: order.billingAddress?.state || order.billingState || buyerState,
      billingEmail: order.customerEmail || order.user?.email || '',
      billingPhone: order.customerPhone || order.user?.phone || '',

      shippingName: order.shippingAddress?.fullName || order.customerName || order.user?.name || 'Customer Name',
      shippingCompany: order.companyName || order.user?.companyName || '',
      shippingStreet: order.shippingAddress?.address || (typeof order.shippingAddress === 'string' && order.shippingAddress) || 'Delivery Address',
      shippingCityPin: `${order.shippingAddress?.city || order.shippingArea || ''}, ${order.shippingAddress?.postalCode || order.shippingPincode || ''}`,
      shippingState: buyerState,
      stateCode: buyerStateCode,

      items: formattedItems,
      processingFee: Number(order.processingFee) || 0,
      shippingCharge: Number(order.shippingPrice || 0),
      extraDiscount: 0,
      walletApplied: Number(order.walletUsed) || 0,
      sourceOrderTotal,
    };

}

export function invoiceSummary(invoiceData, activeGstRate) {
  // Calculations
  const calculateTotals = () => {
    const sellerStateCode = resolveIndianStateCode('', invoiceData.companyGstin) || resolveIndianStateCode(invoiceData.companyAddress);
    const placeOfSupplyStateCode = resolveIndianStateCode(
      invoiceData.placeOfSupply,
      invoiceData.billingGstin,
      invoiceData.stateCode
    ) || resolveIndianStateCode(invoiceData.shippingState, invoiceData.billingGstin) ||
      resolveIndianStateCode(invoiceData.billingState, invoiceData.billingGstin);
    const shipping = Number(invoiceData.shippingCharge) || 0;
    const discount = Number(invoiceData.extraDiscount) || 0;
    const taxItems = [
      ...invoiceData.items,
      ...(shipping > 0 ? [{ qty: 1, unitPrice: shipping, taxRate: activeGstRate }] : []),
    ];
    const tax = calculateInvoiceTax(
      taxItems,
      sellerStateCode,
      placeOfSupplyStateCode,
      invoiceData.sourceOrderTotal != null ? invoiceData.items[0]?.taxRate ?? activeGstRate : activeGstRate,
      discount
    );
    const itemsSubtotal = invoiceData.items.reduce((sum, item) => (
      sum + Math.max(0,
        (Number(item.qty) || 0) * (Number(item.unitPrice) || 0) -
        (Number(item.couponDiscount) || 0)
      )
    ), 0);
    const processingFee = Number(invoiceData.processingFee) || 0;
    const invoiceTotal = orderTotalWithFee(tax.grossSubtotal, processingFee);
    const walletApplied = Math.min(Math.max(0, Number(invoiceData.walletApplied) || 0), invoiceTotal);
    const finalAmount = Math.max(0, invoiceTotal - walletApplied);

    return {
      ...tax,
      processingFee,
      invoiceTotal,
      itemsSubtotal,
      walletApplied,
      shipping,
      discount: tax.appliedExtraDiscount,
      finalAmount
    };
  };

  const totals = calculateTotals();
  const invoiceStateCode = resolveIndianStateCode(
    invoiceData.placeOfSupply,
    invoiceData.billingGstin,
    invoiceData.stateCode
  ) || resolveIndianStateCode(invoiceData.shippingState, invoiceData.billingGstin);
  const placeOfSupplyLabel = withStateCode(
    invoiceData.placeOfSupply || invoiceData.shippingState || invoiceData.billingState,
    invoiceStateCode
  );

  return { totals, invoiceStateCode, placeOfSupplyLabel }
}
