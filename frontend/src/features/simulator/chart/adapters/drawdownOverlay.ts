import type {
  IChartApi,
  IPanePrimitive,
  IPrimitivePaneView,
  ISeriesApi,
  Time,
} from "lightweight-charts";

import type {
  HistoricalPrice,
} from "../../../market/types";

type PriceSeries =
  ISeriesApi<"Candlestick"> |
  ISeriesApi<"Line">;

export interface DrawdownOverlay {
  setHistory(
    history: readonly HistoricalPrice[],
    currentPrice: number | undefined,
  ): void;
  setVisible(visible: boolean): void;
  update(): void;
  destroy(): void;
}

export function createDrawdownOverlay(
  chart: IChartApi,
  getActiveSeries: () => PriceSeries,
): DrawdownOverlay {
  let peak: HistoricalPrice | undefined;
  let latest: HistoricalPrice | undefined;
  let currentPrice: number | undefined;
  let requestUpdate: (() => void) | undefined;
  let visible = true;

  const views: IPrimitivePaneView[] = [{
    zOrder: () => "top",
    renderer: () => ({
      draw(target) {
        if (
          !visible ||
          !peak ||
          !latest ||
          currentPrice === undefined ||
          !Number.isFinite(currentPrice) ||
          currentPrice >= peak.high
        ) {
          return;
        }

        const timeScale = chart.timeScale();
        const series = getActiveSeries();
        const x1 = timeScale.timeToCoordinate(peak.time as Time);
        const x2 = timeScale.timeToCoordinate(latest.time as Time);
        const y1 = series.priceToCoordinate(peak.high);
        const y2 = series.priceToCoordinate(currentPrice);

        if (x1 === null || x2 === null || y1 === null || y2 === null) {
          return;
        }

        target.useMediaCoordinateSpace(({ context }) => {
          context.save();
          context.strokeStyle = "#dc2626";
          context.lineWidth = 2;
          context.setLineDash([5, 4]);
          context.globalAlpha = 0.9;
          context.beginPath();
          context.moveTo(x1, y1);
          context.lineTo(x2, y2);
          context.stroke();
          context.restore();
        });
      },
    }),
  }];

  const primitive: IPanePrimitive<Time> = {
    attached(parameters) {
      requestUpdate = parameters.requestUpdate;
    },
    detached() {
      requestUpdate = undefined;
    },
    paneViews: () => views,
  };

  const pane = chart.panes()[0];
  pane.attachPrimitive(primitive);

  function update(): void {
    requestUpdate?.();
  }

  function setHistory(
    history: readonly HistoricalPrice[],
    price: number | undefined,
  ): void {
    peak = history.reduce<HistoricalPrice | undefined>(
      (highest, candle) =>
        !highest || candle.high > highest.high
          ? candle
          : highest,
      undefined,
    );
    latest = history.at(-1);
    currentPrice = price;
    update();
  }

  function destroy(): void {
    pane.detachPrimitive(primitive);
  }

  return {
    setHistory,
    setVisible(nextVisible) {
      visible = nextVisible;
      update();
    },
    update,
    destroy,
  };
}
