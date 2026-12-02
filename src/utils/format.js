export function formatPrice(amount, currencySymbol = '₹') {
  const num = Number(amount) || 0;
  return `${currencySymbol}${num.toFixed(0)}`;
}

export function getDiscountPercent(mrp, price) {
  if (!mrp || mrp <= price) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

export function formatDateTime(isoString) {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isoString;
  }
}

export function generateOrderNumber() {
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `SSM-${rand}`;
}
