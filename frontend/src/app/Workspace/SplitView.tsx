import {
  Group,
  Panel,
  Separator,
  usePanelRef,
} from "react-resizable-panels";
import {
  useEffect,
  useState,
} from "react";

import type {

  WorkspacePanelLayout,

} from "../../shared/services/storage/userPreferences";

type SplitViewProps = {

  primary: React.ReactNode;

  secondary: React.ReactNode;

  panelLayout: WorkspacePanelLayout;

  onPanelLayoutChanged: (

    layout: WorkspacePanelLayout

  ) => void;

  isPortfolioCollapsed:
  boolean;

  onPortfolioCollapsedChanged:
  (
    isCollapsed: boolean
  ) => void;
  isPortfolioPanelVisible: boolean;

};

export function SplitView({
  primary,
  secondary,
  panelLayout,
  onPanelLayoutChanged,
  isPortfolioCollapsed,
  onPortfolioCollapsedChanged,
  isPortfolioPanelVisible,
}: SplitViewProps) {
  const portfolioPanelRef =
    usePanelRef();

  const [
    isCollapsed,
    setIsCollapsed,
  ] = useState(
    isPortfolioCollapsed
  );

  useEffect(() => {
    setIsCollapsed(
      isPortfolioCollapsed
    );

    if (
      !isPortfolioPanelVisible ||
      isPortfolioCollapsed
    ) {
      portfolioPanelRef.current?.collapse();
    } else {
      portfolioPanelRef.current?.expand();
    }
  }, [
    isPortfolioCollapsed,
    isPortfolioPanelVisible,
    portfolioPanelRef,
  ]);

  function handleLayoutChanged(
    layout:
      WorkspacePanelLayout
  ): void {
    const collapsed =
      layout.portfolio <= 0;

    if (!isPortfolioPanelVisible) {
      return;
    }

    setIsCollapsed(
      collapsed
    );

    onPortfolioCollapsedChanged(
      collapsed
    );

    if (
      !collapsed
    ) {
      onPanelLayoutChanged(
        layout
      );
    }
  }

  function handleCollapseToggle():
    void {
    if (
      portfolioPanelRef.current
        ?.isCollapsed()
    ) {
      portfolioPanelRef.current.expand();
      setIsCollapsed(
        false
      );

      onPortfolioCollapsedChanged(
        false
      );

      return;
    }

    portfolioPanelRef.current?.collapse();
    setIsCollapsed(
      true
    );

    onPortfolioCollapsedChanged(
      true
    );
  }

  return (

    <Group
      id="workspace"
      orientation="horizontal"
      className="h-full w-full"
      defaultLayout={{
        simulator: panelLayout.simulator,
        portfolio: panelLayout.portfolio,
      }}
      onLayoutChanged={(layout) =>
        handleLayoutChanged({
          simulator: layout.simulator,
          portfolio: layout.portfolio,
        })
      }
    >

      <Panel
        id="simulator"
        minSize={20}
      >
        <div className="flex h-full w-full min-h-0">
          {primary}
        </div>
      </Panel>

      {isPortfolioPanelVisible && <Separator
        className="
          relative
          w-2
          cursor-col-resize
          bg-gray-300
          hover:bg-blue-500
        "
      >
        <button
          type="button"
          aria-label={
            isCollapsed
              ? "Expand portfolio panel"
              : "Collapse portfolio panel"
          }
          onClick={
            handleCollapseToggle
          }
          onPointerDown={
            event =>
              event.stopPropagation()
          }
          className="
            absolute
            left-1/2
            top-1/2
            flex
            h-8
            w-6
            -translate-x-1/2
            -translate-y-1/2
            items-center
            justify-center
            rounded
            border
            border-gray-300
            bg-white
            text-xs
            text-gray-700
            shadow-sm
            hover:bg-blue-50
          "
        >
          {
            isCollapsed
              ? "‹"
              : "›"
          }
        </button>
      </Separator>}

      <Panel
        id="portfolio"
        minSize={20}
        collapsible
        collapsedSize={0}
        panelRef={
          portfolioPanelRef
        }
        className={!isPortfolioPanelVisible ? "hidden" : undefined}
      >
        <div className="flex h-full w-full min-h-0">
          {secondary}
        </div>
      </Panel>

    </Group>

  );

}