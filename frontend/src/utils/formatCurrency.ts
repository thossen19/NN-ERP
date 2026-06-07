// Safe number formatting utility
export const formatCurrency = (value: any): string => {
  const num = typeof value === 'number' ? value : parseFloat(value || 0);
  return isNaN(num) ? '0.00' : num.toFixed(2);
};

export const formatNumber = (value: any, decimals: number = 0): string => {
  const num = typeof value === 'number' ? value : parseFloat(value || 0);
  return isNaN(num) ? '0' : num.toFixed(decimals);
};
