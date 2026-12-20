import type { IChartApi, Time } from "lightweight-charts";

import type { HistoricalPrice } from "../../../market/types";
import type { MarketChartEvent } from "../data/marketEvents";

interface PositionedMarketEvent {
  event: MarketChartEvent;
  chartTime: string;
}

export interface ChartEventOverlay {
  setHistory(history: readonly HistoricalPrice[]): void;

  setEvents(events: readonly MarketChartEvent[]): void;

  update(): void;

  destroy(): void;
}

function findChartTime(
  eventDate: string,
  history: readonly HistoricalPrice[],
): string | undefined {
  const nextTradingCandle = history.find(
    candle => candle.time >= eventDate,
  );

  return nextTradingCandle?.time;
}

function getEventColor(
  category: MarketChartEvent["category"],
): string {
  switch (category) {
    case "company":
      return "#2563eb";

    case "economic":
      return "#d97706";

    case "geopolitical":
      return "#dc2626";

    case "market":
    default:
      return "#6b7280";
  }
}

export function createChartEventOverlay(
  chart: IChartApi,
  chartContainer: HTMLDivElement,
): ChartEventOverlay {
  const overlay = document.createElement("div");

  Object.assign(overlay.style, {
    position: "absolute",
    inset: "0",
    overflow: "hidden",
    pointerEvents: "none",
    zIndex: "5",
  });

  chartContainer.appendChild(overlay);

  let history: readonly HistoricalPrice[] = [];
  let events: readonly MarketChartEvent[] = [];

  function getPositionedEvents(): PositionedMarketEvent[] {
    return events
      .map(event => {
        const chartTime = findChartTime(event.date, history);

        if (!chartTime) {
          return undefined;
        }

        return {
          event,
          chartTime,
        };
      })
      .filter(
        (
          event,
        ): event is PositionedMarketEvent =>
          event !== undefined,
      );
  }

  function update(): void {
    overlay.replaceChildren();

    getPositionedEvents().forEach(
      ({ event, chartTime }) => {
        const coordinate = chart
          .timeScale()
          .timeToCoordinate(chartTime as Time);

        if (coordinate === null) {
          return;
        }

        const color = getEventColor(event.category);

        const eventContainer =
          document.createElement("div");

        Object.assign(eventContainer.style, {
          position: "absolute",
          top: "0",
          bottom: "0",
          left: `${coordinate}px`,
          width: "14px",
          transform: "translateX(-50%)",
          pointerEvents: "none",
        });

        eventContainer.setAttribute(
          "aria-label",
          `${event.date}: ${event.title}`,
        );

        const line = document.createElement("div");

        Object.assign(line.style, {
          position: "absolute",
          top: "0",
          bottom: "0",
          left: "50%",
          borderLeft: `1px dashed ${color}`,
          opacity: "0.75",
          transition: "opacity 120ms ease, border-width 120ms ease",
          pointerEvents: "auto",
        });

        const marker = document.createElement("div");

        marker.textContent = "";

        Object.assign(marker.style, {
          position: "absolute",
          top: "6px",
          left: "50%",
          transform: "translateX(-50%)",
          color,
          fontSize: "10px",
          lineHeight: "10px",
        });

        const label =
          document.createElement("div");

        label.textContent =
          event.title;

        Object.assign(label.style, {
          position: "absolute",
          top: "3px",
          left:
            coordinate >
            chartContainer.clientWidth - 90
              ? "auto"
              : "8px",
          right:
            coordinate >
            chartContainer.clientWidth - 90
              ? "8px"
              : "auto",
          width:
            "90px",
          maxWidth:
            "90px",
          padding:
            "1px 3px",
          borderRadius:
            "3px",
          background:
            "rgba(249, 250, 251, 0.78)",
          border:
            "1px solid rgba(229, 231, 235, 0.7)",
          color:
            "#6b7280",
          fontSize:
            "10px",
          lineHeight:
            "1.2",
          whiteSpace:
            "normal",
          overflowWrap:
            "anywhere",
          pointerEvents:
            "auto",
          transition:
            "font-size 120ms ease, color 120ms ease, background 120ms ease, border-color 120ms ease, box-shadow 120ms ease, transform 120ms ease",
          transformOrigin:
            coordinate > chartContainer.clientWidth - 90
              ? "right top"
              : "left top",
        });

        const activate = () => {
          line.style.opacity = "1";
          line.style.borderLeftWidth = "2px";
          label.style.fontSize = "12px";
          label.style.color = color;
          label.style.background = "rgba(255, 255, 255, 0.96)";
          label.style.borderColor = color;
          label.style.boxShadow = `0 0 0 2px color-mix(in srgb, ${color} 18%, transparent)`;
          label.style.transform = "scale(1.03)";
        };
        const deactivate = () => {
          line.style.opacity = "0.75";
          line.style.borderLeftWidth = "1px";
          label.style.fontSize = "10px";
          label.style.color = "#6b7280";
          label.style.background = "rgba(249, 250, 251, 0.78)";
          label.style.borderColor = "rgba(229, 231, 235, 0.7)";
          label.style.boxShadow = "";
          label.style.transform = "";
        };
        eventContainer.setAttribute("tabindex", "0");
        eventContainer.addEventListener("pointerenter", activate);
        eventContainer.addEventListener("pointerleave", deactivate);
        eventContainer.addEventListener("focus", activate);
        eventContainer.addEventListener("blur", deactivate);

        eventContainer.append(
          line,
          marker,
          label,
        );
        overlay.appendChild(eventContainer);
      },
    );
  }

  function setHistory(
    nextHistory: readonly HistoricalPrice[],
  ): void {
    history = nextHistory;
    update();
  }

  function setEvents(
    nextEvents: readonly MarketChartEvent[],
  ): void {
    events = nextEvents;
    update();
  }

  function destroy(): void {
    chart
      .timeScale()
      .unsubscribeVisibleLogicalRangeChange(update);

    overlay.remove();
  }

  chart
    .timeScale()
    .subscribeVisibleLogicalRangeChange(update);

  return {
    setHistory,
    setEvents,
    update,
    destroy,
  };
}