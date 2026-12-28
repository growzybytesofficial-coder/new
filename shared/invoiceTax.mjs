import { allocateOrderAmounts } from './price.mjs'
// The shop's former 0 setting meant tax was not added at checkout.
export function storeGstRate(value) {
  const rate = Number(value)
  return rate > 0 && rate <= 100 ? rate : 18
}

const GST_STATE_NAMES = new Map([
  ['01', ['JAMMU AND KASHMIR', 'JAMMU & KASHMIR', 'JAMMU KASHMIR']],
  ['02', ['HIMACHAL PRADESH']],
  ['03', ['PUNJAB']],
  ['04', ['CHANDIGARH']],
  ['05', ['UTTARAKHAND', 'UTTARANCHAL']],
  ['06', ['HARYANA']],
  ['07', ['DELHI', 'NCT OF DELHI']],
  ['08', ['RAJASTHAN']],
  ['09', ['UTTAR PRADESH']],
  ['10', ['BIHAR']],
  ['11', ['SIKKIM']],
  ['12', ['ARUNACHAL PRADESH']],
  ['13', ['NAGALAND']],
  ['14', ['MANIPUR']],
  ['15', ['MIZORAM']],
  ['16', ['TRIPURA']],
  ['17', ['MEGHALAYA']],
  ['18', ['ASSAM']],
  ['19', ['WEST BENGAL']],
  ['20', ['JHARKHAND']],
  ['21', ['ODISHA', 'ORISSA']],
  ['22', ['CHHATTISGARH']],
  ['23', ['MADHYA PRADESH']],
  ['24', ['GUJARAT']],
  ['25', ['DAMAN AND DIU']],
  ['26', ['DADRA AND NAGAR HAVELI AND DAMAN AND DIU', 'DADRA AND NAGAR HAVELI', 'DADRA NAGAR HAVELI']],
  ['27', ['MAHARASHTRA']],
  ['28', ['ANDHRA PRADESH (LEGACY)']],
  ['29', ['KARNATAKA']],
  ['30', ['GOA']],
  ['31', ['LAKSHADWEEP']],
  ['32', ['KERALA']],
  ['33', ['TAMIL NADU']],
  ['34', ['PUDUCHERRY', 'PONDICHERRY']],
  ['35', ['ANDAMAN AND NICOBAR ISLANDS']],
  ['36', ['TELANGANA']],
  ['37', ['ANDHRA PRADESH']],
  ['38', ['LADAKH']],
  ['97', ['OTHER TERRITORY']],
]);

const validStateCode = (value) => {
  const code = String(value || '').trim().padStart(2, '0');
  return GST_STATE_NAMES.has(code) ? code : '';
};

