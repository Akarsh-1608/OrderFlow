const usdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

/**
 * Formats integer cents (e.g., 8999) into a currency string ("$89.99").
 */
export function formatCurrency(priceCents) {
  const safeCents = Number.isFinite(priceCents) ? priceCents : 0;
  return usdFormatter.format(safeCents / 100);
}
