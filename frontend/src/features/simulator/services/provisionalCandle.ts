import type {
    HistoricalPrice,
    StockQuote,
} from "../../market/types";

export function getQuoteTradingDate(
    quote: StockQuote,
    now = Date.now(),
): string | undefined {
    const timestamp = quote.timestamp;
    if (
        timestamp === undefined ||
        !Number.isFinite(timestamp) ||
        timestamp <= 0 ||
        timestamp * 1000 > now
    ) {
        return undefined;
    }

    const date = new Date(timestamp * 1000);
    if (!Number.isFinite(date.getTime())) {
        return undefined;
    }

    const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: /\.(AX|AU)$/i.test(quote.symbol ?? "")
            ? "Australia/Sydney"
            : "America/New_York",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        weekday: "short",
    }).formatToParts(date);
    const part = (type: Intl.DateTimeFormatPartTypes) =>
        parts.find(item => item.type === type)?.value;
    const weekday = part("weekday");
    const year = part("year");
    const month = part("month");
    const day = part("day");
    if (!year || !month || !day || weekday === "Sat" || weekday === "Sun") {
        return undefined;
    }

    return `${year}-${month}-${day}`;
}

export function appendProvisionalCandle(
    history: HistoricalPrice[],
    quote: StockQuote,
    now = Date.now(),
): HistoricalPrice[] {
    const date = getQuoteTradingDate(quote, now);
    const latest = history.at(-1);
    if (
        !latest ||
        !date ||
        date <= latest.time ||
        !Number.isFinite(quote.price) ||
        quote.price <= 0
    ) {
        return history;
    }

    const validPrice = (value: number | undefined): value is number =>
        value !== undefined && Number.isFinite(value) && value > 0;
    const open = validPrice(quote.open) ? quote.open : quote.price;
    const high = validPrice(quote.high) ? quote.high : quote.price;
    const low = validPrice(quote.low) ? quote.low : quote.price;

    return [...history, {
        time: date,
        open,
        high: Math.max(high, open, quote.price),
        low: Math.min(low, open, quote.price),
        close: quote.price,
        volume: 0,
        isProvisional: true,
    }];
}
