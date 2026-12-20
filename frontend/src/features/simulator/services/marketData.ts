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
import { calculateTechnicalSignals } from "./technicalSignals";
import { normalizeMarketSymbol } from "../../market/services/marketSymbol";

export async function getMarketData(
    request: MarketDataRequest,
): Promise<MarketData | null> {
    const symbol =
        normalizeMarketSymbol(request.symbol);

    if (!symbol) {
        return null;
    }

    try {
        const marketRecord =
            await getMarketRecord(
                symbol,
                request.refreshQuote ?? false,
            );

        if (!marketRecord?.quote) {
            return null;
        }

        if (
            marketRecord.history.length === 0
        ) {
            return null;
        }

        const fullHistory = appendProvisionalCandle(
            marketRecord.history,
            { ...marketRecord.quote, symbol },
        );
        const history = filterHistory(fullHistory, request.timeframe);
        const visibleTimes = new Set(history.map(candle => candle.time));

        return {
            quote:
                marketRecord.quote
                    ? {
                        ...marketRecord.quote,
                        symbol,
                    }
                    : undefined,
            history,
            previousCloseBeforeHistory:
                fullHistory[fullHistory.length - history.length - 1]?.close,
            technicalSignals:
                calculateTechnicalSignals(fullHistory)
                    .filter(signal => visibleTimes.has(signal.time)),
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