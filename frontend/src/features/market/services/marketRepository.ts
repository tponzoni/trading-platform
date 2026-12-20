import type {
    CachedMarketData,
    HistoricalPrice,
    MarketRecord,
} from "../types";

import {
    fetchFinnhubQuote,
} from "../providers/finnhubQuoteProvider";

import {
    fetchEodhdHistory,
} from "../providers/eodhdHistoryProvider";

import {
    getCachedMarketData,
    saveMarketData,
} from "./marketDataCache";

import {
    getSymbolSeedHistory,
} from "./marketSeed";

import {
    mergeHistory,
} from "./historyMerge";

import {
    getDateDaysBefore,
    getLatestClosedTradingDate,
    getNextDate,
} from "./historyDates";

import {
    QUOTE_CACHE_TTL,
} from "./cachePolicy";
import { normalizeMarketSymbol } from "./marketSymbol";
import { isAsxSymbol } from "./marketSymbol";
import { fetchEodhdQuote } from "../providers/eodhdQuoteProvider";

const pendingRequests = new Map<
    string,
    {
        request: Promise<MarketRecord | undefined>;
        refreshQuote: boolean;
    }
>();

type QuoteRefreshResult = "fetched" | "cached" | "failed";
const pendingQuoteRefreshes = new Map<string, Promise<QuoteRefreshResult>>();

function isFresh(
    cachedAt: string | undefined,
    ttlMilliseconds: number,
): boolean {

    if (!cachedAt) {
        return false;
    }

    const cachedTimestamp =
        new Date(
            cachedAt
        ).getTime();

    if (
        Number.isNaN(
            cachedTimestamp
        )
    ) {
        return false;
    }

    const age = Date.now() - cachedTimestamp;
    return age >= 0 && age < ttlMilliseconds;

}

function hasFreshQuote(cached: CachedMarketData | undefined): boolean {
    return cached?.quote !== undefined &&
        Number.isFinite(cached.quote.price) &&
        cached.quote.price > 0 &&
        isFresh(cached.quoteCachedAt, QUOTE_CACHE_TTL);
}

export function hasFreshCachedQuote(symbol: string): boolean {
    return hasFreshQuote(getCachedMarketData(symbol));
}

function getLastHistoryDate(
    history: HistoricalPrice[],
): string | undefined {

    return history.at(-1)?.time;

}

async function loadMarketRecord(
    symbol: string,
    refreshQuote: boolean,
): Promise<MarketRecord | undefined> {

    //
    // Load the permanent historical baseline.
    //
    const seedHistory =
        await getSymbolSeedHistory(
            symbol
        );

    //
    // Load only previously fetched candles
    // and the most recently cached quote.
    //
    const cached =
        getCachedMarketData(
            symbol
        );

    const seedDates =
        new Set(
            seedHistory.map(
                candle =>
                    candle.time
            )
        );

    const cachedDelta =
        (cached?.history ?? [])
            .filter(
                candle =>
                    !seedDates.has(
                        candle.time
                    )
            );

    //
    // Merge seed and local delta before
    // determining the newest stored candle.
    //
    const existingHistory =
        mergeHistory(
            seedHistory,
            cachedDelta,
        );

    const latestStoredDate =
        getLastHistoryDate(
            existingHistory
        );

    const latestClosedTradingDate =
        getLatestClosedTradingDate(new Date(), symbol);

    //
    // Actual candle history is authoritative.
    // Metadata must not make incomplete history
    // appear current.
    //
    const historyIsCurrent =
        latestStoredDate !== undefined &&
        latestStoredDate >=
        latestClosedTradingDate;

    //
    // If history exists, fetch from the day
    // after its final candle.
    //
    // If no seed or delta exists, fetch a
    // rolling year.
    //
    const fromDate =
        historyIsCurrent
            ? undefined
            : latestStoredDate
                ? getNextDate(
                    latestStoredDate
                )
                : getDateDaysBefore(
                    latestClosedTradingDate,
                    365,
                );

    const shouldFetchHistory =
        fromDate !== undefined &&
        fromDate <=
        latestClosedTradingDate;

    //
    // Quotes are cache-first.
    //
    // While the cached quote remains inside
    // the configured TTL, Finnhub is not called.
    //
    // This keeps symbol switching and portfolio
    // analysis fast during planning sessions.
    //
    const quoteIsFresh =
        !refreshQuote &&
        hasFreshQuote(cached);

    const quotePromise =
        quoteIsFresh && cached?.quote
            ? Promise.resolve(cached.quote)
            : fetchFinnhubQuote(symbol).then(async quote =>
                quote ?? (isAsxSymbol(symbol) ? fetchEodhdQuote(symbol) : undefined)
            );

    //
    // Fetch only candles missing after the
    // merged seed and cached delta.
    //
    const historyPromise =
        shouldFetchHistory &&
        fromDate !== undefined
            ? fetchEodhdHistory(
                symbol,
                fromDate,
                latestClosedTradingDate,
            )
            : Promise.resolve([]);

    const [
        quoteResult,
        fetchedDelta,
    ] = await Promise.all([
        quotePromise,
        historyPromise,
    ]);

    //
    // If the remote quote request fails,
    // retain the last successfully cached quote.
    //
    const latestOfficialCandle =
        mergeHistory(
            seedHistory,
            cachedDelta,
            fetchedDelta,
        ).at(-1);
    const quote =
        quoteResult ??
        cached?.quote ??
        (isAsxSymbol(symbol) && latestOfficialCandle
            ? {
                price: latestOfficialCandle.close,
                previousClose: mergeHistory(
                    seedHistory,
                    cachedDelta,
                    fetchedDelta,
                ).at(-2)?.close ?? null,
                open: latestOfficialCandle.open,
                high: latestOfficialCandle.high,
                low: latestOfficialCandle.low,
            }
            : undefined);

    //
    // Complete runtime history used by charts
    // and timeframe filtering.
    //
    const completeHistory =
        mergeHistory(
            seedHistory,
            cachedDelta,
            fetchedDelta,
        );

    if (
        !quote &&
        completeHistory.length === 0
    ) {
        return undefined;
    }

    //
    // Persist only fetched history.
    // Seed history remains bundled separately.
    //
    const updatedDelta =
        mergeHistory(
            cachedDelta,
            fetchedDelta,
        );

    const now =
        new Date().toISOString();

    const quoteCachedAt =
        quoteIsFresh
            ? cached?.quoteCachedAt
            : quoteResult
                ? now
                : cached?.quoteCachedAt;

    const cachedMarketData:
        CachedMarketData = {

            quote,

            history:
                updatedDelta,

            quoteCachedAt,

            historyCheckedThrough:
                shouldFetchHistory
                    ? latestClosedTradingDate
                    : cached
                        ?.historyCheckedThrough,

        };

    saveMarketData(
        symbol,
        cachedMarketData,
    );

    return {

        quote,

        history:
            completeHistory,

        quoteRefreshFailed:
            !quoteIsFresh && !quoteResult,

    };

}

