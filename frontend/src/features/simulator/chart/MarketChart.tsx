import { useEffect, useMemo, useRef } from "react";

import type { MarketData } from "../types";

import {
  createLightweightChart,
  type LightweightChartAdapter,
} from "./adapters/lightweightChart";

import { MARKET_CHART_EVENTS } from "./data/marketEvents";

import { getQuoteTradingDate } from "../services/provisionalCandle";

import type {
  ChartType,
} from "../../../shared/services/storage/userPreferences";
import type {
  MovingAverageConfig,
} from "./movingAverage";

type MarketChartProps = {

  isPortfolioCollapsed:
  boolean;

  selectedSymbol:
  string | undefined;

  marketData:
  MarketData;

  comparisonMarketData:
  readonly MarketData[];

  chartType:
  ChartType;

  movingAverages:
  readonly MovingAverageConfig[];

  stopPrice:
  number | undefined;

  minimumStopPrice:
  number | undefined;

  onStopPriceSave(
    price: number
  ): void;

};

export function MarketChart({

  isPortfolioCollapsed,

  selectedSymbol,

  marketData,

  comparisonMarketData,

  chartType,

  movingAverages,

  stopPrice,

  minimumStopPrice,

  onStopPriceSave,

}: MarketChartProps) {
  const latestCandle = marketData.history.at(-1);
  const quoteDate = marketData.quote
    ? getQuoteTradingDate(marketData.quote)
    : undefined;
  const quoteTime = quoteDate && marketData.quote?.timestamp
    ? new Intl.DateTimeFormat("en-US", {
        timeZone: "America/New_York",
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(marketData.quote.timestamp * 1000))
    : undefined;
  const containerRef = useRef<HTMLDivElement | null>(null);

  const chartRef = useRef<LightweightChartAdapter | undefined>(
    undefined,
  );

  const chartEvents = useMemo(
    () =>
      MARKET_CHART_EVENTS.filter(event => {
        const firstVisibleDate =
          marketData.history[0]?.time;

        if (
          firstVisibleDate &&
          event.date <
            firstVisibleDate
        ) {
          return false;
        }

        if (!event.symbols || event.symbols.length === 0) {
          return true;
        }

        if (!selectedSymbol) {
          return false;
        }

        return event.symbols.some(
          symbol =>
            symbol.trim().toUpperCase() === selectedSymbol,
        );
      }),
    [
      selectedSymbol,
      marketData.history,
    ],
  );

  useEffect(() => {
    const container = containerRef.current;

    if (!container) {
      return;
    }

    const chart = createLightweightChart(container);

    chartRef.current = chart;

    let resizeFrame =
      0;

    const resizeObserver = new ResizeObserver(entries => {
      const entry = entries[0];

      if (!entry) {
        return;
      }

      const { width, height } = entry.contentRect;

      cancelAnimationFrame(
        resizeFrame
      );

      resizeFrame =
        requestAnimationFrame(() => {
          chart.refresh(
            width,
            height,
          );
        });
    });

    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(
        resizeFrame
      );
      resizeObserver.disconnect();
      chart.destroy();
      chartRef.current = undefined;
    };
  }, []);

  useEffect(() => {
    let secondFrame =
      0;

    const firstFrame =
      requestAnimationFrame(() => {
        secondFrame =
          requestAnimationFrame(() => {
            const container =
              containerRef.current;

            if (!container) {
              return;
            }

            chartRef.current?.refresh(
              container.clientWidth,
              container.clientHeight,
            );
          });
      });

    return () => {
      cancelAnimationFrame(
        firstFrame
      );
      cancelAnimationFrame(
        secondFrame
      );
    };
  }, [
    isPortfolioCollapsed,
  ]);

  useEffect(() => {
    chartRef.current?.setHistory(
      marketData.history,
      selectedSymbol,
      marketData.quote?.price,
    );
  }, [
    marketData.history,
    marketData.quote?.price,
    selectedSymbol,
  ]);

  useEffect(() => {
    chartRef.current?.setComparisonHistories(
      comparisonMarketData
        .map(item => ({
          symbol:
            item.quote?.symbol,
          history:
            item.history,
        }))
        .filter(
          (
            item,
          ): item is {
            symbol: string;
            history:
            MarketData["history"];
          } =>
            item.symbol !== undefined
        )
    );
  }, [
    comparisonMarketData,
  ]);

  useEffect(() => {
    chartRef.current?.setEvents(chartEvents);
  }, [chartEvents]);

  useEffect(() => {
    chartRef.current?.setMovingAverages(
      movingAverages
    );
  }, [
    movingAverages,
  ]);

  useEffect(() => {

    chartRef.current?.setStopPrice({

      price:
        stopPrice,

      minimumPrice:
        minimumStopPrice,

      onSaveRequested:
        onStopPriceSave,

    });

  }, [
    stopPrice,
    minimumStopPrice,
    onStopPriceSave,
  ]);

  useEffect(() => {
    chartRef.current?.setChartType(chartType);
  }, [chartType]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      {latestCandle && marketData.quote && (
        <div className="text-xs text-amber-700">
          {marketData.quoteRefreshFailed && "Quote refresh failed; using cached quote. "}
          {quoteTime ? `Quote as of ${quoteTime} ET. ` : "Quote date unavailable for chart. "}
          {latestCandle.isProvisional
            ? `Provisional ${latestCandle.time} candle; volume unavailable. Official history through ${marketData.lastOfficialHistoryDate}.`
            : `Official history through ${marketData.lastOfficialHistoryDate}.`}
        </div>
      )}
      <div
        ref={containerRef}
        className="
          relative
          min-h-0
          flex-1
          overflow-hidden
          rounded
        "
      />
    </div>
  );
}