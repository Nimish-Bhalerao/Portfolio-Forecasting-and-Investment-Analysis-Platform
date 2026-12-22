export const formatCurrency = (value, decimals = 2) => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '$0.00';
  }
  const num = Number(value);
  const absFormatted = Math.abs(num).toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return num < 0 ? `-$${absFormatted}` : `$${absFormatted}`;
};

export const formatSignedCurrency = (value, decimals = 2) => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '$0.00';
  }
  const num = Number(value);
  const absFormatted = Math.abs(num).toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  if (num > 0) return `+$${absFormatted}`;
  if (num < 0) return `-$${absFormatted}`;
  return `$${absFormatted}`;
};

export const formatPercent = (value, signed = false) => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '0.00%';
  }
  const num = Number(value);
  const prefix = signed && num > 0 ? '+' : '';
  return `${prefix}${num.toFixed(2)}%`;
};

export const formatCompactCurrency = (value) => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return 'N/A';
  }
  const num = Number(value);
  if (Math.abs(num) >= 1e12) return `$${(num / 1e12).toFixed(2)}T`;
  if (Math.abs(num) >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
  if (Math.abs(num) >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
  return formatCurrency(num);
};

export const CHART_COLORS = [
  '#2563eb',
  '#4f46e5',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#8b5cf6',
  '#14b8a6',
];

export const CHART_TOOLTIP_STYLE = {
  contentStyle: {
    backgroundColor: 'var(--bg-surface)',
    borderColor: 'var(--border-color)',
    borderRadius: '10px',
    color: 'var(--text-main)',
    boxShadow: 'var(--shadow-md)',
  },
  labelStyle: {
    color: 'var(--text-main)',
    fontWeight: 600,
    marginBottom: '4px',
  },
  itemStyle: {
    color: 'var(--text-secondary)',
  },
};
