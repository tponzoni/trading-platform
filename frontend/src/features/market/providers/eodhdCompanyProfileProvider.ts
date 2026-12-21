import { EODHD_API_TOKENS } from "../config/apiKeys";
import { toEodhdSymbol } from "../services/marketSymbol";
import { getNextApiKey, recordApiKeyUse, temporarilyDisableApiKey } from "../services/apiKeyPool";
import { ApiRequestError, safeFetchJson } from "../services/safeFetch";
import type { CompanyProfile } from "../types";

interface EodhdFundamentalsResponse {
  General?: {
    Code?: string;
    Name?: string;
    Sector?: string;
    Exchange?: string;
  };
}

export async function fetchEodhdCompanyProfile(symbol: string): Promise<CompanyProfile | undefined> {
  const attemptedTokens = new Set<string>();
  while (attemptedTokens.size < EODHD_API_TOKENS.length) {
    const token = getNextApiKey(
      "eodhd",
      EODHD_API_TOKENS.filter(candidate => !attemptedTokens.has(candidate)),
    );
    if (!token) return undefined;
    attemptedTokens.add(token);
    const eodhdSymbol = toEodhdSymbol(symbol);
    const url =
      `/api/eodhd/api/fundamentals/${encodeURIComponent(eodhdSymbol)}` +
      `?api_token=${encodeURIComponent(token)}&filter=General`;
    try {
      const response = await safeFetchJson<EodhdFundamentalsResponse>(url);
      recordApiKeyUse("eodhd", token);
      const name = response.General?.Name?.trim();
      if (!name) return undefined;
      return {
        symbol: eodhdSymbol.replace(/\.AU$/, ".AX"),
        name,
        industry: response.General?.Sector?.trim() || undefined,
        exchange: response.General?.Exchange?.trim() || undefined,
      };
    } catch (error) {
      recordApiKeyUse("eodhd", token);
      if (error instanceof ApiRequestError && [402, 403, 429].includes(error.status)) {
        temporarilyDisableApiKey("eodhd", token, 1000 * 60 * 60);
        continue;
      }
      return undefined;
    }
  }
  return undefined;
}
