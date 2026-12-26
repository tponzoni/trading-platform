import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Panel,
} from "../../../shared/components/Panel/Panel";

import {
  SymbolSearch,
} from "./SymbolSearch";

import {
  CurrentPrice,
} from "./CurrentPrice";

import {
  MarketChart,
} from "../chart/MarketChart";

import {
  TimeframeSelector,
} from "../chart/TimeframeSelector";

import {
  MovingAverageSelector,
} from "../chart/MovingAverageSelector";

import {
  PortfolioSymbols,
} from "./PortfolioSymbols";

import {
  getMarketData,
} from "../services/marketData";

import {
  getCompanyProfile,
} from "../../market/services/companyProfileRepository";
import {
  getSmaBreakoutSymbols,
} from "../services/smaBreakout";

import {
  getSymbolIndicators,
} from "../../market/services/getSymbolIndicators";

import {
  hasFreshCachedQuote,
} from "../../market/services/marketRepository";

import {
  getCachedMarketData,
} from "../../market/services/marketDataCache";

import {
  getLatestClosedTradingDate,
} from "../../market/services/historyDates";
import { normalizeMarketSymbol } from "../../market/services/marketSymbol";

import {
  refreshPortfolioQuotesInBackground,
} from "../services/backgroundQuoteRefresh";

import {
  getStopLossPrice,
} from "../../portfolio/calculations/stopLoss";

import {
  loadUserPreferences,
  updateUserPreferences,
} from "../../../shared/services/storage/userPreferencesService";

import {
  useWorkspace,
} from "../../../app/providers/WorkspaceProvider";

import type {
  MarketData,
  Timeframe,
  TradeSimulatorState,
} from "../types";
import type {
  ChartType,
  DisplayOptions,
  Theme,
} from "../../../shared/services/storage/userPreferences";
import type {
  MovingAverageConfig,
  MovingAveragePeriod,
  MovingAverageType,
} from "../chart/movingAverage";

import {
  getSavedStopLoss,
  initializeStopLoss,
  removeSavedStopLoss,
  saveHigherStopLoss,
} from "../../portfolio/services/stopLossService";
import { PositionEditor } from "../../portfolio/ui/PositionEditor";
import type { Position } from "../../portfolio/types";
import { applyTheme, THEMES } from "../../../shared/theme";
import { estimateTigerCommission } from "../../portfolio/calculations/tigerCommission";

const EMPTY_MARKET_DATA: MarketData = {
  quote: undefined,
  history: [],
  technicalSignals: [],
};

const DISPLAY_CONTROLS: readonly { key: keyof DisplayOptions; label: string }[] = [
  { key: "currentPriceLine", label: "Current price line" },
  { key: "vix", label: "VIX pressure overlay" },
  { key: "technicalSignals", label: "Buy / sell signals" },
  { key: "drawdown", label: "Drawdown and line" },
  { key: "stockEvents", label: "Stock-specific events" },
  { key: "marketEvents", label: "Market-wide events" },
  { key: "sma", label: "SMA control and line" },
  { key: "volume", label: "Daily volume" },
  { key: "stopLoss", label: "Stop loss" },
  { key: "rangeChange", label: "Range change" },
  { key: "dateAxis", label: "Date axis" },
  { key: "chartType", label: "Candle / line control" },
  { key: "timeframes", label: "Range periods" },
];

type TradeSimulatorProps = {
  isPortfolioCollapsed:
  boolean;
  onStopPricePreview(
    price: number | undefined
  ): void;
  isPortfolioPanelVisible: boolean;
  onPortfolioPanelVisibilityChanged(visible: boolean): void;
  showLearningVideosButton: boolean;
  onLearningVideosVisibilityChanged(visible: boolean): void;
};

