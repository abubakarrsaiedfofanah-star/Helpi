const zeroDecimal = new Set(['BIF','CLP','DJF','GNF','ISK','JPY','KMF','KRW','PYG','RWF','UGX','VND','VUV','XAF','XOF','XPF']);
const threeDecimal = new Set(['BHD','IQD','JOD','KWD','LYD','OMR','TND']);
export function currencyMinorDigits(code: string) { const currency=code.toUpperCase(); return zeroDecimal.has(currency)?0:threeDecimal.has(currency)?3:2; }
export function amountFromMinorUnits(minor: number, currency: string) { return minor / (10 ** currencyMinorDigits(currency)); }
