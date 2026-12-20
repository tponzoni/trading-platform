import type { StockQuote, HistoricalPrice } from "../market/types";
import type { TechnicalSignal } from "./services/technicalSignals";
export type { StockQuote, HistoricalPrice };


export interface MarketData {

    quote: StockQuote | undefined;

    history: HistoricalPrice[];

    previousCloseBeforeHistory?: number;
    technicalSignals: TechnicalSignal[];

    quoteRefreshFailed?: boolean;

}

export interface MarketDataRequest {

    symbol: string;

    timeframe: Timeframe;

    refreshQuote?: boolean;

}

export interface TradeSimulatorState {

    //
    // Transient UI state.
    // This is simply what the user is typing into
    // the search box. It is NOT the selected symbol.
    //
    searchText: string;

    //
    // User preference.
    //
    timeframe: Timeframe;

    //
    // Current market data shown on screen.
    //
    marketData: MarketData;

    comparisonMarketData:
    MarketData[];

    //
    // UI state.
    //
    isLoading: boolean;

    error: string | null;

}

export const TIMEFRAMES = [

    "1D",

    "5D",

    "2W",

    "1M",

    "3M",

    "6M",

    "1Y",

    "2Y",

    "5Y",

    "10Y",

    "MAX",

] as const;

export type Timeframe =
    (typeof TIMEFRAMES)[number];