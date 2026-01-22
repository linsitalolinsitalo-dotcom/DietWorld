
/**
 * Formata um número para o padrão brasileiro (1.234,5)
 */
export const formatNumber = (val: number | undefined, decimals = 1): string => {
  if (val === undefined || isNaN(val)) return '0,0';
  return val.toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

/**
 * Formata calorias (sem casas decimais por padrão)
 */
export const formatKcal = (val: number | undefined): string => {
  if (val === undefined || isNaN(val)) return '0';
  return Math.round(val).toLocaleString('pt-BR');
};

/**
 * Formata data timestamp para DD/MM/AAAA
 */
export const formatDate = (timestamp: number | undefined): string => {
  if (!timestamp) return '--/--/----';
  return new Date(timestamp).toLocaleDateString('pt-BR');
};
