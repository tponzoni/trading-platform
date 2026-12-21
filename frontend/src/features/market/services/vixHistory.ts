import type { HistoricalPrice } from "../types";
import { fetchEodhdHistory } from "../providers/eodhdHistoryProvider";

type StoredVixHistory = {
  updatedAt: string;
  fromDate: string;
  toDate: string;
  history: HistoricalPrice[];
};

const STORAGE_KEY = "vixHistory";
const CACHE_TTL = 12 * 60 * 60 * 1000;

function load(): StoredVixHistory | undefined {
  const value = localStorage.getItem(STORAGE_KEY);
  if (!value) return undefined;
  try {
    return JSON.parse(value) as StoredVixHistory;
  } catch {
    return undefined;
  }
}

export async function getVixHistory(
  fromDate: string,
  toDate: string,
): Promise<HistoricalPrice[]> {
  const cached = load();
  const fresh = cached &&
    Date.now() - Date.parse(cached.updatedAt) < CACHE_TTL &&
    cached.fromDate <= fromDate &&
    cached.toDate >= toDate;
  if (fresh) {
    return cached.history.filter(candle => candle.time >= fromDate && candle.time <= toDate);
  }

  const history = await fetchEodhdHistory("VIX.INDX", fromDate, toDate);
  if (history.length > 0) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      updatedAt: new Date().toISOString(),
      fromDate,
      toDate,
      history,
    } satisfies StoredVixHistory));
  }
  return history;
}
