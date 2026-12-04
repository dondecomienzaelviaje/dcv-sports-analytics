export const CURRENCIES = [
    { code: "COP", label: "Peso colombiano (COP)" },
    { code: "USD", label: "Dólar estadounidense (USD)" },
    { code: "EUR", label: "Euro (EUR)" },
    { code: "MXN", label: "Peso mexicano (MXN)" },
    { code: "BRL", label: "Real brasileño (BRL)" },
    { code: "GBP", label: "Libra esterlina (GBP)" },
  ] as const;
  
  export type CurrencyCode = (typeof CURRENCIES)[number]["code"];
  
  export const DEFAULT_CURRENCY: CurrencyCode = "COP";
  
  export function isCurrency(value: string): value is CurrencyCode {
    return CURRENCIES.some((c) => c.code === value);
  }
  
  export function formatMoney(value: number, currency: string = DEFAULT_CURRENCY) {
    const code = isCurrency(currency) ? currency : DEFAULT_CURRENCY;
    const digits = code === "COP" ? 0 : 2;
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: code,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(value);
  }