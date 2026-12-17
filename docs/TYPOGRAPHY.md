# BinX typography system

## Font and language coverage

- Primary: IBM Plex Sans, licensed under the SIL Open Font License 1.1.
- Loaded once in `src/app/layout.tsx` through `next/font/google`; Next.js downloads and self-hosts the selected subsets at build time.
- Preloaded subsets: `latin` and `latin-ext`, covering English, Kiswahili, and common extended-Latin characters.
- Fallbacks: Noto Sans families, system UI, and platform sans-serif fonts. Non-Latin scripts use the installed system fallback unless a dedicated subset is added later.
- Font loading uses `display: swap` and Next.js fallback metric adjustment to reduce invisible text and layout movement.

## Token locations

- `src/styles/typography.css`: CSS custom properties, semantic type classes, numeric features, theme colors and responsive overrides.
- `src/lib/typography.ts`: typed scale reference and shared financial number formatters.
- `src/components/ui/typography.tsx`: reusable text primitives.
- `src/app/typography/page.tsx`: preview route.

## Type scale

| Role | Desktop size / line height | Weight |
| --- | --- | --- |
| Display | 40 / 46 px | 600 |
| H1 | 32 / 40 px | 600 |
| H2 | 24 / 32 px | 600 |
| H3 | 20 / 28 px | 600 |
| Title | 16 / 24 px | 600 |
| Body | 14 / 20 px | 400 |
| Small body | 13 / 18 px | 400 |
| Label | 12 / 16 px | 500 |
| Caption | 11 / 16 px | 400 |
| Button | 14 / 20 px | 600 |
| Table | 12 / 18 px | 400 |
| Price large | 24 / 30 px | 600 |
| Price | 14 / 20 px | 500 |
| Order book | 11 / 16 px | 500 |

Mobile heading sizes step down using responsive CSS custom properties; body, table and order-book sizes remain readable and stable.

## Financial number rules

1. Apply `.type-number` to all price, quantity, percentage, balance, and depth values. It enables lining and tabular numerals with a slashed zero.
2. Right-align numeric table and order-book columns; left-align asset names and labels.
3. Set precision explicitly with `PriceText decimals={2}` (or the precision required by the market). Do not rely on browser-default number formatting.
4. Use `formatMarketNumber` for non-component numeric output and `formatSignedPercent` for signed changes.
5. Use an em dash for missing or non-finite values; never display `NaN` or `Infinity`.

## Usage rules

- Prefer semantic classes such as `.type-h2`, `.type-body`, `.type-label`, `.type-table-text`, `.type-price`, and `.type-orderbook-text`.
- Use `PriceText` for displayed financial values; avoid hand-built number strings in UI components.
- Do not set `font-family`, `font-size`, `font-weight`, or `line-height` inline in components. Add or adjust a semantic token instead.
- Keep helper labels at least 11 px and body copy at least 13–14 px. Do not use color alone to communicate positive/negative status.
- Use the existing focus-visible outline and preserve browser zoom/text scaling. Avoid fixed-height text containers that clip enlarged text.
- Dark mode is the default. Apply `data-theme="light"` or `data-theme="dark"` to a theme boundary to switch the semantic surface and text tokens.
- If new language support requires another writing system, add and preload the appropriate IBM Plex subset or a dedicated licensed fallback; do not assume Latin glyphs cover it.

## Preview

Run the app and open `/typography`. The page previews the type hierarchy, price formatting, market table, order-book columns, and local light/dark theme switch.
