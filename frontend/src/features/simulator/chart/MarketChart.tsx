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
  DisplayOptions,
  Theme,
} from "../../../shared/services/storage/userPreferences";
import type {
  MovingAverageConfig,
} from "./movingAverage";
import { getVixHistory } from "../../market/services/vixHistory";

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

  displayOptions: DisplayOptions;
  theme: Theme;

  movingAverages:
  readonly MovingAverageConfig[];

  stopPrice:
  number | undefined;
  currentPrice: number | undefined;

  averageCost: number | undefined;

  minimumStopPrice:
  number | undefined;

  onStopPriceSave(
    price: number
  ): void;
  onStopPricePreview(
    price: number | undefined
  ): void;

};

export function MarketChart({

  isPortfolioCollapsed,

  selectedSymbol,

  marketData,

  comparisonMarketData,

  chartType,

  displayOptions,
  theme,

  movingAverages,

  stopPrice,
  currentPrice,
  averageCost,

  minimumStopPrice,

  onStopPriceSave,
  onStopPricePreview,

}: MarketChartProps) {
  const quoteDate = marketData.quote
    ? getQuoteTradingDate(marketData.quote)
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
          return displayOptions.marketEvents;
        }

        if (!displayOptions.stockEvents || !selectedSymbol) {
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
      displayOptions.marketEvents,
      displayOptions.stockEvents,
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
      marketData.previousCloseBeforeHistory,
      quoteDate,
      marketData.quote?.previousClose,
    );
  }, [
    marketData.history,
    marketData.quote?.price,
    marketData.previousCloseBeforeHistory,
    marketData.quote?.previousClose,
    quoteDate,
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
      displayOptions.sma
        ? movingAverages
        : movingAverages.filter(average => average.type !== "sma"),
    );
  }, [
    movingAverages,
    displayOptions.sma,
  ]);

  useEffect(() => {

    chartRef.current?.setStopPrice({

      price:
        displayOptions.stopLoss ? stopPrice : undefined,

      minimumPrice:
        displayOptions.stopLoss ? minimumStopPrice : undefined,

      onSaveRequested:
        onStopPriceSave,

      currentPrice,
      onPreviewChanged: onStopPricePreview,
    });

  }, [
    stopPrice,
    minimumStopPrice,
    onStopPriceSave,
    displayOptions.stopLoss,
    currentPrice,
    onStopPricePreview,
  ]);

  useEffect(() => {
    chartRef.current?.setAverageCost(averageCost);
  }, [averageCost]);

  useEffect(() => {
    chartRef.current?.setTechnicalSignals(
      displayOptions.technicalSignals ? marketData.technicalSignals : [],
    );
  }, [displayOptions.technicalSignals, marketData.technicalSignals]);

  useEffect(() => {
    if (!displayOptions.vix) {
      chartRef.current?.setVixHistory([]);
      chartRef.current?.setVixVisible(false);
      return;
    }
    const fromDate = marketData.history[0]?.time;
    const toDate = marketData.history.at(-1)?.time;
    if (!fromDate || !toDate) return;
    let cancelled = false;
    chartRef.current?.setVixVisible(true);
    void getVixHistory(fromDate, toDate).then(history => {
      if (!cancelled) chartRef.current?.setVixHistory(history);
    });
    return () => { cancelled = true; };
  }, [displayOptions.vix, marketData.history]);

  useEffect(() => {
    chartRef.current?.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    chartRef.current?.setDrawdownVisible(displayOptions.drawdown);
    chartRef.current?.setVolumeVisible(displayOptions.volume);
    chartRef.current?.setDateAxisVisible(displayOptions.dateAxis);
  }, [displayOptions.drawdown, displayOptions.volume, displayOptions.dateAxis]);

  useEffect(() => {
    chartRef.current?.setCurrentPriceLineVisible(displayOptions.currentPriceLine);
  }, [displayOptions.currentPriceLine]);

  useEffect(() => {
    chartRef.current?.setChartType(chartType);
  }, [chartType]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      {marketData.quote && (marketData.quoteRefreshFailed || !quoteDate) && (
        <div className="text-xs text-amber-700">
          {marketData.quoteRefreshFailed && "Quote refresh failed; using cached quote. "}
          {!quoteDate && "Quote date unavailable for chart."}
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