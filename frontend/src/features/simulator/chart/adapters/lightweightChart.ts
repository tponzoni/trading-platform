import {
  CandlestickSeries,
  createChart,
  HistogramSeries,
  LineSeries,
  LineStyle,
  type IChartApi,
  type ISeriesApi,
  type Time,
} from "lightweight-charts";

import type { HistoricalPrice } from "../../../market/types";
import type { MarketChartEvent } from "../data/marketEvents";

import {
  createChartEventOverlay,
  type ChartEventOverlay,
} from "./chartEventOverlay";
import type { ChartType } from "../../../../shared/services/storage/userPreferences";

import {
  createStopLossOverlay,
  type StopLossOptions,
  type StopLossOverlay,
} from "./stopLossOverlay";

export interface LightweightChartAdapter {
  setHistory(
    history: HistoricalPrice[],
    symbol?: string,
  ): void;

  setComparisonHistories(
    histories:
    readonly ComparisonHistory[],
  ): void;

  setEvents(events: readonly MarketChartEvent[]): void;

  setChartType(chartType: ChartType): void;
  setStopPrice(
    options: StopLossOptions
  ): void;

  resize(width: number, height: number): void;

  refresh(width: number, height: number): void;

  destroy(): void;
}

export interface ComparisonHistory {
  symbol: string;
  history:
  readonly HistoricalPrice[];
}

