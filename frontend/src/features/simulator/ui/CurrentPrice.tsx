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
      )}

      {/* <div className="mt-2 text-sm text-gray-500">
        NASDAQ • USD
      </div> */}
    </div>
  );
}