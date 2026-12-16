import type {
    MarketData,
    MarketDataRequest,
} from "../types";

import {
    getMarketRecord,
} from "../../market/services/marketRepository";

import {
    filterHistory,
} from "./filterHistory";

import {
    appendProvisionalCandle,
} from "./provisionalCandle";

export async function getMarketData(
    request: MarketDataRequest,
): Promise<MarketData | null> {
    const symbol =
        request.symbol
            .trim()
            .toUpperCase();

    if (!symbol) {
        return null;
    }

    try {
        const marketRecord =
            await getMarketRecord(
                symbol,
                true,
            );

        if (!marketRecord?.quote) {
            return null;
        }

        if (
            marketRecord.history.length === 0
        ) {
            return null;
        }

        return {
            quote:
                marketRecord.quote
                    ? {
                        ...marketRecord.quote,
                        symbol,
                    }
                    : undefined,
            history:
                filterHistory(
                    appendProvisionalCandle(
                        marketRecord.history,
                        { ...marketRecord.quote, symbol },
                    ),
                    request.timeframe,
                ),
            lastOfficialHistoryDate:
                marketRecord.history.at(-1)?.time,
            quoteRefreshFailed:
                marketRecord.quoteRefreshFailed,
        };
    } catch (error) {
        console.error(
            `Unable to retrieve market data for ${symbol}.`,
            error,
        );

        return null;
    }
}