export async function getMarketRecord(
    symbol: string,
    refreshQuote = false,
): Promise<MarketRecord | undefined> {

    const normalizedSymbol = normalizeMarketSymbol(symbol);

    if (!normalizedSymbol) {
        return undefined;
    }

    const pendingQuoteRefresh =
        pendingQuoteRefreshes.get(normalizedSymbol);
    if (pendingQuoteRefresh && await pendingQuoteRefresh === "fetched") {
        refreshQuote = false;
    }

    //
    // Prevent simultaneous components from
    // requesting the same symbol independently.
    //
    const pendingRequest =
        pendingRequests.get(
            normalizedSymbol
        );

    if (pendingRequest) {
        if (refreshQuote && !pendingRequest.refreshQuote) {
            await pendingRequest.request;
            return getMarketRecord(normalizedSymbol, true);
        }
        return pendingRequest.request;
    }

    const request =
        loadMarketRecord(
            normalizedSymbol,
            refreshQuote,
        )
            .finally(() => {

                pendingRequests.delete(
                    normalizedSymbol
                );

            });

    pendingRequests.set(
        normalizedSymbol,
        { request, refreshQuote },
    );

    return request;

}

export async function refreshCachedQuote(
    symbol: string,
): Promise<boolean> {
    const normalizedSymbol = normalizeMarketSymbol(symbol);
    if (!normalizedSymbol) {
        return false;
    }

    const pending = pendingQuoteRefreshes.get(normalizedSymbol);
    if (pending) {
        return (await pending) !== "failed";
    }

    const request = (async () => {
        const pendingRecord = pendingRequests.get(normalizedSymbol);
        if (pendingRecord) {
            const record = await pendingRecord.request;
            if (pendingRecord.refreshQuote) {
                return record?.quote && !record.quoteRefreshFailed
                    ? "fetched"
                    : "failed";
            }
        }

        if (hasFreshCachedQuote(normalizedSymbol)) {
            return "cached";
        }

        const quote = await fetchFinnhubQuote(normalizedSymbol) ??
            (isAsxSymbol(normalizedSymbol)
                ? await fetchEodhdQuote(normalizedSymbol)
                : undefined);
        if (!quote) {
            return "failed";
        }

        const cached = getCachedMarketData(normalizedSymbol);
        saveMarketData(normalizedSymbol, {
            ...cached,
            quote,
            history: cached?.history ?? [],
            quoteCachedAt: new Date().toISOString(),
        });
        return "fetched";
    })().finally(() => {
        pendingQuoteRefreshes.delete(normalizedSymbol);
    });

    pendingQuoteRefreshes.set(normalizedSymbol, request);
    return (await request) !== "failed";
}