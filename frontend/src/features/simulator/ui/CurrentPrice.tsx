import type {
  HistoricalPrice,
  StockQuote,
} from "../types";

type CurrentPriceProps = {
  quote: StockQuote | undefined;
  history: readonly HistoricalPrice[];
};

export function CurrentPrice({
  quote,
  history,
}: CurrentPriceProps) {
  if (!quote) {
    return (
      <div className="">
      </div>
    );
  }

  const firstClose =
    history[0]?.close;

  const previousClose =
    quote.previousClose;

  const dailyChange =
    previousClose != null &&
    Number.isFinite(previousClose) &&
    previousClose > 0
      ? (quote.price / previousClose - 1) * 100
      : undefined;

  const percentageChange =
    firstClose &&
    firstClose > 0
      ? (
          (quote.price /
            firstClose -
            1) *
          100
        )
      : undefined;

  const rangePeakHigh =
    history.reduce(
      (highest, candle) =>
        Math.max(
          highest,
          candle.high,
        ),
      Number.NEGATIVE_INFINITY,
    );

  const rangePeakCandle =
    history.reduce<
      HistoricalPrice | undefined
    >(
      (peak, candle) =>
        peak === undefined ||
        candle.high >
          peak.high
          ? candle
          : peak,
      undefined,
    );

  const latestCandle =
    history.at(-1);

  function getCalendarDayDistance(
    fromDate:
      string,
    toDate:
      string,
  ): number {
    const from =
      new Date(
        `${fromDate}T00:00:00Z`
      ).getTime();

    const to =
      new Date(
        `${toDate}T00:00:00Z`
      ).getTime();

    return Math.max(
      0,
      Math.round(
        (to -
          from) /
          (1000 *
            60 *
            60 *
            24)
      ),
    );
  }

  const drawdown =
    Number.isFinite(
      rangePeakHigh
    ) &&
    rangePeakHigh >
      0
      ? (
          Math.min(
            0,
            (
              quote.price /
                rangePeakHigh -
              1
            ) *
              100,
          )
        )
      : undefined;

  const changeColor =
    percentageChange === undefined
      ? "text-gray-500"
      : percentageChange > 0
        ? "text-green-600"
        : percentageChange < 0
          ? "text-red-600"
          : "text-gray-500";

  return (
    <div className="flex items-baseline gap-3 rounded">
      {/* <div className="text-2xl font-bold">
        {quote.symbol}
      </div> */}

      <div className="text-2xl">
        ${quote.price.toFixed(2)}
      </div>

      {dailyChange !== undefined && (
        <div
          className={`text-2xl font-semibold ${
            dailyChange > 0
              ? "text-green-600"
              : dailyChange < 0
                ? "text-red-600"
                : "text-gray-500"
          }`}
          title="Change from previous trading close"
        >
          1D {dailyChange > 0 ? "+" : ""}
          {dailyChange.toFixed(2)}%
        </div>
      )}

      {percentageChange !== undefined && (
        <div
          className={`
            text-2xl
            font-semibold
            ${changeColor}
          `}
        >
          {percentageChange > 0
            ? "+"
            : ""}
          {percentageChange.toFixed(2)}%
        </div>
      )}

      {drawdown !== undefined && (
        <div className="flex items-center gap-2">
          <div
            className="
              text-2xl
              font-semibold
              text-red-600
            "
            title={
              "Drawdown from the selected range's highest OHLC high"
            }
          >
            DD {drawdown.toFixed(2)}%
          </div>

          <div
            className="
              text-sm
              text-gray-500
            "
            title={
              "Selected range peak date to latest current date"
            }
          >
            {rangePeakCandle &&
            latestCandle
              ? [
                  `Peak ${rangePeakCandle.time}`,
                  `Current ${latestCandle.time}`,
                  `${getCalendarDayDistance(
                    rangePeakCandle.time,
                    latestCandle.time,
                  )}d`,
                ].join(" → ")
              : "Peak / current dates unavailable"}
          </div>
        </div>
      )}

      {/* <div className="mt-2 text-sm text-gray-500">
        NASDAQ • USD
      </div> */}
    </div>
  );
}