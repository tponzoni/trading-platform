export function isAsxSymbol(symbol: string): boolean {
  return /\.(AX|AU)$/i.test(symbol.trim());
}

export function normalizeMarketSymbol(symbol: string): string {
  const normalized = symbol.trim().toUpperCase();
  return normalized.replace(/\.AU$/, ".AX");
}

export function toEodhdSymbol(symbol: string): string {
  const normalized = normalizeMarketSymbol(symbol);
  if (normalized === "VIX.INDX") return normalized;
  if (normalized.endsWith(".AX")) {
    return `${normalized.slice(0, -3)}.AU`;
  }
  if (normalized.endsWith(".US")) return normalized;
  return `${normalized}.US`;
}

export function toFinnhubSymbol(symbol: string): string {
  return normalizeMarketSymbol(symbol);
}
