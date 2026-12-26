import type {
  IChartApi,
  ISeriesApi,
  MouseEventParams,
  Time,
} from "lightweight-charts";

import type { HistoricalPrice } from "../../../market/types";
import type { ChartType } from "../../../../shared/services/storage/userPreferences";
import type { TechnicalSignal } from "../../services/technicalSignals";

type PriceSeries = ISeriesApi<"Candlestick"> | ISeriesApi<"Line">;

export function createPriceChangeTooltip(
  chart: IChartApi,
  container: HTMLDivElement,
  getSeries: () => PriceSeries,
  getVolumeSeries: () => ISeriesApi<"Histogram">,
  getChartType: () => ChartType,
) {
  const tooltip = document.createElement("div");
  Object.assign(tooltip.style, {
    position: "absolute",
    display: "none",
    zIndex: "30",
    pointerEvents: "none",
    padding: "6px 8px",
    border: "1px solid #d1d5db",
    borderRadius: "4px",
    background: "rgba(255, 255, 255, 0.96)",
    boxShadow: "0 2px 6px rgba(0, 0, 0, 0.12)",
    color: "#374151",
    fontSize: "11px",
    lineHeight: "1.4",
    whiteSpace: "nowrap",
  });
  tooltip.setAttribute("role", "tooltip");
  container.appendChild(tooltip);
  const volumeGuide = document.createElement("div");
  Object.assign(volumeGuide.style, {
    position: "absolute",
    left: "0",
    right: "0",
    height: "1px",
    display: "none",
    pointerEvents: "none",
    zIndex: "19",
    borderTop: "1px dashed rgba(107, 114, 128, 0.72)",
  });
  container.appendChild(volumeGuide);

  const dateLabel = document.createElement("div");
  const priceLabel = document.createElement("div");
  const changeLabel = document.createElement("div");
  const volatilityLabel = document.createElement("div");
  const volumeLabel = document.createElement("div");
  const vixLabel = document.createElement("div");
  const signalLabel = document.createElement("div");
  tooltip.append(dateLabel, priceLabel, changeLabel, volatilityLabel, volumeLabel, vixLabel, signalLabel);

  let history: readonly HistoricalPrice[] = [];
  let indices = new Map<string, number>();
  let previousCloseBeforeHistory: number | undefined;
  let quoteDate: string | undefined;
  let quotePreviousClose: number | null | undefined;
  let signals = new Map<string, TechnicalSignal>();
  let vixByDate = new Map<string, number>();
  let hoveredTime: string | undefined;
  let pointer = { x: 0, y: 0 };
  let timer: ReturnType<typeof setTimeout> | undefined;

  function hide(): void {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    hoveredTime = undefined;
    tooltip.style.display = "none";
    volumeGuide.style.display = "none";
  }

  function position(): void {
    tooltip.style.left = `${Math.max(0, Math.min(pointer.x + 12, container.clientWidth - tooltip.offsetWidth))}px`;
    tooltip.style.top = `${Math.max(0, Math.min(pointer.y + 12, container.clientHeight - tooltip.offsetHeight))}px`;
  }

  function show(index: number): void {
    const candle = history[index];
    if (!candle) return;
    const previousClose = candle.time === quoteDate &&
      quotePreviousClose != null && Number.isFinite(quotePreviousClose) && quotePreviousClose > 0
      ? quotePreviousClose
      : index > 0 ? history[index - 1].close : previousCloseBeforeHistory;
    const validPrevious = previousClose !== undefined &&
      Number.isFinite(previousClose) && previousClose > 0;

    dateLabel.textContent = candle.time;
    priceLabel.textContent = `${candle.isProvisional ? "Latest" : "Close"}: $${candle.close.toFixed(2)}`;
    if (validPrevious && Number.isFinite(candle.close)) {
      const change = (candle.close / previousClose - 1) * 100;
      const formatted = `${Math.abs(change).toFixed(2)}%`;
      changeLabel.textContent = `${change < 0 ? `(${formatted})` : formatted} vs previous close ($${previousClose.toFixed(2)})`;
      changeLabel.style.color = change > 0 ? "#16a34a" : change < 0 ? "#dc2626" : "#6b7280";
    } else {
      changeLabel.textContent = "Previous close unavailable";
      changeLabel.style.color = "#6b7280";
    }
    const validRange =
      Number.isFinite(candle.low) &&
      Number.isFinite(candle.high) &&
      candle.low > 0 &&
      candle.high >= candle.low;
    volatilityLabel.textContent = validRange
      ? `Intraday volatility: ${((candle.high - candle.low) / candle.low * 100).toFixed(2)}% ($${candle.low.toFixed(2)}-$${candle.high.toFixed(2)})`
      : "Intraday volatility unavailable";
    volatilityLabel.style.color = "#6b7280";
    const completed = history.filter(item => !item.isProvisional && item.volume > 0);
    const latestCompleted = completed.at(-1);
    const comparisonHistory = completed.length > 1 ? completed.slice(1, -1) : [];
    const isLatestCompletedRecord = latestCompleted?.time === candle.time &&
      comparisonHistory.every(item => item.volume < candle.volume);
    if (candle.volume <= 0 || !Number.isFinite(candle.volume)) {
      volumeLabel.textContent = "Volume unavailable from provider";
      volumeLabel.style.color = "#6b7280";
      volumeLabel.style.display = "block";
    } else if (isLatestCompletedRecord) {
      const previous = completed.at(-2);
      const baseline = completed
        .slice(Math.max(0, completed.length - 21), -1)
        .map(item => item.volume);
      const average = baseline.length > 0
        ? baseline.reduce((total, volume) => total + volume, 0) / baseline.length
        : undefined;
      const comparisons: string[] = [];
      const describeComparison = (baselineVolume: number): string => {
        const percentage = (candle.volume / baselineVolume - 1) * 100;
        return `${Math.abs(percentage).toFixed(2)}% ${percentage > 0 ? "above" : percentage < 0 ? "below" : "same as"}`;
      };
      if (previous && previous.volume > 0) {
        comparisons.push(`${describeComparison(previous.volume)} prior day`);
      }
      if (average && average > 0) {
        comparisons.push(`${describeComparison(average)} prior ${baseline.length}-session avg`);
      }
      volumeLabel.textContent = `Highest volume: ${candle.volume.toLocaleString("en-US")}${comparisons.length > 0 ? `; ${comparisons.join("; ")}` : ""}`;
      volumeLabel.style.color = "#2563eb";
      volumeLabel.style.display = "block";
    } else {
      volumeLabel.textContent = "";
      volumeLabel.style.display = "none";
    }
    const signal = signals.get(candle.time);
    const vix = vixByDate.get(candle.time);
    vixLabel.textContent = vix === undefined ? "" : `VIX: ${vix.toFixed(2)}`;
    vixLabel.style.display = vix === undefined ? "none" : "block";
    vixLabel.style.color = "#8b5cf6";
    signalLabel.textContent = signal
      ? `${signal.kind.toUpperCase()}: ${signal.reason}`
      : "";
    signalLabel.style.color = signal?.kind === "buy" ? "#16a34a" : "#dc2626";
    signalLabel.style.display = signal ? "block" : "none";
    tooltip.style.display = "block";
    position();
  }

  function handleCrosshairMove(event: MouseEventParams<Time>): void {
    const time = typeof event.time === "string" ? event.time : undefined;
    const index = time === undefined ? undefined : indices.get(time);
    const candle = index === undefined ? undefined : history[index];
    if (!event.point || !time || index === undefined || !candle) {
      hide();
      return;
    }

    const series = getSeries();
    const top = series.priceToCoordinate(getChartType() === "candles" ? candle.high : candle.close);
    const bottom = series.priceToCoordinate(getChartType() === "candles" ? candle.low : candle.close);
    const volumeCoordinate = getVolumeSeries().priceToCoordinate(candle.volume);
    const x = chart.timeScale().timeToCoordinate(time);
    if (top === null || bottom === null || x === null ||
      Math.abs(event.point.x - x) > Math.max(6, chart.timeScale().options().barSpacing / 2) ||
      ((event.point.y < Math.min(top, bottom) - 8 ||
        event.point.y > Math.max(top, bottom) + 8) &&
      (volumeCoordinate === null || !Number.isFinite(volumeCoordinate) ||
        event.point.y < volumeCoordinate - 8 ||
        event.point.y > container.clientHeight))) {
      hide();
      return;
    }

    pointer = event.point;
    const hoveringVolume = volumeCoordinate !== null &&
      Number.isFinite(volumeCoordinate) &&
      event.point.y >= volumeCoordinate - 8 &&
      event.point.y <= container.clientHeight;
    if (hoveredTime !== time) {
      hide();
      hoveredTime = time;
      timer = setTimeout(() => {
        timer = undefined;
        show(index);
      }, 1000);
    }
    if (hoveringVolume && candle.volume > 0 && !candle.isProvisional) {
      volumeGuide.style.top = `${volumeCoordinate}px`;
      volumeGuide.style.display = "block";
    } else {
      volumeGuide.style.display = "none";
    }
    if (tooltip.style.display !== "none") position();
  }

  chart.subscribeCrosshairMove(handleCrosshairMove);
  container.addEventListener("pointerleave", hide);
  container.addEventListener("pointerdown", hide);

  return {
    setHistory(
      nextHistory: readonly HistoricalPrice[],
      previousClose: number | undefined,
      nextQuoteDate: string | undefined,
      nextQuotePreviousClose: number | null | undefined,
    ): void {
      hide();
      history = nextHistory;
      indices = new Map(history.map((candle, index) => [candle.time, index]));
      previousCloseBeforeHistory = previousClose;
      quoteDate = nextQuoteDate;
      quotePreviousClose = nextQuotePreviousClose;
    },
    setSignals(nextSignals: readonly TechnicalSignal[]): void {
      signals = new Map(nextSignals.map(signal => [signal.time, signal]));
    },
    setVixHistory(nextHistory: readonly HistoricalPrice[]): void {
      vixByDate = new Map(nextHistory.map(candle => [candle.time, candle.close]));
    },
    hide,
    destroy(): void {
      hide();
      chart.unsubscribeCrosshairMove(handleCrosshairMove);
      container.removeEventListener("pointerleave", hide);
      container.removeEventListener("pointerdown", hide);
      tooltip.remove();
      volumeGuide.remove();
    },
  };
}
