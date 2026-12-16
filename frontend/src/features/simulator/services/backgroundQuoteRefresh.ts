import {
  refreshCachedQuote,
} from "../../market/services/marketRepository";

const BACKGROUND_QUOTE_DELAY_MS = 2000;

export function refreshPortfolioQuotesInBackground(
  symbols: readonly string[],
  shouldRefresh: (symbol: string) => boolean,
  onQuoteUpdated: () => void,
): () => void {
  let cancelled = false;
  let timer: ReturnType<typeof setTimeout>;
  let index = 0;

  async function refreshNext(): Promise<void> {
    let symbol = symbols[index++];
    while (symbol && !shouldRefresh(symbol)) {
      symbol = symbols[index++];
    }
    if (!symbol || cancelled) {
      return;
    }

    try {
      const refreshed = await refreshCachedQuote(symbol);
      if (!refreshed) {
        console.error(`Unable to refresh background quote for ${symbol}.`);
      } else if (!cancelled) {
        onQuoteUpdated();
      }
    } catch (error) {
      console.error(`Unable to refresh background quote for ${symbol}.`, error);
    }

    if (!cancelled && index < symbols.length) {
      timer = setTimeout(refreshNext, BACKGROUND_QUOTE_DELAY_MS);
    }
  }

  timer = setTimeout(refreshNext, BACKGROUND_QUOTE_DELAY_MS);
  return () => {
    cancelled = true;
    clearTimeout(timer);
  };
}
