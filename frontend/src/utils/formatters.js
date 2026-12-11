export const extractApiError = (err, fallback = 'Something went wrong.') => {
  const data = err?.response?.data;
  if (data?.errors?.length) {
    return data.errors[0].message || fallback;
  }
  return data?.message || fallback;
};

export const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));
};

export const formatDateTime = (isoString) => {
  if (!isoString) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(isoString));
};
