import {
  CandlestickSeries,
  createChart,
  createSeriesMarkers,
  createTextWatermark,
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
  calculateMovingAverage,
  EMA_LINE_COLOR,
  SMA_LINE_COLOR,
  type MovingAverageConfig,
} from "../movingAverage";

import {
  createChartEventOverlay,
  type ChartEventOverlay,
} from "./chartEventOverlay";
import {
  createDrawdownOverlay,
  type DrawdownOverlay,
} from "./drawdownOverlay";
import type { ChartType, Theme } from "../../../../shared/services/storage/userPreferences";

import {
  createStopLossOverlay,
  type StopLossOptions,
  type StopLossOverlay,
} from "./stopLossOverlay";
import { createPriceChangeTooltip } from "./priceChangeTooltip";
import type { TechnicalSignal } from "../../services/technicalSignals";

export interface LightweightChartAdapter {
  setHistory(
    history: HistoricalPrice[],
    symbol?: string,
    currentPrice?: number,
    previousCloseBeforeHistory?: number,
    quoteDate?: string,
    quotePreviousClose?: number | null,
  ): void;

  setComparisonHistories(
    histories:
    readonly ComparisonHistory[],
  ): void;

  setEvents(events: readonly MarketChartEvent[]): void;

  setMovingAverages(
    movingAverages:
    readonly MovingAverageConfig[],
  ): void;

  setChartType(chartType: ChartType): void;
  setDrawdownVisible(visible: boolean): void;
  setVolumeVisible(visible: boolean): void;
  setDateAxisVisible(visible: boolean): void;
  setStopPrice(
    options: StopLossOptions
  ): void;
  setAverageCost(price: number | undefined): void;
  setTechnicalSignals(signals: readonly TechnicalSignal[]): void;
  setCurrentPriceLineVisible(visible: boolean): void;
  setVixHistory(history: readonly HistoricalPrice[]): void;
  setVixVisible(visible: boolean): void;
  setTheme(theme: Theme): void;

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
  let ohlcRange =
    {
      min:
        0,
      max:
        0,
    };
  let activeAverageCost: number | undefined;
  let displayedStopPrice: number | undefined;
    let activePriceHistory: readonly HistoricalPrice[] = [];

  function getOhlcAutoscaleInfo():
    {
      priceRange:
      {
        minValue:
        number;
        maxValue:
        number;
      };
    } {
    const minValue = Number.isFinite(activeAverageCost)
      ? Math.min(ohlcRange.min, activeAverageCost as number)
      : ohlcRange.min;
    const maxValue = Number.isFinite(activeAverageCost)
      ? Math.max(ohlcRange.max, activeAverageCost as number)
      : ohlcRange.max;

    return {
      priceRange:
        {
          minValue:
            minValue,
          maxValue:
            maxValue,
        },
    };
  }

