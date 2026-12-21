export const normalizeGstRate = (value) => {
  const rate = Number(value);
  return Number.isFinite(rate) && rate >= 0 && rate <= 100 ? rate : 18;
};

export const calculateTaxAmount = (taxableAmount, rate) => (
  Math.round(Number(taxableAmount) * normalizeGstRate(rate) / 100)
);
