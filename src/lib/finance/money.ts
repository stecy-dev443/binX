export function assertCurrencyCode(code: string): void {
  if (!/^[A-Z]{3}$/.test(code)) throw new Error("Currency must be a three-letter uppercase code.");
}

export function parseMinorUnits(value: string, minorUnit: number): bigint {
  if (!Number.isInteger(minorUnit) || minorUnit < 0 || minorUnit > 6) {
    throw new Error("Invalid currency minor-unit precision.");
  }
  const match = /^(0|[1-9][0-9]*)(?:\.([0-9]+))?$/.exec(value);
  if (!match) throw new Error("Amount must be a non-negative decimal string.");
  const fraction = match[2] ?? "";
  if (fraction.length > minorUnit) throw new Error("Amount has more decimal places than the currency allows.");
  const scale = 10n ** BigInt(minorUnit);
  const fractionalMinor = fraction.length ? BigInt(fraction.padEnd(minorUnit, "0")) : 0n;
  return BigInt(match[1]) * scale + fractionalMinor;
}

export function formatMinorUnits(amount: bigint, minorUnit: number): string {
  if (!Number.isInteger(minorUnit) || minorUnit < 0 || minorUnit > 6) {
    throw new Error("Invalid currency minor-unit precision.");
  }
  const negative = amount < 0n;
  const absolute = negative ? -amount : amount;
  const scale = 10n ** BigInt(minorUnit);
  const whole = absolute / scale;
  if (minorUnit === 0) return (negative ? "-" : "") + whole.toString();
  const fraction = (absolute % scale).toString().padStart(minorUnit, "0");
  return (negative ? "-" : "") + whole.toString() + "." + fraction;
}

function decimalFraction(value: string): { numerator: bigint; denominator: bigint } {
  const match = /^(0|[1-9][0-9]*)(?:\.([0-9]+))?$/.exec(value);
  if (!match) throw new Error("Rate must be a positive decimal string.");
  const fraction = match[2] ?? "";
  const denominator = 10n ** BigInt(fraction.length);
  const numerator = BigInt(match[1]) * denominator + (fraction ? BigInt(fraction) : 0n);
  if (numerator <= 0n) throw new Error("Rate must be greater than zero.");
  return { numerator, denominator };
}

/** Converts minor units using decimal-string rates and integer arithmetic only.
 * Rounds half-up to the target currency's smallest unit.
 */
export function convertMinorUnits(
  amountMinor: bigint,
  rate: string,
  sourceMinorUnit: number,
  targetMinorUnit: number
): bigint {
  if (amountMinor < 0n) throw new Error("Amount cannot be negative.");
  if (![sourceMinorUnit, targetMinorUnit].every(n => Number.isInteger(n) && n >= 0 && n <= 6)) {
    throw new Error("Invalid currency minor-unit precision.");
  }
  const { numerator, denominator } = decimalFraction(rate);
  const scaledNumerator = amountMinor * numerator * (10n ** BigInt(targetMinorUnit));
  const scaledDenominator = denominator * (10n ** BigInt(sourceMinorUnit));
  return (scaledNumerator + scaledDenominator / 2n) / scaledDenominator;
}
