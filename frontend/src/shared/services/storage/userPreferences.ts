import type { Timeframe } from "../../../features/simulator/types";
import type {
    MovingAveragePeriod,
} from "../../../features/simulator/chart/movingAverage";

export interface WorkspacePanelLayout {
    simulator: number;
    portfolio: number;
}

export type ChartType = "candles" | "line";

export interface DisplayOptions {
    drawdown: boolean;
    stockEvents: boolean;
    marketEvents: boolean;
    sma: boolean;
    volume: boolean;
    stopLoss: boolean;
    rangeChange: boolean;
    dateAxis: boolean;
    chartType: boolean;
    timeframes: boolean;
}

export interface UserPreferences {
    timeframe: Timeframe;
    layout: {
        panelLayout: WorkspacePanelLayout;
        isPortfolioCollapsed: boolean;
    }
    chartType: ChartType;
    activeVideoIndex: number;
    showSymbolButtons: boolean;
    displayOptions: DisplayOptions;
    movingAverages: {
        smaPeriod?: MovingAveragePeriod;
        emaPeriod?: MovingAveragePeriod;
    };
}

export const EMPTY_USER_PREFERENCES: UserPreferences = {
  timeframe: "1Y",
  layout: {
    panelLayout: {
      simulator: 80,
      portfolio: 20
    },
    isPortfolioCollapsed: false,
  },
  chartType: "candles",
  activeVideoIndex: 0,
  showSymbolButtons: true,
  displayOptions: {
    drawdown: true,
    stockEvents: true,
    marketEvents: true,
    sma: true,
    volume: true,
    stopLoss: true,
    rangeChange: true,
    dateAxis: true,
    chartType: true,
    timeframes: true,
  },
  movingAverages: {},
};