export function TradeSimulator({
  isPortfolioCollapsed,
  onStopPricePreview,
  isPortfolioPanelVisible,
  onPortfolioPanelVisibilityChanged,
  showLearningVideosButton,
  onLearningVideosVisibilityChanged,
}: TradeSimulatorProps) {

  const {
    workspace,
    setWorkspace,
  } = useWorkspace();

  const portfolio =
    workspace.portfolios.find(
      portfolio =>
        portfolio.id ===
        workspace.portfolioId
    );

  const portfolioRef = useRef(portfolio);
  useEffect(() => {
    portfolioRef.current = portfolio;
  }, [portfolio]);

  const [
    state,
    setState,
  ] = useState<TradeSimulatorState>(() => {

    const preferences =
      loadUserPreferences();

    return {

      searchText: "",

      timeframe:
        preferences.timeframe,

      marketData:
        EMPTY_MARKET_DATA,

      comparisonMarketData:
        [],

      isLoading: false,

      error: null,

    };

  });

  const [
    savedStopPrice,
    setSavedStopPrice,
  ] = useState<number | undefined>(
    undefined
  );

  const [, setQuoteCacheRevision] = useState(0);

  const [showSymbolButtons, setShowSymbolButtons] = useState(
    () => loadUserPreferences().showSymbolButtons,
  );
  const [displayOptions, setDisplayOptions] = useState(
    () => loadUserPreferences().displayOptions,
  );
  const [theme, setTheme] = useState<Theme>(
    () => loadUserPreferences().theme,
  );
  const [controlsPinned, setControlsPinned] = useState(false);
  const [controlsHovered, setControlsHovered] = useState(false);
  const [controlsFocused, setControlsFocused] = useState(false);
  const controlsOpen = controlsPinned || controlsHovered || controlsFocused;
  const [positionEditorSymbol, setPositionEditorSymbol] = useState<string>();

  const [
    chartType,
    setChartType,
  ] = useState<ChartType>(
    () =>
      loadUserPreferences()
        .chartType ??
      "candles"
  );

  const [
    movingAverages,
    setMovingAverages,
  ] = useState<
    MovingAverageConfig[]
  >(() => {
    const preferences =
      loadUserPreferences();

    const averages:
      MovingAverageConfig[] =
      [];

    if (
      preferences
        .movingAverages
        .smaPeriod
    ) {
      averages.push({
        type:
          "sma",
        period:
          preferences
            .movingAverages
            .smaPeriod,
      });
    }

    if (
      preferences
        .movingAverages
        .emaPeriod
    ) {
      averages.push({
        type:
          "ema",
        period:
          preferences
            .movingAverages
            .emaPeriod,
      });
    }

    return averages;
  });

  const [
    smaBreakoutSymbols,
    setSmaBreakoutSymbols,
  ] = useState<
    Set<string>
  >(
    new Set()
  );

  const selectedSmaPeriod =
    movingAverages.find(
      average =>
        average.type ===
        "sma"
    )?.period;

  useEffect(() => {
    let cancelled =
      false;

    if (
      !selectedSmaPeriod ||
      !portfolio?.symbols.length
    ) {
      setSmaBreakoutSymbols(
        new Set()
      );

      return;
    }

    setSmaBreakoutSymbols(
      new Set()
    );

    void getSmaBreakoutSymbols(
      portfolio.symbols,
      selectedSmaPeriod,
    ).then(symbols => {
      if (
        !cancelled
      ) {
        setSmaBreakoutSymbols(
          symbols
        );
      }
    });

    return () => {
      cancelled =
        true;
    };
  }, [
    portfolio?.id,
    portfolio?.symbols,
    selectedSmaPeriod,
  ]);

  const symbolIndicators =
    useMemo(
      () =>
        getSymbolIndicators(
          portfolio?.symbols ?? [],
          state.timeframe,
        ),
      [
        portfolio?.symbols,
        state.timeframe,
        state.marketData,
      ]
    );

  const currentPrice =
    state.marketData
      .quote
      ?.price;

  const selectedSymbol =
    portfolio
      ?.selectedSymbol
      ?.trim()
      .toUpperCase();

  const calculatedStopPrice =
    currentPrice === undefined

      ? undefined

      : getStopLossPrice(
        currentPrice,
        portfolio
          ?.stopLossPercent ??
        15,
      );

  const stopPrice =
    savedStopPrice ??
    calculatedStopPrice;
  const selectedPosition = portfolio?.positions?.find(
    position => position.symbol.trim().toUpperCase() === selectedSymbol,
  );
  const positionProfit = selectedPosition && currentPrice !== undefined
    ? (currentPrice - selectedPosition.averagePrice) * selectedPosition.quantity
    : undefined;
  const positionProfitPercent = selectedPosition && currentPrice !== undefined &&
    selectedPosition.averagePrice > 0
      ? (currentPrice / selectedPosition.averagePrice - 1) * 100
      : undefined;
  const estimatedCommission = selectedPosition && currentPrice !== undefined
    ? estimateTigerCommission(
        selectedPosition.symbol,
        selectedPosition.quantity,
        selectedPosition.averagePrice,
        currentPrice,
      )
    : undefined;
  const netPositionProfit = positionProfit !== undefined && estimatedCommission
    ? positionProfit - estimatedCommission.total
    : positionProfit;
  const netPositionProfitPercent = selectedPosition &&
    currentPrice !== undefined &&
    estimatedCommission
      ? (
          (
            selectedPosition.quantity * currentPrice -
            estimatedCommission.estimatedExit -
            selectedPosition.quantity * selectedPosition.averagePrice -
            estimatedCommission.entry
          ) /
          (
            selectedPosition.quantity * selectedPosition.averagePrice +
            estimatedCommission.entry
          )
        ) * 100
      : positionProfitPercent;

  useEffect(() => {

    if (
      !portfolio?.selectedSymbol
    ) {
      return;
    }

    void handleLookup(
      portfolio.selectedSymbol
    );

  }, [
    workspace.portfolioId,
  ]);

  useEffect(() => {
    const activePortfolio = portfolioRef.current;
    const activeSymbol = activePortfolio?.selectedSymbol?.trim().toUpperCase();
    const symbols = [...new Set(
      (activePortfolio?.symbols ?? [])
        .map(symbol => symbol.trim().toUpperCase())
        .filter(symbol => symbol && symbol !== activeSymbol),
    )];
    return refreshPortfolioQuotesInBackground(
      symbols,
      symbol => {
        const current = portfolioRef.current;
        return current !== undefined &&
          current.id === activePortfolio?.id &&
          current.selectedSymbol?.trim().toUpperCase() !== symbol &&
          current.symbols.some(item => item.trim().toUpperCase() === symbol) &&
          !hasFreshCachedQuote(symbol);
      },
      () => setQuoteCacheRevision(revision => revision + 1),
    );
  }, [workspace.portfolioId]);

  useEffect(() => {

    if (
      !portfolio?.id ||
      !selectedSymbol ||
      state.marketData.quote?.symbol?.trim().toUpperCase() !==
        selectedSymbol ||
      calculatedStopPrice ===
      undefined
    ) {

      setSavedStopPrice(
        undefined
      );

      return;

    }

    const existingStopLoss =
      getSavedStopLoss(
        portfolio.id,
        selectedSymbol
      );

    if (existingStopLoss) {
      const trailingStopPrice = Number(Math.max(
        existingStopLoss.price,
        calculatedStopPrice,
      ).toFixed(2));
      if (trailingStopPrice > existingStopLoss.price) {
        saveHigherStopLoss(
          portfolio.id,
          selectedSymbol,
          trailingStopPrice,
          existingStopLoss.isManual,
        );
      }
      setSavedStopPrice(trailingStopPrice);
      return;

    }

    const initializedStopLoss =
      initializeStopLoss(
        portfolio.id,
        selectedSymbol,
        calculatedStopPrice
      );

    setSavedStopPrice(
      initializedStopLoss.price
    );

  }, [
    portfolio?.id,
    selectedSymbol,
    state.marketData.quote?.symbol,
    calculatedStopPrice,
  ]);

  const handleStopPriceSave =
    useCallback(
      (
        newStopPrice: number
      ): void => {

        if (
          !portfolio?.id ||
          !selectedSymbol
        ) {
          return;
        }

        const savedStopLoss =
          saveHigherStopLoss(
            portfolio.id,
            selectedSymbol,
            newStopPrice
          );

        setSavedStopPrice(
          savedStopLoss.price
        );

      },
      [
        portfolio?.id,
        selectedSymbol,
      ]
    );

  async function handleLookup(
    requestedSymbol?: string,
    timeframe?: Timeframe,
    compareSelectedSymbol = false,
  ): Promise<void> {

    const symbol = normalizeMarketSymbol((
      typeof requestedSymbol ===
        "string"

        ? requestedSymbol

        : state.searchText ?? ""
    ));

    if (!symbol) {
      return;
    }

    void getCompanyProfile(
      symbol
    );

    setState(current => ({

      ...current,

      isLoading: true,

      error: null,

    }));

    const selectedTimeframe =
      timeframe ??
      state.timeframe;

    const marketData =
      await getMarketData({

        symbol,

        timeframe:
          selectedTimeframe,

      });

    if (!marketData) {

      setState(current => ({

        ...current,

        isLoading: false,

        error:
          "Unknown symbol.",

        marketData:
          EMPTY_MARKET_DATA,

      }));

      return;

    }

    setWorkspace(current => ({

      ...current,

      quote:
        marketData.quote,

      portfolios:
        current.portfolios.map(
          portfolio =>

            portfolio.id ===
              current.portfolioId

              ? {

                ...portfolio,

                selectedSymbol:
                  symbol,

                symbols:
                  portfolio.symbols
                    .includes(
                      symbol
                    )

                    ? portfolio.symbols

                    : [
                      symbol,
                      ...portfolio.symbols,
                    ],

                symbolOrder:
                  portfolio.symbolOrder &&
                  !portfolio.symbolOrder.includes(
                    symbol
                  )
                    ? [
                        ...portfolio.symbolOrder,
                        symbol,
                      ]
                    : portfolio.symbolOrder,

              }

              : portfolio

        ),

    }));

    setState(current => {
      const comparisonMarketData =
        compareSelectedSymbol
          ? [
              current.marketData,
              ...current.comparisonMarketData,
              marketData,
            ].filter(
              (item, index, items) =>
                item.quote?.symbol &&
                items.findIndex(
                  candidate =>
                    candidate.quote?.symbol ===
                    item.quote?.symbol
                ) === index
            )
          : [];

      return {

        ...current,

        searchText:
          symbol,

        marketData,

        comparisonMarketData,

        isLoading: false,

        error: null,

      };
    });

  }

  function handleSymbolSelected(symbol: string): void {
    const normalizedSymbol = normalizeMarketSymbol(symbol);
    if (!portfolio?.positions?.some(position => position.symbol.trim().toUpperCase() === normalizedSymbol)) {
      setPositionEditorSymbol(normalizedSymbol);
    }
    const quote = state.marketData.quote;
    const cachedQuote = getCachedMarketData(normalizedSymbol)?.quote;
    const latestOfficialCandle = state.marketData.history.findLast(
      candle => !candle.isProvisional,
    );

    if (
      !state.isLoading &&
      !state.error &&
      !state.marketData.quoteRefreshFailed &&
      state.comparisonMarketData.length === 0 &&
      normalizedSymbol === selectedSymbol &&
      state.searchText.trim().toUpperCase() === normalizedSymbol &&
      quote?.symbol?.trim().toUpperCase() === normalizedSymbol &&
      hasFreshCachedQuote(normalizedSymbol) &&
      cachedQuote?.price === quote.price &&
      cachedQuote?.previousClose === quote.previousClose &&
      cachedQuote?.timestamp === quote.timestamp &&
      cachedQuote?.open === quote.open &&
      cachedQuote?.high === quote.high &&
      cachedQuote?.low === quote.low &&
      latestOfficialCandle !== undefined &&
      latestOfficialCandle.time >= getLatestClosedTradingDate(new Date(), normalizedSymbol)
    ) {
      return;
    }

    void handleLookup(symbol);
  }

  function savePosition(position: Position): void {
    if (!portfolio) return;
    const normalizedPosition = { ...position, symbol: position.symbol.trim().toUpperCase() };
    setWorkspace(current => ({
      ...current,
      portfolios: current.portfolios.map(item => item.id !== portfolio.id ? item : {
        ...item,
        positions: [
          ...(item.positions ?? []).filter(existing => existing.symbol.trim().toUpperCase() !== normalizedPosition.symbol),
          normalizedPosition,
        ],
      }),
    }));
    setPositionEditorSymbol(undefined);
  }

  function removePosition(symbol: string): void {
    if (!portfolio) return;
    setWorkspace(current => ({
      ...current,
      portfolios: current.portfolios.map(item => item.id !== portfolio.id ? item : {
        ...item,
        positions: (item.positions ?? []).filter(position =>
          position.symbol.trim().toUpperCase() !== symbol.trim().toUpperCase()),
      }),
    }));
    setPositionEditorSymbol(undefined);
  }

  function handleSymbolDeleted(
    symbol: string
  ): void {

    if (!portfolio) {
      return;
    }

    removeSavedStopLoss(
      portfolio.id,
      symbol,
    );
    removePosition(symbol);

    const wasSelected =
      portfolio.selectedSymbol === symbol;
    const nextSymbol =
      wasSelected
        ? portfolio.symbols.find(
            currentSymbol => currentSymbol !== symbol
          )
        : undefined;

    if (wasSelected) {
      setSavedStopPrice(undefined);
    }

    setWorkspace(current => ({

      ...current,

      quote:
        wasSelected
          ? undefined
          : current.quote,

      portfolios:
        current.portfolios.map(
          portfolio => {

            if (
              portfolio.id !==
              current.portfolioId
            ) {
              return portfolio;
            }

            const symbols =
              portfolio.symbols.filter(
                currentSymbol =>
                  currentSymbol !==
                  symbol
              );

            return {

              ...portfolio,

              symbols,

              selectedSymbol:

                portfolio
                  .selectedSymbol ===
                symbol

                  ? symbols[0] ?? ""

                  : portfolio
                    .selectedSymbol,

              symbolOrder:
                portfolio.symbolOrder?.filter(
                  currentSymbol =>
                    currentSymbol !==
                    symbol
                ),

            };

          },
        ),

    }));

    if (wasSelected) {
      if (nextSymbol) {
        void handleLookup(nextSymbol);
      } else {
        setState(current => ({
          ...current,
          searchText: "",
          marketData: EMPTY_MARKET_DATA,
          comparisonMarketData: [],
          error: null,
        }));
      }
    }

  }

  function handleSymbolsReordered(
    symbols: string[]
  ): void {
    setWorkspace(current => ({

      ...current,

      portfolios:
        current.portfolios.map(
          portfolio =>
            portfolio.id ===
              current.portfolioId
              ? {
                  ...portfolio,
                  symbolOrder:
                    symbols,
                }
              : portfolio
        ),

    }));
  }

  async function handleTimeframeChanged(
    timeframe: Timeframe
  ): Promise<void> {

    updateUserPreferences({
      timeframe,
    });

    setState(current => ({

      ...current,

      timeframe,

    }));

    if (
      !state.marketData.quote
    ) {
      return;
    }

    await handleLookup(
      state.marketData
        .quote
        .symbol,
      timeframe
    );

  }

  function handleChartTypeChanged(
    selectedChartType:
      ChartType
  ): void {
    setChartType(
      selectedChartType
    );

    updateUserPreferences({
      chartType:
        selectedChartType,
    });
  }

  function handleMovingAverageChanged(
    type:
      MovingAverageType,
    period:
      MovingAveragePeriod | undefined,
  ): void {
    const nextMovingAverages =
      movingAverages.filter(
        average =>
          average.type !==
          type
      );

    if (period) {
      nextMovingAverages.push({
        type,
        period,
      });
    }

    setMovingAverages(
      nextMovingAverages
    );

    updateUserPreferences({
      movingAverages:
        {
          smaPeriod:
            nextMovingAverages.find(
              average =>
                average.type ===
                "sma"
            )?.period,
          emaPeriod:
            nextMovingAverages.find(
              average =>
                average.type ===
                "ema"
            )?.period,
        },
    });
  }

  return (

    <Panel title="">

      <div className="flex h-full min-h-0 flex-col gap-2">

        <div className="flex items-center gap-4">

          <div className="flex items-center gap-4">

            <SymbolSearch
              value={
                state.searchText ??
                ""
              }
              isLoading={
                state.isLoading
              }
              onChange={searchText =>
                setState(current => ({

                  ...current,

                  searchText,

                }))
              }
              onSubmit={
                handleLookup
              }
            />

          </div>

          {!state.isLoading && (

            <CurrentPrice
              quote={
                state.marketData
                  .quote
              }
              history={
                state.marketData
                  .history
              }
              timeframe={
                state.timeframe
              }
              showDrawdown={displayOptions.drawdown}
              showRangeChange={displayOptions.rangeChange}
            />

          )}
          {selectedSymbol && (
            <button
              type="button"
              onClick={() => setPositionEditorSymbol(selectedSymbol)}
              className="rounded border border-orange-200 bg-orange-50 px-2 py-1 text-xs text-orange-800 hover:bg-orange-100"
            >
              {selectedPosition
                ? (
                  <span className="flex items-center gap-1.5">
                    <span>{selectedPosition.quantity.toLocaleString()} sh @ ${selectedPosition.averagePrice.toFixed(2)}</span>
                    {netPositionProfit !== undefined && netPositionProfitPercent !== undefined && (
                      <span
                        title={estimatedCommission
                          ? `Tiger standard brokerage estimate: entry ${estimatedCommission.currency} $${estimatedCommission.entry.toFixed(2)}, estimated exit ${estimatedCommission.currency} $${estimatedCommission.estimatedExit.toFixed(2)}. Promotions and third-party fees excluded.`
                          : undefined}
                        className={netPositionProfit > 0 ? "text-green-600" : netPositionProfit < 0 ? "text-red-600" : "text-gray-500"}
                      >
                        P&amp;L {netPositionProfit < 0 ? "-" : "+"}${Math.abs(netPositionProfit).toFixed(2)} ({netPositionProfitPercent < 0 ? "-" : "+"}{Math.abs(netPositionProfitPercent).toFixed(2)}%)
                        {estimatedCommission && (
                          <span className="ml-1 text-gray-500">
                            net est. fees {estimatedCommission.currency} ${estimatedCommission.total.toFixed(2)}
                          </span>
                        )}
                      </span>
                    )}
                  </span>
                )
                : "Add holding"}
            </button>
          )}

          <div
            className="fixed bottom-1.5 left-[72px] z-[1000] shrink-0"
            onMouseEnter={() => setControlsHovered(true)}
            onMouseLeave={() => setControlsHovered(false)}
            onFocus={() => setControlsFocused(true)}
            onBlur={event => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                setControlsFocused(false);
              }
            }}
          >
            <button
              type="button"
              aria-expanded={controlsOpen}
              aria-controls="display-controls"
              aria-label="Display settings"
              title="Display settings"
              onClick={() => {
                setControlsFocused(false);
                setControlsPinned(pinned => !pinned);
              }}
              className="flex h-7 w-7 items-center justify-center rounded border border-gray-300 bg-white text-sm text-gray-700 hover:bg-blue-50"
            >
              <span aria-hidden="true">⚙</span>
            </button>
            {controlsOpen && (
              <div
                id="display-controls"
                className="fixed bottom-11 left-[72px] z-[9999] max-h-[calc(100vh-3.25rem)] min-w-56 overflow-y-auto rounded border border-gray-300 bg-white p-3 text-xs shadow-xl"
              >
                <label className="mt-2 block whitespace-nowrap">
                  Theme
                  <select
                    aria-label="Theme"
                    value={theme}
                    onChange={event => {
                      const nextTheme = event.target.value as Theme;
                      setTheme(nextTheme);
                      applyTheme(nextTheme);
                      updateUserPreferences({ theme: nextTheme });
                    }}
                    className="ml-2 rounded border border-gray-300 bg-white px-2 py-1"
                  >
                    {THEMES.map(theme => (
                      <option key={theme.value} value={theme.value}>{theme.label}</option>
                    ))}
                  </select>
                </label>
                <label className="flex cursor-pointer items-center gap-2 whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={showSymbolButtons}
                    onChange={event => {
                      const visible = event.target.checked;
                      setShowSymbolButtons(visible);
                      updateUserPreferences({ showSymbolButtons: visible });
                    }}
                  />
                  Stock symbols
                </label>
                <label className="mt-2 flex cursor-pointer items-center gap-2 whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={isPortfolioPanelVisible}
                    onChange={event => onPortfolioPanelVisibilityChanged(event.target.checked)}
                  />
                  Portfolio panel and boundary
                </label>
                <label className="mt-2 flex cursor-pointer items-center gap-2 whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={showLearningVideosButton}
                    onChange={event => onLearningVideosVisibilityChanged(event.target.checked)}
                  />
                  Learning videos button
                </label>
                {DISPLAY_CONTROLS.map(({ key, label }) => (
                  <label key={key} className="mt-2 flex cursor-pointer items-center gap-2 whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={displayOptions[key]}
                      onChange={event => {
                        const nextOptions = { ...displayOptions, [key]: event.target.checked };
                        setDisplayOptions(nextOptions);
                        updateUserPreferences({ displayOptions: nextOptions });
                      }}
                    />
                    {label}
                  </label>
                ))}
              </div>
            )}
          </div>

        </div>

        {state.error && (

          <div className="rounded border border-red-300 bg-red-50 p-3 text-red-700">

            {state.error}

          </div>

        )}

        {showSymbolButtons && <PortfolioSymbols
          portfolio={
            portfolio
          }
          symbolsAtRangeHigh={
            symbolIndicators.symbolsAtRangeHigh
          }
          volumeActivityBySymbol={
            symbolIndicators.volumeActivityBySymbol
          }
          smaBreakoutSymbols={
            smaBreakoutSymbols
          }
          onSelect={
            handleSymbolSelected
          }
          onCompareSelect={
            symbol => {
              void handleLookup(
                symbol,
                undefined,
                true,
              );
            }
          }
          onDelete={
            handleSymbolDeleted
          }
          onReorder={
            handleSymbolsReordered
          }
          isLineMode={
            chartType ===
            "line"
          }
        />}

        {(displayOptions.timeframes || displayOptions.sma || displayOptions.chartType) && (
        <div className="flex items-center justify-between gap-2">
          {displayOptions.timeframes && <TimeframeSelector
            selected={
              state.timeframe
            }
            onSelect={
              handleTimeframeChanged
            }
          />}

          <div className="flex items-center gap-1">
            {displayOptions.sma && <MovingAverageSelector
              movingAverages={
                movingAverages
              }
              onChange={
                handleMovingAverageChanged
              }
            />}

            {displayOptions.chartType && <div
              className="
                inline-flex
                rounded
                border
                border-gray-200
                bg-gray-50
                p-0.5
              "
              role="group"
              aria-label="Chart type"
            >
            <button
              type="button"
              aria-pressed={
                chartType ===
                "candles"
              }
              onClick={() =>
                handleChartTypeChanged(
                  "candles"
                )
              }
              className={
                chartType ===
                  "candles"
                  ? "rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-gray-900 shadow-sm"
                  : "rounded px-1.5 py-0.5 text-[10px] text-gray-500 hover:bg-white hover:text-gray-900"
              }
            >
              Candles
            </button>

            <button
              type="button"
              aria-pressed={
                chartType ===
                "line"
              }
              onClick={() =>
                handleChartTypeChanged(
                  "line"
                )
              }
              className={
                chartType ===
                  "line"
                  ? "rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-blue-600 shadow-sm"
                  : "rounded px-1.5 py-0.5 text-[10px] text-gray-500 hover:bg-white hover:text-blue-600"
              }
            >
              Line
            </button>
            </div>}
          </div>
        </div>
        )}

        {!state.isLoading && (

          <div className="flex-1 min-h-0">

            <MarketChart
              isPortfolioCollapsed={
                isPortfolioCollapsed
              }
              selectedSymbol={
                selectedSymbol
              }
              marketData={
                state.marketData
              }
              comparisonMarketData={
                state.comparisonMarketData
              }
              chartType={
                chartType
              }
              displayOptions={displayOptions}
              theme={theme}
              movingAverages={
                movingAverages
              }
              stopPrice={
                stopPrice
              }
              currentPrice={currentPrice}
              averageCost={selectedPosition?.averagePrice}


              minimumStopPrice={

                savedStopPrice

              }

              onStopPriceSave={

                handleStopPriceSave

              }
              onStopPricePreview={onStopPricePreview}
            />

          </div>

        )}

      </div>

      {positionEditorSymbol && (
        <PositionEditor
          key={`${portfolio?.id}:${positionEditorSymbol}`}
          symbol={positionEditorSymbol}
          position={portfolio?.positions?.find(position =>
            position.symbol.trim().toUpperCase() === positionEditorSymbol)}
          onSave={savePosition}
          onRemove={() => removePosition(positionEditorSymbol)}
          onClose={() => setPositionEditorSymbol(undefined)}
        />
      )}
    </Panel>

  );

}