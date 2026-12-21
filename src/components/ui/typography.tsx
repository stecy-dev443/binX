import type { HTMLAttributes, ReactNode } from "react";
import { formatMarketNumber } from "@/lib/typography";

type PriceTextProps = HTMLAttributes<HTMLSpanElement> & {
  value: number;
  decimals?: number;
  locale?: string;
  prefix?: string;
  suffix?: string;
};

export function PriceText({
  value,
  decimals = 2,
  locale = "en-KE",
  prefix = "",
  suffix = "",
  className = "",
  ...props
}: PriceTextProps) {
  const formatted = formatMarketNumber(value, { decimals, locale });
  return <span className={`type-number ${className}`.trim()} {...props}>{prefix}{formatted}{suffix}</span>;
}

export function TypeLabel({ children, className = "", ...props }: HTMLAttributes<HTMLSpanElement>) {
  return <span className={`type-label ${className}`.trim()} {...props}>{children}</span>;
}

type DataCellProps = HTMLAttributes<HTMLSpanElement> & {
  children: ReactNode;
  align?: "left" | "right" | "center";
};

export function DataCell({ children, align = "right", className = "", ...props }: DataCellProps) {
  return <span className={`type-data-cell type-align-${align} ${className}`.trim()} {...props}>{children}</span>;
}
