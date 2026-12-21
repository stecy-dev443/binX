/**
 * BinX typography tokens and deterministic financial-number formatting.
 * Keep typography decisions here and in src/styles/typography.css.
 */
export const typography = {
  font: {
    sans: "var(--type-font-sans)",
    mono: "var(--type-font-mono)"
  },
  scale: {
    display: { size: "2.5rem", lineHeight: 1.15, weight: 600 },
    h1: { size: "2rem", lineHeight: 1.25, weight: 600 },
    h2: { size: "1.5rem", lineHeight: 1.333, weight: 600 },
    h3: { size: "1.25rem", lineHeight: 1.4, weight: 600 },
    title: { size: "1rem", lineHeight: 1.5, weight: 600 },
    body: { size: "0.875rem", lineHeight: 1.43, weight: 400 },
    bodySmall: { size: "0.8125rem", lineHeight: 1.385, weight: 400 },
    label: { size: "0.75rem", lineHeight: 1.333, weight: 500 },
    caption: { size: "0.6875rem", lineHeight: 1.455, weight: 400 },
    button: { size: "0.875rem", lineHeight: 1.43, weight: 600 },
    table: { size: "0.75rem", lineHeight: 1.5, weight: 400 },
    priceLarge: { size: "1.5rem", lineHeight: 1.25, weight: 600 },
    price: { size: "0.875rem", lineHeight: 1.43, weight: 500 },
    orderBook: { size: "0.6875rem", lineHeight: 1.45, weight: 500 }
  }
} as const;

export type NumberFormatOptions = {
  decimals?: number;
  locale?: string;
  grouping?: boolean;
};

export function formatMarketNumber(
  value: number,
  { decimals = 2, locale = "en-KE", grouping = true }: NumberFormatOptions = {}
): string {
  if (!Number.isFinite(value)) return "—";
  const precision = Math.max(0, Math.min(12, Math.trunc(decimals)));
  return new Intl.NumberFormat(locale, {
    useGrouping: grouping,
    minimumFractionDigits: precision,
    maximumFractionDigits: precision
  }).format(value);
}

export function formatSignedPercent(value: number, decimals = 2, locale = "en-KE"): string {
  if (!Number.isFinite(value)) return "—";
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return `${sign}${formatMarketNumber(Math.abs(value), { decimals, locale })}%`;
}
