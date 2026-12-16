export interface StockQuote {
    symbol?: string;
    price: number;
    previousClose?: number | null;
    timestamp?: number;
    open?: number;
    high?: number;
    low?: number;
}

export interface CompanyProfile {
    symbol: string;
    name: string;
    industry?: string;
    exchange?: string;
}

export interface HistoricalPrice {
    time: string;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
    isProvisional?: boolean;
}

export type CachedHistoricalPrice = [
    time: number,
    open: number,
    high: number,
    low: number,
    close: number,
    volume: number,
];

export interface CachedMarketData {
    quote?: StockQuote;
    history: HistoricalPrice[];
    quoteCachedAt?: string;
    historyCheckedThrough?: string;
}

export interface MarketRecord {
    quote?: StockQuote;
    history: HistoricalPrice[];
    quoteRefreshFailed?: boolean;
}

export type MarketSeed = Record<
    string,
    CachedHistoricalPrice[]
>;