export function resolveIndianStateCode(state = '', gstin = '', fallbackCode = '') {
  const stateText = String(state || '').toUpperCase().replace(/[.,]/g, ' ').replace(/\s+/g, ' ').trim();
  const shortCode = stateText.replace(/\s/g, '')
  const abbreviations = { UP:'09', UK:'05', UT:'05', DL:'07', WB:'19', MH:'27', MP:'23', RJ:'08', HR:'06', BR:'10', GJ:'24', KA:'29', TN:'33', AP:'37', TS:'36', TG:'36', PB:'03', HP:'02', JH:'20', CG:'22', OD:'21', KL:'32', AS:'18', GA:'30', JK:'01', CH:'04', AR:'12', NL:'13', MN:'14', MZ:'15', TR:'16', ML:'17', SK:'11', PY:'34', LA:'38', AN:'35', LD:'31', DN:'26' }
  if (Object.hasOwn(abbreviations, shortCode)) return abbreviations[shortCode]
  if (/^\d{1,2}$/.test(shortCode)) return validStateCode(shortCode)
  const explicitCode = stateText.match(/\(\s*(\d{2})\s*\)|\bSTATE\s*CODE\s*[:#-]?\s*(\d{2})\b/i);
  const codeFromText = validStateCode(explicitCode?.[1] || explicitCode?.[2]);
  if (codeFromText) return codeFromText;

  const nameMatches = Array.from(GST_STATE_NAMES.entries())
    .flatMap(([code, names]) => names.map((name) => ({ code, name })))
    .sort((left, right) => right.name.length - left.name.length);
  const compactName = nameMatches.find(({ name }) => name.replace(/\s/g, '') === shortCode)
  if (compactName) return compactName.code
  if (/^(?:AGRA|आगरा|उत्तर प्रदेश|उत्तरप्रदेश)$/.test(stateText)) return '09'
  const normalizedState = ` ${stateText} `;
  const codeFromName = nameMatches.find(({ name }) => normalizedState.includes(` ${name} `))?.code;
  if (codeFromName) return codeFromName;

  const codeFromGstin = validStateCode(String(gstin || '').trim().slice(0, 2));
  if (codeFromGstin) return codeFromGstin;
  return validStateCode(fallbackCode);
}

export function getIndianStateName(stateCode) {
  return GST_STATE_NAMES.get(validStateCode(stateCode))?.[0] || '';
}

const roundPaise = (amount) => Math.round(Number(amount) || 0);
const formatRate = (rate) => Number.isInteger(rate) ? String(rate) : String(Number(rate.toFixed(3)));

export function calculateInvoiceTax(items, sellerStateCode, placeOfSupplyStateCode, fallbackRate = 18, extraDiscount = 0) {
  const sellerCode = validStateCode(sellerStateCode);
  const supplyCode = validStateCode(placeOfSupplyStateCode);
  const isInterState = sellerCode && supplyCode ? sellerCode !== supplyCode : null;
  const normalizedFallbackRate = Number(fallbackRate);
  const defaultRate = Number.isFinite(normalizedFallbackRate) && normalizedFallbackRate >= 0 && normalizedFallbackRate <= 100
    ? normalizedFallbackRate
    : 18;
  const lines = (Array.isArray(items) ? items : []).map((item) => {
    const quantity = Math.max(0, Number(item.qty) || 0);
    const unitPricePaise = roundPaise((Number(item.unitPrice) || 0) * 100);
    const couponDiscountPaise = roundPaise((Number(item.couponDiscount) || 0) * 100);
    const grossPaise = Math.max(0, roundPaise(quantity * unitPricePaise) - couponDiscountPaise);
    const configuredRate = Number(item.taxRate);
    const hasConfiguredRate = item.taxRate !== null && item.taxRate !== undefined && item.taxRate !== '';
    const rate = hasConfiguredRate && Number.isFinite(configuredRate) && configuredRate > 0 && configuredRate <= 100
      ? configuredRate
      : defaultRate;
    return { grossPaise, rate };
  });
  const grossBeforeExtraDiscount = lines.reduce((sum, line) => sum + line.grossPaise, 0);
  const extraDiscountPaise = Math.min(
    grossBeforeExtraDiscount,
    Math.max(0, roundPaise((Number(extraDiscount) || 0) * 100))
  );
  const groups = new Map();
  const itemGrossPaise = [];
  const itemTaxablePaise = [];
  const itemTaxPaise = [];
  let grossPaise = 0;
  let taxablePaise = 0;
  let totalTaxPaise = 0;
  let cgstPaise = 0;
  let sgstPaise = 0;
  let igstPaise = 0;
  let runningGrossPaise = 0;
  let allocatedExtraDiscountPaise = 0;

  lines.forEach((line) => {
    runningGrossPaise += line.grossPaise;
    const cumulativeDiscountPaise = grossBeforeExtraDiscount
      ? roundPaise(extraDiscountPaise * runningGrossPaise / grossBeforeExtraDiscount)
      : 0;
    const lineExtraDiscountPaise = cumulativeDiscountPaise - allocatedExtraDiscountPaise;
    allocatedExtraDiscountPaise = cumulativeDiscountPaise;
    const lineGrossPaise = Math.max(0, line.grossPaise - lineExtraDiscountPaise);
    const lineTaxablePaise = line.rate > 0
      ? roundPaise(lineGrossPaise * 100 / (100 + line.rate))
      : lineGrossPaise;
    const lineTaxPaise = lineGrossPaise - lineTaxablePaise;
    const lineIgstPaise = isInterState === true ? lineTaxPaise : 0;
    const key = formatRate(line.rate);
    const group = groups.get(key) || { rate: line.rate, taxablePaise: 0, cgstPaise: 0, sgstPaise: 0, igstPaise: 0, taxPaise: 0 };

    group.taxablePaise += lineTaxablePaise;
    group.igstPaise += lineIgstPaise;
    group.taxPaise += lineTaxPaise;
    groups.set(key, group);
    grossPaise += lineGrossPaise;
    taxablePaise += lineTaxablePaise;
    totalTaxPaise += lineTaxPaise;
    igstPaise += lineIgstPaise;
    itemGrossPaise.push(lineGrossPaise);
    itemTaxablePaise.push(lineTaxablePaise);
    itemTaxPaise.push(lineTaxPaise);
  });

  if (isInterState === false) {
    cgstPaise = 0
    sgstPaise = 0
    for (const group of groups.values()) {
      group.cgstPaise = Math.floor(group.taxPaise / 2)
      group.sgstPaise = group.taxPaise - group.cgstPaise
      cgstPaise += group.cgstPaise
      sgstPaise += group.sgstPaise
    }
  }
  const taxRows = Array.from(groups.values()).flatMap((group) => {
    if (isInterState === true) {
      return [{ label: `IGST (${formatRate(group.rate)}%)`, amount: group.igstPaise / 100 }];
    }
    if (isInterState === false) {
      const halfRate = formatRate(group.rate / 2);
      return [
        { label: `CGST (${halfRate}%)`, amount: group.cgstPaise / 100 },
        { label: `SGST (${halfRate}%)`, amount: group.sgstPaise / 100 },
      ];
    }
    return [{ label: `GST (${formatRate(group.rate)}%)`, amount: group.taxPaise / 100 }];
  });

  return {
    grossSubtotal: grossPaise / 100,
    taxableSubtotal: taxablePaise / 100,
    totalTaxAmount: totalTaxPaise / 100,
    cgstAmount: cgstPaise / 100,
    sgstAmount: sgstPaise / 100,
    igstAmount: igstPaise / 100,
    itemGrossAmounts: itemGrossPaise.map((amount) => amount / 100),
    itemTaxableAmounts: itemTaxablePaise.map((amount) => amount / 100),
    itemTaxAmounts: itemTaxPaise.map((amount) => amount / 100),
    appliedExtraDiscount: extraDiscountPaise / 100,
    taxRows,
    isInterState,
  };
}

export function sellerCode(settings) {
  return resolveIndianStateCode('', settings?.storeGstin) ||
    resolveIndianStateCode(settings?.storeAddress) || '09'
}

// Allocate coupons before extracting the tax already in the selling price.
export function inclusiveOrderItems(items, discount, rate, settings) {
  const rows = allocateOrderAmounts(items, discount, 0)
  const code = sellerCode(settings)
  const tax = calculateInvoiceTax(rows.map(row => ({
    qty: 1, unitPrice: row.totalWithTax, couponDiscount: 0,
  })), code, '', rate)
  return rows.map((row, i) => ({
    ...row, sellerStateCode: code, taxInclusive: true,
    taxableAmount: tax.itemTaxableAmounts[i], gstAmount: tax.itemTaxAmounts[i],
  }))
}

export function orderTaxRows(items, rate, shippingState, settings) {
  const origin = items[0]?.sellerStateCode || sellerCode(settings)
  const destination = resolveIndianStateCode(shippingState)
  const paise = items.reduce((total, item) => total + roundPaise(item.gstAmount * 100), 0)
  const label = rate == null ? '' : ' (' + Number(rate) + '%)'
  if (!destination || !origin || !Number(rate)) return [{ label: 'GST' + label, amount: paise / 100 }]
  if (origin !== destination) return [{ label: 'IGST' + label, amount: paise / 100 }]
  const half = ' (' + Number(rate) / 2 + '%)'
  const central = Math.floor(paise / 2)
  return [{ label: 'CGST' + half, amount: central / 100 },
    { label: 'SGST' + half, amount: (paise - central) / 100 }]
}

// Rebuild zero-rate bill lines from their paid amounts without changing stored orders.
export function billLines(order) {
  const items = order?.items || []
  if (!order || Number(order.gstRate) !== 0 || order.gstRate == null) return items
  const rate = storeGstRate(order.gstRate)
  return items.map(item => {
    const paid = item.totalWithTax ?? (item.lineTotal ?? item.qty * item.price) - (item.couponDiscount || 0)
    const gross = roundPaise(paid * 100)
    const taxable = roundPaise(gross * 100 / (100 + rate))
    return { ...item, taxInclusive: true, taxableAmount: taxable / 100,
      gstAmount: (gross - taxable) / 100, totalWithTax: gross / 100 }
  })
}
