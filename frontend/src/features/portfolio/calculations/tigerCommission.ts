export type TigerCommissionEstimate = {
  entry: number;
  estimatedExit: number;
  total: number;
  currency: "AUD" | "USD";
};

function getBrokerage(quantity: number, tradeValue: number, asx: boolean): number {
  if (quantity > 0 && quantity < 1 && !asx) {
    return Math.min(tradeValue * 0.01, 1);
  }
  if (asx) {
    return tradeValue <= 10_000 ? 3 : tradeValue * 0.0003;
  }
  return quantity <= 200 ? 2 : quantity * 0.01;
}

export function estimateTigerCommission(
  symbol: string,
  quantity: number,
  averagePrice: number,
  currentPrice: number,
): TigerCommissionEstimate | undefined {
  if (
    !Number.isFinite(quantity) || quantity <= 0 ||
    !Number.isFinite(averagePrice) || averagePrice <= 0 ||
    !Number.isFinite(currentPrice) || currentPrice <= 0
  ) return undefined;

  const asx = /\.(AX|AU)$/i.test(symbol);
  const entryValue = quantity * averagePrice;
  const exitValue = quantity * currentPrice;
  const entry = getBrokerage(quantity, entryValue, asx);
  const estimatedExit = getBrokerage(quantity, exitValue, asx);
  return {
    entry,
    estimatedExit,
    total: entry + estimatedExit,
    currency: asx ? "AUD" : "USD",
  };
}
