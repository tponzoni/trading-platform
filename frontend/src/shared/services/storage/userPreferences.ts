import type { Timeframe } from "../../../features/simulator/types";
import type {
    MovingAveragePeriod,
} from "../../../features/simulator/chart/movingAverage";

export interface WorkspacePanelLayout {
    simulator: number;
    portfolio: number;
}

export type ChartType = "candles" | "line";

export interface UserPreferences {
    timeframe: Timeframe;
    layout: {
        panelLayout: WorkspacePanelLayout;
        isPortfolioCollapsed: boolean;
    }
    chartType: ChartType;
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
  movingAverages: {},
};