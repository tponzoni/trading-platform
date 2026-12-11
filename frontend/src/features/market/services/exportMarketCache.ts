import type {
    CachedHistoricalPrice,
} from "../types";

import JSZip from "jszip";

import {
    getSymbolSeedHistory,
} from "./marketSeed";

import {
    getMarketRecord,
} from "./marketRepository";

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
): Promise<{
    history: CachedHistoricalPrice[];
    isOutdated: boolean;
}> {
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

    const seedByDate =
        new Map<
            number,
            CachedHistoricalPrice
        >();

    seed.forEach(candle => {
        seedByDate.set(
            candle[0],
            candle,
        );

        historyByDate.set(
            candle[0],
            candle,
        );
    });

    const cachedHistory =
        cache[normalizedSymbol]?.history;

    let isOutdated = false;

    if (Array.isArray(cachedHistory)) {
        cachedHistory.forEach(candle => {
            const seedCandle =
                seedByDate.get(
                    candle[0]
                );

            if (
                !seedCandle ||
                seedCandle.some(
                    (value, index) =>
                        value !==
                        candle[index]
                )
            ) {
                isOutdated = true;
            }

            historyByDate.set(
                candle[0],
                candle,
            );
        });
    }

    return {
        history:
            Array.from(
                historyByDate.values()
            ).sort(
                (left, right) =>
                    left[0] -
                    right[0],
            ),
        isOutdated,
    };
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

    const combined =
        await createCombinedHistoricalPriceSeed(
            normalizedSymbol,
            cache,
        );

    downloadJson(
        `${normalizedSymbol}.json`,
        combined.history,
    );
}

export async function exportOutdatedMarketCache(): Promise<void> {
    const cache =
        loadStoredMarketCache();

    const symbols =
        Object.keys(
            cache
        ).filter(
            symbol =>
                symbol.trim()
        );

    const zip =
        new JSZip();

    await Promise.all(
        symbols.map(
            symbol =>
                getMarketRecord(
                    symbol
                )
        )
    );

    const refreshedCache =
        loadStoredMarketCache();

    const combinedResults =
        await Promise.all(
            symbols.map(
                async symbol => {
                    const combined =
                        await createCombinedHistoricalPriceSeed(
                            symbol,
                            refreshedCache,
                        );

                    return {
                        symbol,
                        combined,
                    };
                }
            )
        );

    const outdatedResults =
        combinedResults.filter(
            ({ combined }) =>
                combined.isOutdated
        );

    if (
        outdatedResults.length === 0
    ) {
        return;
    }

    outdatedResults.forEach(
        ({ symbol, combined }) => {
            zip.file(
                `${symbol.trim().toUpperCase()}.json`,
                serializeHistoricalPriceSeed(
                    combined.history
                ),
            );
        }
    );

    const archive =
        await zip.generateAsync({
            type: "blob",
        });

    downloadBlob(
        "market-cache-updates.zip",
        archive,
    );
}