  const chart: IChartApi = createChart(container, {
    // autoSize: true,

    layout: {
      background: {
        color: "#ffffff",
      },

      textColor: "#374151",
      attributionLogo:
        false,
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
  const symbolWatermark = createTextWatermark(chart.panes()[0], {
    horzAlign: "left",
    vertAlign: "top",
    lines: [
      {
        text: " ",
        color: "transparent",
        fontSize: 18,
        fontStyle: "normal",
        fontFamily: "system-ui, sans-serif",
      },
      {
        text: "",
        color: "rgba(107, 114, 128, 0.10)",
        fontSize: 140,
        fontStyle: "bold",
        fontFamily: "system-ui, sans-serif",
      },
    ],
  });

  const candleSeries: ISeriesApi<"Candlestick"> =
    chart.addSeries(CandlestickSeries, {
      upColor: "#16a34a",
      downColor: "#dc2626",
      borderVisible: false,
      wickUpColor: "#16a34a",
      wickDownColor: "#dc2626",
      visible: true,
      autoscaleInfoProvider:
        getOhlcAutoscaleInfo,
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
      autoscaleInfoProvider:
        getOhlcAutoscaleInfo,
    },
  );
  const candleSignalMarkers = createSeriesMarkers(candleSeries, [], { zOrder: "top" });
  const lineSignalMarkers = createSeriesMarkers(lineSeries, [], { zOrder: "top" });
  let activeTechnicalSignals: readonly TechnicalSignal[] = [];

  const comparisonSeries =
    new Map<
      string,
      ISeriesApi<"Line">
    >();

  const movingAverageSeries =
    new Map<
      string,
      ISeriesApi<"Line">
    >();

  let activeMovingAverages:
    readonly MovingAverageConfig[] =
    [];

  let activeHistory:
    readonly HistoricalPrice[] =
    [];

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
  const vixSeries: ISeriesApi<"Line"> = chart.addSeries(LineSeries, {
    color: "rgba(139, 92, 246, 0.72)",
    lineWidth: 2,
    lineStyle: LineStyle.Dashed,
    priceLineVisible: false,
    lastValueVisible: false,
    crosshairMarkerVisible: false,
    priceScaleId: "vix",
    visible: false,
    title: "",
  });
  chart.priceScale("vix").applyOptions({
    visible: false,
    scaleMargins: { top: 0.08, bottom: 0.25 },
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
  const candleAverageCostLine = candleSeries.createPriceLine({
    price: 0,
    color: "#16a34a",
    lineWidth: 2,
    lineStyle: LineStyle.Dashed,
    axisLabelVisible: false,
    lineVisible: false,
    title: "",
  });
  const lineAverageCostLine = lineSeries.createPriceLine({
    price: 0,
    color: "#16a34a",
    lineWidth: 2,
    lineStyle: LineStyle.Dashed,
    axisLabelVisible: false,
    lineVisible: false,
    title: "",
  });

  const eventOverlay: ChartEventOverlay =
    createChartEventOverlay(chart, container);

  const drawdownOverlay:
    DrawdownOverlay =
    createDrawdownOverlay(
      chart,
      () =>
        activeChartType ===
          "candles"
          ? candleSeries
          : lineSeries,
    );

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

  const priceChangeTooltip = createPriceChangeTooltip(
    chart,
    container,
    () => activeChartType === "candles" ? candleSeries : lineSeries,
    () => volumeSeries,
    () => activeChartType,
  );

  function handleVisibleRangeChanged():
    void {

    priceChangeTooltip.hide();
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
    currentPrice?: number,
    previousCloseBeforeHistory?: number,
    quoteDate?: string,
    quotePreviousClose?: number | null,
  ): void {
    priceChangeTooltip.setHistory(
      history,
      previousCloseBeforeHistory,
      quoteDate,
      quotePreviousClose,
    );
    ohlcRange =
      history.reduce(
        (range, candle) => ({
          min:
            Math.min(
              range.min,
              candle.low,
            ),
          max:
            Math.max(
              range.max,
              candle.high,
            ),
        }),
        {
          min:
            Number.POSITIVE_INFINITY,
          max:
            Number.NEGATIVE_INFINITY,
        },
      );

    if (
      !Number.isFinite(
        ohlcRange.min
      )
    ) {
      ohlcRange =
        {
          min:
            0,
          max:
            0,
        };
    }

    activeHistory =
      history;
    activePriceHistory = history;

    activeSymbol =
      symbol
        ?.trim()
        .toUpperCase();
    symbolWatermark.applyOptions({
      lines: [
        {
          text: " ",
          color: "transparent",
          fontSize: 18,
          fontStyle: "normal",
          fontFamily: "system-ui, sans-serif",
        },
        {
          text: activeSymbol ? `\u00a0\u00a0${activeSymbol}` : "",
          color: "rgba(107, 114, 128, 0.10)",
          fontSize: 140,
          fontStyle: "bold",
          fontFamily: "system-ui, sans-serif",
        },
      ],
      visible: activeSymbol !== undefined,
    });

    candleSeries.setData(
      history.map(candle => ({
        time: candle.time as Time,
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
      })),
    );

    updatePriceLineSegments();

    lineSeries.applyOptions({
      title:
        "",
    });
    const completedHistory = history.filter(candle => !candle.isProvisional);
    const maximumVolume = completedHistory.reduce(
      (maximum, candle) => Math.max(maximum, candle.volume > 0 ? candle.volume : 0),
      0,
    );
    const unavailableVolumeMarker = maximumVolume > 0 ? maximumVolume * 0.003 : 1;
    volumeSeries.setData(
      completedHistory.map(candle => ({
        time: candle.time as Time,
        value: candle.volume > 0 ? candle.volume : unavailableVolumeMarker,

        color:
          candle.volume <= 0
            ? "rgba(107, 114, 128, 0.65)"
            : candle.close >= candle.open
              ? "rgba(22, 163, 74, 0.45)"
              : "rgba(220, 38, 38, 0.45)",
      })),
    );

    chart.timeScale().fitContent();

    eventOverlay.setHistory(history);
    drawdownOverlay.setHistory(
      history,
      currentPrice,
    );
    stopLossOverlay.update();
    updateMovingAverages();
  }

  function updateMovingAverages():
    void {
    const activeKeys =
      new Set(
        activeMovingAverages.map(
          average =>
            `${average.type}-${average.period}`
        )
      );

    movingAverageSeries.forEach(
      (series, key) => {
        if (
          activeKeys.has(
            key
          )
        ) {
          return;
        }

        chart.removeSeries(
          series
        );
        movingAverageSeries.delete(
          key
        );
      }
    );

    activeMovingAverages.forEach(
      average => {
        const key =
          `${average.type}-${average.period}`;

        let series =
          movingAverageSeries.get(
            key
          );

        if (!series) {
          series =
            chart.addSeries(
              LineSeries,
              {
                color:
                  average.type ===
                    "sma"
                    ? SMA_LINE_COLOR
                    : EMA_LINE_COLOR,
                lineWidth:
                  2,
                priceLineVisible:
                  false,
                lastValueVisible:
                  false,
                crosshairMarkerVisible:
                  false,
                title:
                  "",
                visible:
                  true,
              },
            );

          movingAverageSeries.set(
            key,
            series,
          );
        }

        series.setData(
          calculateMovingAverage(
            activeHistory,
            average,
          ).map(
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

  function setMovingAverages(
    movingAverages:
      readonly MovingAverageConfig[],
  ): void {
    activeMovingAverages =
      movingAverages;

    updateMovingAverages();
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
    priceChangeTooltip.hide();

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

    movingAverageSeries.forEach(
      series =>
        series.applyOptions({
          visible:
            true,
        })
    );

    drawdownOverlay.update();

    stopLossOverlay.update();
    updateTechnicalSignals();

  }
  function updateTechnicalSignals(): void {
    const markers = activeTechnicalSignals.map(signal => ({
      id: `${signal.kind}-${signal.time}`,
      time: signal.time as Time,
      position: signal.kind === "buy" ? "belowBar" as const : "aboveBar" as const,
      shape: signal.kind === "buy" ? "arrowUp" as const : "arrowDown" as const,
      color: signal.kind === "buy" ? "#16a34a" : "#dc2626",
      text: signal.kind === "buy" ? "B" : "S",
      size: 1,
    }));
    candleSignalMarkers.setMarkers(markers);
    lineSignalMarkers.setMarkers(markers);
  }
  function setTechnicalSignals(signals: readonly TechnicalSignal[]): void {
    activeTechnicalSignals = signals;
    priceChangeTooltip.setSignals(signals);
    updateTechnicalSignals();
  }
  function setVixHistory(history: readonly HistoricalPrice[]): void {
    vixSeries.setData(history.map(candle => ({
      time: candle.time as Time,
      value: candle.close,
    })));
    priceChangeTooltip.setVixHistory(history);
  }
  function setVixVisible(visible: boolean): void {
    vixSeries.applyOptions({ visible });
  }
  function setCurrentPriceLineVisible(visible: boolean): void {
    lineSeries.applyOptions({ priceLineVisible: visible });
    candleSeries.applyOptions({ priceLineVisible: visible });
  }
  function setStopPrice(
    options: StopLossOptions
  ): void {

    stopLossOverlay.setOptions(
      options
    );

  }
  function setAverageCost(price: number | undefined): void {
    const valid = price !== undefined && Number.isFinite(price) && price > 0;
    const value = valid ? price : 0;
    activeAverageCost = valid ? price : undefined;
    setDisplayedStopPrice(displayedStopPrice);
    updatePriceLineSegments();
    candleAverageCostLine.applyOptions({
      price: value,
      axisLabelVisible: valid,
      lineVisible: valid,
    });
    lineAverageCostLine.applyOptions({
      price: value,
      axisLabelVisible: valid,
      lineVisible: valid,
    });
    candleSeries.applyOptions({ autoscaleInfoProvider: getOhlcAutoscaleInfo });
    lineSeries.applyOptions({ autoscaleInfoProvider: getOhlcAutoscaleInfo });
  }
  function updatePriceLineSegments(): void {
    if (activeAverageCost === undefined) {
      lineSeries.setData(activePriceHistory.map(candle => ({
        time: candle.time as Time,
        value: candle.close,
        color: "#2563eb",
      })));
      return;
    }
    lineSeries.setData(activePriceHistory.map(candle => ({
      time: candle.time as Time,
      value: candle.close,
      color: candle.close >= activeAverageCost! ? "#16a34a" : "#dc2626",
    })));
  }
  function setTheme(theme: Theme): void {
    const palettes: Record<Theme, { background: string; text: string; grid: string; border: string }> = {
      light: { background: "#ffffff", text: "#374151", grid: "#f3f4f6", border: "#e5e7eb" },
      dark: { background: "#111827", text: "#d1d5db", grid: "#1f2937", border: "#374151" },
      futuristic: { background: "#020617", text: "#67e8f9", grid: "#083344", border: "#164e63" },
      matrix: { background: "#020603", text: "#86efac", grid: "#052e16", border: "#166534" },
      christmas: { background: "#071f18", text: "#fef3c7", grid: "#15372c", border: "#7f1d1d" },
      salesforce: { background: "#f8fbff", text: "#032d60", grid: "#eaf5fe", border: "#b6dff6" },
      dynamics: { background: "#faf7ff", text: "#3b0764", grid: "#f3e8ff", border: "#d8b4fe" },
      sap: { background: "#f7fbff", text: "#003366", grid: "#e6f3fb", border: "#9ccfec" },
      cnn: { background: "#111111", text: "#f5f5f5", grid: "#262626", border: "#4b1111" },
      america: { background: "#f8fafc", text: "#15305b", grid: "#e8eef7", border: "#b8c5d8" },
      brazil: { background: "#f7fff9", text: "#064e3b", grid: "#dcfce7", border: "#86d9a0" },
    };
    const palette = palettes[theme];
    vixSeries.applyOptions({
      color: theme === "matrix"
        ? "rgba(34, 197, 94, 0.78)"
        : theme === "christmas"
          ? "rgba(239, 68, 68, 0.82)"
        : theme === "cnn" || theme === "dark"
          ? "rgba(196, 181, 253, 0.82)"
          : "rgba(124, 58, 237, 0.78)",
    });
    const watermarkColor = theme === "matrix"
      ? "rgba(34, 197, 94, 0.09)"
      : theme === "christmas"
        ? "rgba(251, 191, 36, 0.11)"
      : theme === "futuristic"
        ? "rgba(103, 232, 249, 0.08)"
        : theme === "dark" || theme === "cnn"
          ? "rgba(209, 213, 219, 0.08)"
          : "rgba(100, 116, 139, 0.09)";
    symbolWatermark.applyOptions({
      lines: [
        {
          text: " ",
          color: "transparent",
          fontSize: 18,
          fontStyle: "normal",
          fontFamily: "system-ui, sans-serif",
        },
        {
          text: activeSymbol ? `\u00a0\u00a0${activeSymbol}` : "",
          color: watermarkColor,
          fontSize: 140,
          fontStyle: "bold",
          fontFamily: "system-ui, sans-serif",
        },
      ],
    });
    chart.applyOptions({
      layout: {
        background: { color: palette.background },
        textColor: palette.text,
      },
      grid: {
        vertLines: { color: palette.grid },
        horzLines: { color: palette.grid },
      },
      rightPriceScale: {
        borderColor: palette.border,
      },
      timeScale: {
        borderColor: palette.border,
      },
    });
  }
  function setDisplayedStopPrice(
    stopPrice: number | undefined
  ): void {
    displayedStopPrice = stopPrice;

    const hasStopPrice =
      stopPrice !== undefined &&
      Number.isFinite(stopPrice) &&
      stopPrice > 0;

    const price =
      hasStopPrice
        ? stopPrice
        : 0;
    const color = hasStopPrice &&
      activeAverageCost !== undefined &&
      stopPrice >= activeAverageCost
        ? "#16a34a"
        : "#ef4444";

    candleStopPriceLine.applyOptions({

      price,
      color,

      axisLabelVisible:
        hasStopPrice,

      lineVisible:
        hasStopPrice,

    });

    lineStopPriceLine.applyOptions({

      price,
      color,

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
    drawdownOverlay.update();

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
    drawdownOverlay.update();

    stopLossOverlay.update();
  }

  function destroy(): void {

    priceChangeTooltip.destroy();
    symbolWatermark.detach();
    chart
      .timeScale()
      .unsubscribeVisibleLogicalRangeChange(
        handleVisibleRangeChanged
      );

    stopLossOverlay.destroy();

    eventOverlay.destroy();
    drawdownOverlay.destroy();

    chart.remove();

  }

  return {
    setHistory,
    setComparisonHistories,
    setEvents,
    setMovingAverages,
    setChartType,
    setDrawdownVisible: visible => drawdownOverlay.setVisible(visible),
    setVolumeVisible: visible => volumeSeries.applyOptions({ visible }),
    setDateAxisVisible: visible => chart.applyOptions({ timeScale: { visible } }),
    setStopPrice,
    setAverageCost,
    setTechnicalSignals,
    setVixHistory,
    setVixVisible,
    setCurrentPriceLineVisible,
    setTheme,
    resize,
    refresh,
    destroy,
  };
}