export function createLightweightChart(
  container: HTMLDivElement,
): LightweightChartAdapter {
  const chart: IChartApi = createChart(container, {
    // autoSize: true,

    layout: {
      background: {
        color: "#ffffff",
      },

      textColor: "#374151",
    },

    grid: {
      vertLines: {
        color: "#f3f4f6",
      },

      horzLines: {
        color: "#f3f4f6",
      },
    },

    rightPriceScale: {
      borderColor: "#e5e7eb",

      scaleMargins: {
        top: 0.08,
        bottom: 0.25,
      },
    },

    timeScale: {
      borderColor: "#e5e7eb",
      timeVisible: true,
      secondsVisible: false,
    },

    crosshair: {
      vertLine: {
        labelVisible: true,
      },

      horzLine: {
        labelVisible: true,
      },
    },
  });

  const candleSeries: ISeriesApi<"Candlestick"> =
    chart.addSeries(CandlestickSeries, {
      upColor: "#16a34a",
      downColor: "#dc2626",
      borderVisible: false,
      wickUpColor: "#16a34a",
      wickDownColor: "#dc2626",
      visible: true,
    });

  const lineSeries: ISeriesApi<"Line"> = chart.addSeries(
    LineSeries,
    {
      color: "#2563eb",
      lineWidth: 2,
      priceLineVisible: true,
      lastValueVisible: true,
      crosshairMarkerVisible: true,
      crosshairMarkerRadius: 4,
      visible: false,
    },
  );

  const comparisonSeries =
    new Map<
      string,
      ISeriesApi<"Line">
    >();

  const comparisonColors = [
    "#9333ea",
    "#0891b2",
    "#ea580c",
    "#4f46e5",
    "#65a30d",
  ];

  let activeSymbol:
    string | undefined;

  const volumeSeries: ISeriesApi<"Histogram"> =
    chart.addSeries(HistogramSeries, {
      priceFormat: {
        type: "volume",
      },

      priceScaleId: "",
      lastValueVisible: false,
      priceLineVisible: false,
    });

  volumeSeries.priceScale().applyOptions({
    scaleMargins: {
      top: 0.78,
      bottom: 0,
    },
  });

  const candleStopPriceLine = candleSeries.createPriceLine({
    price: 0,
    color: "#ef4444",
    lineWidth: 2,
    lineStyle: LineStyle.Solid,
    axisLabelVisible: false,
    lineVisible: false,
    title: "",
  });

  const lineStopPriceLine = lineSeries.createPriceLine({
    price: 0,
    color: "#ef4444",
    lineWidth: 2,
    lineStyle: LineStyle.Solid,
    axisLabelVisible: false,
    lineVisible: false,
    title: "",
  });

  const eventOverlay: ChartEventOverlay =
    createChartEventOverlay(chart, container);

  let activeChartType:
    ChartType = "candles";

  const stopLossOverlay:
    StopLossOverlay =
    createStopLossOverlay(

      chart,

      container,

      () =>
        activeChartType ===
          "candles"

          ? candleSeries

          : lineSeries,

      setDisplayedStopPrice

    );

  function handleVisibleRangeChanged():
    void {

    stopLossOverlay.update();

  }

  chart
    .timeScale()
    .subscribeVisibleLogicalRangeChange(
      handleVisibleRangeChanged
    );

  function setHistory(
    history: HistoricalPrice[],
    symbol?: string,
  ): void {
    activeSymbol =
      symbol
        ?.trim()
        .toUpperCase();

    candleSeries.setData(
      history.map(candle => ({
        time: candle.time as Time,
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
      })),
    );

    lineSeries.setData(
      history.map(candle => ({
        time: candle.time as Time,
        value: candle.close,
      })),
    );

    lineSeries.applyOptions({
      title:
        "",
    });

    volumeSeries.setData(
      history.map(candle => ({
        time: candle.time as Time,
        value: candle.volume,

        color:
          candle.close >= candle.open
            ? "rgba(22, 163, 74, 0.45)"
            : "rgba(220, 38, 38, 0.45)",
      })),
    );

    chart.timeScale().fitContent();

    eventOverlay.setHistory(history);
    stopLossOverlay.update();
  }

  function setComparisonHistories(
    histories:
    readonly ComparisonHistory[],
  ): void {
    const nextSymbols =
      new Set(
        histories
          .map(item =>
            item.symbol
              .trim()
              .toUpperCase()
          )
          .filter(
            symbol =>
              symbol !==
              activeSymbol
          )
      );

    comparisonSeries.forEach(
      (series, symbol) => {
        if (
          nextSymbols.has(
            symbol
          )
        ) {
          return;
        }

        chart.removeSeries(
          series
        );
        comparisonSeries.delete(
          symbol
        );
      }
    );

    histories.forEach(
      (item, index) => {
        const symbol =
          item.symbol
            .trim()
            .toUpperCase();

        if (
          !symbol ||
          symbol ===
          activeSymbol
        ) {
          return;
        }

        let series =
          comparisonSeries.get(
            symbol
          );

        if (!series) {
          series =
            chart.addSeries(
              LineSeries,
              {
                color:
                  comparisonColors[
                    index %
                    comparisonColors.length
                  ],
                lineWidth: 2,
                priceLineVisible:
                  false,
                lastValueVisible:
                  true,
                crosshairMarkerVisible:
                  false,
                title:
                  symbol,
                visible:
                  activeChartType ===
                  "line",
              },
            );

          comparisonSeries.set(
            symbol,
            series,
          );
        }

        series.setData(
          item.history.map(
            candle => ({
              time:
                candle.time as Time,
              value:
                candle.close,
            })
          )
        );
      }
    );
  }

  function setEvents(
    events: readonly MarketChartEvent[],
  ): void {
    eventOverlay.setEvents(events);
  }

  function setChartType(
    chartType: ChartType
  ): void {

    activeChartType =
      chartType;

    candleSeries.applyOptions({

      visible:
        chartType ===
        "candles",

    });

    lineSeries.applyOptions({

      visible:
        chartType ===
        "line",

    });

    comparisonSeries.forEach(
      series =>
        series.applyOptions({
          visible:
            chartType ===
            "line",
        })
    );

    stopLossOverlay.update();

  }
  function setStopPrice(
    options: StopLossOptions
  ): void {

    stopLossOverlay.setOptions(
      options
    );

  }
  function setDisplayedStopPrice(
    stopPrice: number | undefined
  ): void {

    const hasStopPrice =
      stopPrice !== undefined &&
      Number.isFinite(stopPrice) &&
      stopPrice > 0;

    const price =
      hasStopPrice
        ? stopPrice
        : 0;

    candleStopPriceLine.applyOptions({

      price,

      axisLabelVisible:
        hasStopPrice,

      lineVisible:
        hasStopPrice,

    });

    lineStopPriceLine.applyOptions({

      price,

      axisLabelVisible:
        hasStopPrice,

      lineVisible:
        hasStopPrice,

    });

  }

  function resize(
    width: number,
    height: number
  ): void {

    if (
      width <= 0 ||
      height <= 0
    ) {
      return;
    }

    chart.resize(
      width,
      height
    );

    eventOverlay.update();

    stopLossOverlay.update();

  }

  function refresh(
    width: number,
    height: number
  ): void {
    resize(
      width,
      height
    );

    chart
      .timeScale()
      .fitContent();

    eventOverlay.update();

    stopLossOverlay.update();
  }

  function destroy(): void {

    chart
      .timeScale()
      .unsubscribeVisibleLogicalRangeChange(
        handleVisibleRangeChanged
      );

    stopLossOverlay.destroy();

    eventOverlay.destroy();

    chart.remove();

  }

  return {
    setHistory,
    setComparisonHistories,
    setEvents,
    setChartType,
    setStopPrice,
    resize,
    refresh,
    destroy,
  };
}