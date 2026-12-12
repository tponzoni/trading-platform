import { useEffect, useMemo, useRef } from "react";

import type { MarketData } from "../types";

import {
  createLightweightChart,
  type LightweightChartAdapter,
} from "./adapters/lightweightChart";

import { MARKET_CHART_EVENTS } from "./data/marketEvents";

import type {
  ChartType,
} from "../../../shared/services/storage/userPreferences";

import {
  updateUserPreferences,
} from "../../../shared/services/storage/userPreferencesService";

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

  onChartTypeChange(
    chartType: ChartType
  ): void;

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

  onChartTypeChange,

  stopPrice,

  minimumStopPrice,

  onStopPriceSave,

}: MarketChartProps) {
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
    );
  }, [
    marketData.history,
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

  function handleChartTypeSelected(
    selectedChartType: ChartType,
  ): void {
    onChartTypeChange(
      selectedChartType
    );

    updateUserPreferences({
      chartType: selectedChartType,
    });
  }

  const activeButtonClassName = `
    rounded
    bg-white
    px-3
    py-1
    text-sm
    font-medium
    shadow-sm
  `;

  const inactiveButtonClassName = `
    rounded
    px-3
    py-1
    text-sm
    text-gray-500
    hover:bg-white
    hover:text-gray-900
  `;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-2 flex justify-end">
        <div
          className="
            inline-flex
            rounded
            border
            border-gray-200
            bg-gray-50
            p-0.5
          "
          role="group"
          aria-label="Chart type"
        >
          <button
            type="button"
            aria-pressed={chartType === "candles"}
            onClick={() => handleChartTypeSelected("candles")}
            className={
              chartType === "candles"
                ? `${activeButtonClassName} text-gray-900`
                : inactiveButtonClassName
            }
          >
            Candles
          </button>

          <button
            type="button"
            aria-pressed={chartType === "line"}
            onClick={() => handleChartTypeSelected("line")}
            className={
              chartType === "line"
                ? `${activeButtonClassName} text-blue-600`
                : `${inactiveButtonClassName} hover:text-blue-600`
            }
          >
            Line
          </button>
        </div>
      </div>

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