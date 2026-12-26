import type { Timeframe } from "../../../features/simulator/types";
import type {
    MovingAveragePeriod,
} from "../../../features/simulator/chart/movingAverage";

export interface WorkspacePanelLayout {
    simulator: number;
    portfolio: number;
}

export type ChartType = "candles" | "line";
export type Theme =
  | "light"
  | "dark"
  | "futuristic"
  | "matrix"
  | "christmas"
  | "salesforce"
  | "dynamics"
  | "sap"
  | "cnn"
  | "america"
  | "brazil";

export interface DisplayOptions {
    currentPriceLine: boolean;
    vix: boolean;
    technicalSignals: boolean;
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
    learningVideosTop: number;
    noteHeights: {
      trade: number;
      research: number;
    };
    theme: Theme;
    showSymbolButtons: boolean;
    showPortfolioPanel: boolean;
    showLearningVideosButton: boolean;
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
  learningVideosTop: 64,
  noteHeights: {
    trade: 90,
    research: 90,
  },
  theme: "light",
  showSymbolButtons: true,
  showPortfolioPanel: true,
  showLearningVideosButton: true,
  displayOptions: {
    currentPriceLine: true,
    vix: false,
    technicalSignals: true,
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