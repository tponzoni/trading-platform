import type {
  IChartApi,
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
    history:
      readonly HistoricalPrice[],
    currentPrice:
      number | undefined,
  ): void;

  update(): void;

  destroy(): void;
}

export function createDrawdownOverlay(
  chart: IChartApi,
  container: HTMLDivElement,
  getActiveSeries:
    () => PriceSeries,
): DrawdownOverlay {
  const svg =
    document.createElementNS(
      "http://www.w3.org/2000/svg",
      "svg",
    );

  Object.assign(
    svg.style,
    {
      position:
        "absolute",
      inset:
        "0",
      width:
        "100%",
      height:
        "100%",
      overflow:
        "hidden",
      pointerEvents:
        "none",
      zIndex:
        "4",
    },
  );

  container.appendChild(
    svg
  );

  let history:
    readonly HistoricalPrice[] =
    [];

  let currentPrice:
    number | undefined;

  function createSvgElement(
    name:
      string,
  ): SVGElement {
    return document.createElementNS(
      "http://www.w3.org/2000/svg",
      name,
    );
  }

  function update():
    void {
    svg.replaceChildren();

    svg.setAttribute(
      "viewBox",
      `0 0 ${container.clientWidth} ${container.clientHeight}`,
    );

    if (
      history.length === 0 ||
      currentPrice === undefined ||
      !Number.isFinite(
        currentPrice
      )
    ) {
      return;
    }

    const peak =
      history.reduce(
        (highest, candle) =>
          candle.high >
            highest.high
            ? candle
            : highest,
        history[0],
      );

    const latest =
      history[
        history.length - 1
      ];

    if (
      currentPrice >=
      peak.high
    ) {
      return;
    }

    const peakTime =
      chart
        .timeScale()
        .timeToCoordinate(
          peak.time as Time
        );

    const latestTime =
      chart
        .timeScale()
        .timeToCoordinate(
          latest.time as Time
        );

    const peakPrice =
      getActiveSeries()
        .priceToCoordinate(
          peak.high
        );

    const currentPriceCoordinate =
      getActiveSeries()
        .priceToCoordinate(
          currentPrice
        );

    if (
      peakTime === null ||
      latestTime === null ||
      peakPrice === null ||
      currentPriceCoordinate === null
    ) {
      return;
    }

    const line =
      createSvgElement(
        "line"
      );

    line.setAttribute(
      "x1",
      peakTime.toString(),
    );
    line.setAttribute(
      "y1",
      peakPrice.toString(),
    );
    line.setAttribute(
      "x2",
      latestTime.toString(),
    );
    line.setAttribute(
      "y2",
      currentPriceCoordinate.toString(),
    );
    line.setAttribute(
      "stroke",
      "#dc2626",
    );
    line.setAttribute(
      "stroke-width",
      "2",
    );
    line.setAttribute(
      "stroke-dasharray",
      "5 4",
    );
    line.setAttribute(
      "opacity",
      "0.9",
    );

    svg.appendChild(
      line
    );
  }

  function setHistory(
    nextHistory:
      readonly HistoricalPrice[],
    nextCurrentPrice:
      number | undefined,
  ): void {
    history =
      nextHistory;

    currentPrice =
      nextCurrentPrice;

    update();
  }

  function destroy():
    void {
    chart
      .timeScale()
      .unsubscribeVisibleLogicalRangeChange(
        update
      );

    svg.remove();
  }

  chart
    .timeScale()
    .subscribeVisibleLogicalRangeChange(
      update
    );

  return {
    setHistory,
    update,
    destroy,
  };
}
