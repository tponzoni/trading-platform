import historicalPriceSeed from "../data/historical-price-seed.json";

import type {
    CachedHistoricalPrice,
    HistoricalPrice,
    MarketSeed,
} from "../types";

import {
    fromCachedHistory,
} from "./historyMapper";

const symbolSeedModules =
    import.meta.glob<
        CachedHistoricalPrice[]
    >(
        "../data/historical-price-seed-symbols/*.json",
        {
            import:
                "default",
        },
    );

const marketSeed =
    historicalPriceSeed as unknown as MarketSeed;

export function getSeedHistory(
    symbol: string,
): HistoricalPrice[] {
    const normalizedSymbol =
        symbol.trim().toUpperCase();

    const cachedHistory =
        marketSeed[normalizedSymbol];

    if (!cachedHistory) {
        return [];
    }

    return fromCachedHistory(
        cachedHistory,
    );
}

export async function getSymbolSeedHistory(
    symbol: string,
): Promise<HistoricalPrice[]> {
    const normalizedSymbol =
        symbol.trim().toUpperCase();

    const loadSeed =
        symbolSeedModules[
            `../data/historical-price-seed-symbols/${normalizedSymbol}.json`
        ];

    if (!loadSeed) {
        return [];
    }

    const cachedHistory =
        await loadSeed();

    return fromCachedHistory(
        cachedHistory,
    );
}