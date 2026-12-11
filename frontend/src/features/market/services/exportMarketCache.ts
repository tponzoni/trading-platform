import type {
    CachedHistoricalPrice,
} from "../types";

import JSZip from "jszip";

import {
    getSymbolSeedHistory,
} from "./marketSeed";

import {
    toCachedHistory,
} from "./historyMapper";

interface StoredMarketData {
    history?: CachedHistoricalPrice[];
}

type StoredMarketCache = Record<
    string,
    StoredMarketData
>;

const STORAGE_KEY =
    "marketCache";

function loadStoredMarketCache(): StoredMarketCache {
    const value =
        localStorage.getItem(
            STORAGE_KEY,
        );

    if (!value) {
        return {};
    }

    try {
        return JSON.parse(
            value,
        ) as StoredMarketCache;
    } catch {
        return {};
    }
}

async function createCombinedHistoricalPriceSeed(
    symbol: string,
    cache: StoredMarketCache,
): Promise<CachedHistoricalPrice[]> {
    const normalizedSymbol =
        symbol.trim().toUpperCase();

    const historyByDate =
        new Map<
            number,
            CachedHistoricalPrice
        >();

    const seed =
        toCachedHistory(
            await getSymbolSeedHistory(
                normalizedSymbol
            )
        );

    seed.forEach(candle => {
        historyByDate.set(
            candle[0],
            candle,
        );
    });

    const cachedHistory =
        cache[normalizedSymbol]?.history;

    if (Array.isArray(cachedHistory)) {
        cachedHistory.forEach(candle => {
            historyByDate.set(
                candle[0],
                candle,
            );
        });
    }

    return Array.from(
        historyByDate.values()
    ).sort(
        (left, right) =>
            left[0] -
            right[0],
    );
}

function serializeHistoricalPriceSeed(
    history: CachedHistoricalPrice[],
): string {
    const candles =
        history.map(
            (candle, index) =>
                `    [${candle.join(",")}]` +
                (
                    index <
                    history.length - 1
                        ? ","
                        : ""
                )
        );

    return [
        "[",
        ...candles,
        "]",
    ].join("\n");
}

function downloadBlob(
    filename: string,
    blob: Blob,
): void {
    const url =
        URL.createObjectURL(blob);

    const link =
        document.createElement("a");

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);

    link.click();
    link.remove();

    URL.revokeObjectURL(url);
}

function downloadJson(
    filename: string,
    value: CachedHistoricalPrice[],
): void {
    const blob =
        new Blob(
            [
                serializeHistoricalPriceSeed(
                    value
                ),
            ],
            {
                type: "application/json",
            },
        );

    downloadBlob(
        filename,
        blob,
    );
}

export async function exportMarketCache(
    symbol: string,
): Promise<void> {
    const normalizedSymbol =
        symbol.trim().toUpperCase();

    if (!normalizedSymbol) {
        return;
    }

    const cache =
        loadStoredMarketCache();

    const seed =
        await createCombinedHistoricalPriceSeed(
            normalizedSymbol,
            cache,
        );

    downloadJson(
        `${normalizedSymbol}.json`,
        seed,
    );
}

export async function exportMarketCacheSymbols(
    symbols: readonly string[],
): Promise<void> {
    const normalizedSymbols =
        Array.from(
            new Set(
                symbols.map(symbol =>
                    symbol.trim().toUpperCase()
                )
            )
        ).filter(Boolean);

    if (
        normalizedSymbols.length === 0
    ) {
        return;
    }

    const cache =
        loadStoredMarketCache();

    const zip =
        new JSZip();

    await Promise.all(
        normalizedSymbols.map(
            async symbol => {
                const history =
                    await createCombinedHistoricalPriceSeed(
                        symbol,
                        cache,
                    );

                zip.file(
                    `${symbol}.json`,
                    serializeHistoricalPriceSeed(
                        history
                    ),
                );
            }
        )
    );

    const archive =
        await zip.generateAsync({
            type: "blob",
        });

    downloadBlob(
        "portfolio-cache.zip",
        archive,
    );
}