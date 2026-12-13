import {
  getMarketRecord,
} from "../../market/services/marketRepository";
import type {
  MovingAveragePeriod,
} from "../chart/movingAverage";
import {
  isSmaBreakout,
} from "../chart/movingAverage";

export async function getSmaBreakoutSymbols(
  symbols:
    readonly string[],
  period:
    MovingAveragePeriod,
): Promise<Set<string>> {
  const results =
    await Promise.all(
      symbols.map(
        async symbol => {
          const normalizedSymbol =
            symbol
              .trim()
              .toUpperCase();

          if (
            !normalizedSymbol
          ) {
            return undefined;
          }

          try {
            const marketRecord =
              await getMarketRecord(
                normalizedSymbol
              );

            if (
              !marketRecord ||
              !isSmaBreakout(
                marketRecord.history,
                period,
              )
            ) {
              return undefined;
            }

            return normalizedSymbol;
          } catch (error) {
            console.error(
              `Unable to check SMA breakout for ${normalizedSymbol}.`,
              error,
            );

            return undefined;
          }
        }
      )
    );

  return new Set(
    results.filter(
      (
        symbol,
      ): symbol is string =>
        symbol !== undefined
    )
  );
}
