import { EODHD_API_TOKENS } from "../config/apiKeys";
import { toEodhdSymbol } from "../services/marketSymbol";
import { getNextApiKey, recordApiKeyUse, temporarilyDisableApiKey } from "../services/apiKeyPool";
import { ApiRequestError, safeFetchJson } from "../services/safeFetch";
import type { StockQuote } from "../types";

interface EodhdQuoteResponse {
  close?: number;
  previousClose?: number;
  timestamp?: number;
  open?: number;
  high?: number;
  low?: number;
}

export async function fetchEodhdQuote(symbol: string): Promise<StockQuote | undefined> {
  const attemptedTokens = new Set<string>();
  while (attemptedTokens.size < EODHD_API_TOKENS.length) {
    const token = getNextApiKey(
      "eodhd",
      EODHD_API_TOKENS.filter(candidate => !attemptedTokens.has(candidate)),
    );
    if (!token) return undefined;
    attemptedTokens.add(token);
    const url =
      `/api/eodhd/api/real-time/${encodeURIComponent(toEodhdSymbol(symbol))}` +
      `?api_token=${encodeURIComponent(token)}&fmt=json`;
    try {
      const response = await safeFetchJson<EodhdQuoteResponse>(url);
      recordApiKeyUse("eodhd", token);
      if (!Number.isFinite(response.close) || (response.close ?? 0) <= 0) return undefined;
      return {
        symbol: toEodhdSymbol(symbol).replace(/\.AU$/, ".AX"),
        price: response.close as number,
        previousClose: Number.isFinite(response.previousClose) && (response.previousClose ?? 0) > 0
          ? response.previousClose
          : null,
        timestamp: Number.isFinite(response.timestamp) && (response.timestamp ?? 0) > 0
          ? response.timestamp
          : undefined,
        open: Number.isFinite(response.open) ? response.open : undefined,
        high: Number.isFinite(response.high) ? response.high : undefined,
        low: Number.isFinite(response.low) ? response.low : undefined,
      };
    } catch (error) {
      recordApiKeyUse("eodhd", token);
      if (error instanceof ApiRequestError && [402, 403, 429].includes(error.status)) {
        temporarilyDisableApiKey("eodhd", token, 1000 * 60 * 60);
        continue;
      }
    }
  }
  return undefined;
}
