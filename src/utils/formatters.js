const LOCALE_BY_LANGUAGE = {
  en: 'en-IN',
  hi: 'hi-IN',
  mr: 'mr-IN',
};

function getLocale() {
  try {
    if (typeof localStorage === 'undefined') return 'en-IN';
    const language = localStorage.getItem('khetsaarthi_lang');
    return LOCALE_BY_LANGUAGE[language] || 'en-IN';
  } catch {
    return 'en-IN';
  }
}

export function formatNumber(value) {
  const num = Number(value);
  if (Number.isNaN(num)) return '0';
  return new Intl.NumberFormat(getLocale()).format(num);
}

export function formatCurrency(amount, currency = 'INR') {
  const num = Number(amount);
  if (Number.isNaN(num)) return '₹0';
  return new Intl.NumberFormat(getLocale(), {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatQuantity(kg) {
  const num = Number(kg);
  if (Number.isNaN(num)) return '0 kg';
  return `${formatNumber(num)} kg`;
}

export function formatDate(dateString) {
  if (!dateString) return '—';
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return dateString;
  return parsed.toLocaleDateString(getLocale(), {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateString) {
  if (!dateString) return '—';
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return dateString;
  return parsed.toLocaleString(getLocale(), {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
