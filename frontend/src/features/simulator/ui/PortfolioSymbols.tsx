import { useEffect, useRef } from "react";
import { playClick } from "../../../shared/sounds/soundService";
import type {
  Portfolio,
} from "../../portfolio/types";
import type {
  VolumeActivity,
} from "../../market/services/getSymbolIndicators";

type PortfolioSymbolsProps = {

  portfolio: Portfolio | undefined;

  symbolsAtRangeHigh:
  ReadonlySet<string>;

  volumeActivityBySymbol:
  ReadonlyMap<string, VolumeActivity>;

  onSelect: (
    symbol: string
  ) => void;

  onDelete: (
    symbol: string
  ) => void;

};

export function PortfolioSymbols({
  portfolio,
  symbolsAtRangeHigh,
  volumeActivityBySymbol,
  onSelect,
  onDelete,
}: PortfolioSymbolsProps) {

  const clickTimeouts = useRef(
    new Map<string, ReturnType<typeof setTimeout>>(),
  );

  useEffect(() => {
    return () => {
      clickTimeouts.current.forEach(timeout => clearTimeout(timeout));
      clickTimeouts.current.clear();
    };
  }, []);

  if (!portfolio) {
    return null;
  }

  const symbols =
    [...portfolio.symbols]
      .sort((left, right) =>
        left.localeCompare(
          right,
          undefined,
          {
            sensitivity: "base",
          },
        )
      );

  return (

    <div className="flex flex-wrap gap-2">

      {symbols.map((symbol) => {

        const normalizedSymbol =
          symbol
            .trim()
            .toUpperCase();

        const isSelected =
          portfolio.selectedSymbol ===
          symbol;

        const isAtRangeHigh =
          symbolsAtRangeHigh.has(
            normalizedSymbol
          );

        const volumeActivity =
          volumeActivityBySymbol.get(
            normalizedSymbol
          );

        const borderClassName =
          volumeActivity
            ? "border-purple-500 shadow-sm shadow-purple-100"
            : isAtRangeHigh
              ? "border-emerald-300 shadow-sm shadow-emerald-100"
              : "border-transparent";

        const selectionClassName =
          isSelected
            ? `
              bg-blue-600
              text-white
            `
            : `
              bg-gray-100
              text-gray-900
              hover:bg-blue-100
            `;

        const tooltip = [
          isAtRangeHigh
            ? "Latest close or high is the highest in the selected range"
            : "",
          volumeActivity
            ? `5-session average volume: ${volumeActivity.recentFiveDayRatio.toFixed(1)}× prior 20-session average`
            : "",
          volumeActivity
            ? `Latest completed day: ${volumeActivity.latestDayRatio.toFixed(1)}× prior 20-session average${
                volumeActivity.latestDayRatio >= 2 ? " (spike)" : ""
              }`
            : "",
        ].filter(Boolean).join(". ");

        return (

          <button

            key={symbol}

            type="button"

            title={
              tooltip || symbol
            }

            onClick={event => {
              const existingTimeout =
                clickTimeouts.current.get(symbol);

              if (existingTimeout) {
                clearTimeout(existingTimeout);
                clickTimeouts.current.delete(symbol);
              }

              if (event.detail > 1) {
                return;
              }

              const timeout = setTimeout(() => {
                clickTimeouts.current.delete(symbol);
                playClick();
                onSelect(symbol);
              }, 400);

              clickTimeouts.current.set(symbol, timeout);
            }}

            onDoubleClick={() => {
              const timeout =
                clickTimeouts.current.get(symbol);

              if (timeout) {
                clearTimeout(timeout);
                clickTimeouts.current.delete(symbol);
              }

              onDelete(symbol);
            }}

            className={`
              rounded
              border-2
              px-2
              py-1
              text-sm
              transition-colors
              ${selectionClassName}
              ${borderClassName}
            `}
          >

            {symbol}

          </button>

        );

      })}

    </div>

  );

}