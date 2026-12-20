import { useState } from "react";

import { SplitView } from "./SplitView";

import { TradeSimulator } from "../../features/simulator/ui/TradeSimulator";
import { PortfolioManager } from "../../features/portfolio/ui/PortfolioManager";

import {
  loadUserPreferences,
  updateUserPreferences,
} from "../../shared/services/storage/userPreferencesService";
import type { WorkspacePanelLayout } from "../../shared/services/storage/userPreferences";

export function Workspace({
  showLearningVideosButton,
  onLearningVideosVisibilityChanged,
}: {
  showLearningVideosButton: boolean;
  onLearningVideosVisibilityChanged(visible: boolean): void;
}) {

  const [preferences, setPreferences] =
    useState(loadUserPreferences);
  const [previewStopPrice, setPreviewStopPrice] = useState<number>();

  function handlePanelLayoutChanged(
    panelLayout: WorkspacePanelLayout
  ) {

    const updatedPreferences = {

      ...preferences,

      layout: {

        ...preferences.layout,

        panelLayout,

      },

    };

    setPreferences(updatedPreferences);

    updateUserPreferences({ layout: updatedPreferences.layout });

  }

  function handlePortfolioCollapsedChanged(
    isPortfolioCollapsed:
      boolean
  ): void {
    const updatedPreferences = {

      ...preferences,

      layout: {

        ...preferences.layout,

        isPortfolioCollapsed,

      },

    };

    setPreferences(
      updatedPreferences
    );

    updateUserPreferences(
      { layout: updatedPreferences.layout }
    );
  }

  return (

    <main className="flex flex-1 min-h-0 overflow-hidden p-4">

      <SplitView

        primary={
          <TradeSimulator
            onStopPricePreview={setPreviewStopPrice}
            isPortfolioPanelVisible={preferences.showPortfolioPanel}
            showLearningVideosButton={showLearningVideosButton}
            onLearningVideosVisibilityChanged={visible => {
              onLearningVideosVisibilityChanged(visible);
              updateUserPreferences({ showLearningVideosButton: visible });
            }}
            onPortfolioPanelVisibilityChanged={visible => {
              setPreferences(current => ({ ...current, showPortfolioPanel: visible }));
              updateUserPreferences({ showPortfolioPanel: visible });
            }}
            isPortfolioCollapsed={
              preferences
                .layout
                .isPortfolioCollapsed
            }
          />
        }

        secondary={<PortfolioManager previewStopPrice={previewStopPrice} />}

        panelLayout={
          preferences.layout.panelLayout
        }

        onPanelLayoutChanged={
          handlePanelLayoutChanged
        }

        isPortfolioCollapsed={
          preferences
            .layout
            .isPortfolioCollapsed
        }

        onPortfolioCollapsedChanged={
          handlePortfolioCollapsedChanged
        }
        isPortfolioPanelVisible={preferences.showPortfolioPanel}

      />

    </main>

  );

}