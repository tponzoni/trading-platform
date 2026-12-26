import {
  useEffect,
  useRef,
  useState,
} from "react";
import {
  playClick,
  startEmergencyAlarm,
  stopEmergencyAlarm,
} from "../../../shared/sounds/soundService";
import type {
  Portfolio,
} from "../../portfolio/types";
import type {
  VolumeActivity,
} from "../../market/services/getSymbolIndicators";
import {
  getCompanyProfile,
} from "../../market/services/companyProfileRepository";
import type {
  CompanyProfile,
} from "../../market/types";
import {
  getSavedStopLoss,
} from "../../portfolio/services/stopLossService";
import {
  getCachedMarketData,
} from "../../market/services/marketDataCache";
type CompanyProfileState =
  | {
      status: "loading";
    }
  | {
      status: "ready";
      profile?: CompanyProfile;
    };

type PortfolioSymbolsProps = {

  portfolio: Portfolio | undefined;

  symbolsAtRangeHigh:
  ReadonlySet<string>;

  volumeActivityBySymbol:
  ReadonlyMap<string, VolumeActivity>;

  smaBreakoutSymbols:
  ReadonlySet<string>;

  onSelect: (
    symbol: string
  ) => void;

  onCompareSelect: (
    symbol: string
  ) => void;

  onDelete: (
    symbol: string
  ) => void;

  onReorder: (
    symbols: string[]
  ) => void;

  isLineMode:
  boolean;

};

export function PortfolioSymbols({
  portfolio,
  symbolsAtRangeHigh,
  volumeActivityBySymbol,
  smaBreakoutSymbols,
  onSelect,
  onCompareSelect,
  onDelete,
  onReorder,
  isLineMode,
}: PortfolioSymbolsProps) {

  const clickTimeouts = useRef(
    new Map<string, ReturnType<typeof setTimeout>>(),
  );

  const inFlightProfiles =
    useRef(
      new Set<string>()
    );

  const draggedSymbol =
    useRef<string | undefined>(
      undefined
    );

  const didDrag =
    useRef(false);

  const [
    draggingSymbol,
    setDraggingSymbol,
  ] = useState<string | undefined>(
    undefined
  );

  const [
    companyProfileStates,
    setCompanyProfileStates,
  ] = useState<
    Record<
      string,
      CompanyProfileState
    >
  >({});

  useEffect(() => {
    return () => {
      clickTimeouts.current.forEach(timeout => clearTimeout(timeout));
      clickTimeouts.current.clear();
    };
  }, []);

  const breachedSymbols =
    new Set(
      portfolio?.symbols.filter(
        symbol => {
          const normalized =
            symbol.trim().toUpperCase();
          const stop =
            getSavedStopLoss(
              portfolio.id,
              normalized
            );
          const price =
            getCachedMarketData(
              normalized
            )?.quote?.price;

          return (
            stop !== undefined &&
            price !== undefined &&
            price < stop.price
          );
        }
      ) ?? []
    );
  const breachedSymbolKey =
    [...breachedSymbols].join("|");

  useEffect(() => {
    if (breachedSymbolKey) {
      startEmergencyAlarm();
      return;
    }
    stopEmergencyAlarm();
  }, [
    breachedSymbolKey,
  ]);

  useEffect(() => stopEmergencyAlarm, []);

  async function loadCompanyProfile(
    symbol: string,
  ): Promise<void> {
    if (
      companyProfileStates[
        symbol
      ] ||
      inFlightProfiles.current.has(
        symbol
      )
    ) {
      return;
    }

    inFlightProfiles.current.add(
      symbol
    );

    setCompanyProfileStates(
      current => ({
        ...current,
        [symbol]: {
          status: "loading",
        },
      })
    );

    try {
      const profile =
        await getCompanyProfile(
          symbol
        );

      setCompanyProfileStates(
        current => ({
          ...current,
          [symbol]: {
            status: "ready",
            profile,
          },
        })
      );
    } catch (error) {
      console.error(
        `Unable to retrieve company profile for ${symbol}.`,
        error,
      );

      setCompanyProfileStates(
        current => ({
          ...current,
          [symbol]: {
            status: "ready",
          },
        })
      );
    } finally {
      inFlightProfiles.current.delete(
        symbol
      );
    }
  }

  if (!portfolio) {
    return null;
  }

  const symbolsByName =
    new Map(
      portfolio.symbols.map(
        symbol => [
          symbol.trim().toUpperCase(),
          symbol,
        ]
      )
    );

  const orderedSymbols =
    portfolio.symbolOrder
      ?.map(symbol =>
        symbolsByName.get(
          symbol.trim().toUpperCase()
        )
      )
      .filter(
        (
          symbol,
        ): symbol is string =>
          symbol !== undefined
      ) ?? [];

  const remainingSymbols =
    [...portfolio.symbols]
      .filter(symbol =>
        !orderedSymbols.includes(
          symbol
        )
      )
      .sort((left, right) =>
        left.localeCompare(
          right,
          undefined,
          {
            sensitivity: "base",
          },
        )
      );

  const symbols =
    portfolio.symbolOrder ===
      undefined
      ? remainingSymbols
      : [
          ...orderedSymbols,
          ...remainingSymbols,
        ];

  function handleDrop(
    event:
      React.DragEvent<HTMLButtonElement>,
    targetSymbol: string,
  ): void {
    event.preventDefault();

    const sourceSymbol =
      event.dataTransfer.getData(
        "text/plain"
      ) ||
      draggedSymbol.current;

    if (
      !sourceSymbol ||
      sourceSymbol ===
      targetSymbol
    ) {
      return;
    }

    const reorderedSymbols =
      symbols.filter(
        symbol =>
          symbol !==
          sourceSymbol
      );

    const targetIndex =
      reorderedSymbols.indexOf(
        targetSymbol
      );

    reorderedSymbols.splice(
      targetIndex,
      0,
      sourceSymbol,
    );

    onReorder(
      reorderedSymbols
    );
  }

  return (

    <div className="relative z-40 flex flex-wrap gap-2">

      {symbols.map((symbol) => {

        const normalizedSymbol =
          symbol
            .trim()
            .toUpperCase();

        const isSelected =
          portfolio.selectedSymbol ===
          symbol;

        const isAtRangeHigh =
          symbolsAtRangeHigh.has(
            normalizedSymbol
          );

        const volumeActivity =
          volumeActivityBySymbol.get(
            normalizedSymbol
          );

        const savedStopLoss =
          getSavedStopLoss(
            portfolio.id,
            normalizedSymbol
          );

        const currentPrice =
          getCachedMarketData(
            normalizedSymbol
          )?.quote?.price;

        const isBelowStop =
          savedStopLoss !== undefined &&
          currentPrice !== undefined &&
          currentPrice <
            savedStopLoss.price;

        const isSmaBreakout =
          smaBreakoutSymbols.has(
            normalizedSymbol
          );

        const borderClassName =
          isSmaBreakout &&
          isSelected
            ? "border-transparent ring-2 ring-amber-400 shadow-sm shadow-blue-100"
            : isSmaBreakout
            ? "border-amber-400 shadow-sm shadow-amber-100"
            : volumeActivity
            ? "border-purple-500 shadow-sm shadow-purple-100"
            : isAtRangeHigh
              ? "border-emerald-300 shadow-sm shadow-emerald-100"
              : "border-transparent";

        const selectionClassName =
          isBelowStop
            ? `
              bg-red-600
              text-white
              hover:bg-red-700
            `
            : isSelected
            ? `
              bg-blue-600
              text-white
            `
            : isSmaBreakout
            ? `
              bg-gray-100
              text-gray-900
              hover:brightness-95
            `
            : `
              bg-gray-100
              text-gray-900
              hover:bg-blue-100
            `;

        const tooltip = [
          isSmaBreakout
            ? "Price above selected SMA for 3 sessions"
            : "",
          isBelowStop
            ? "Below manual stop loss — sell signal"
            : "",
          isAtRangeHigh
            ? "Latest close or high is the highest in the selected range"
            : "",
          volumeActivity
            ? `5-session average volume: ${volumeActivity.recentFiveDayRatio.toFixed(1)}× prior 20-session average`
            : "",
          volumeActivity
            ? `Latest completed day: ${volumeActivity.latestDayRatio.toFixed(1)}× prior 20-session average${
                volumeActivity.latestDayRatio >= 2 ? " (spike)" : ""
              }`
            : "",
        ].filter(Boolean).join(". ");

        const profileState =
          companyProfileStates[
            normalizedSymbol
          ];

        const profileTooltip =
          profileState?.status ===
            "loading"
            ? "Loading..."
            : profileState?.status ===
                "ready"
              ? profileState.profile
                ? profileState.profile.name
                : "Company unavailable"
              : "Company";

        const statusTooltip =
          [
            isSelected
              ? "Selected symbol"
              : "",
            isSmaBreakout
              ? "Above selected SMA for 3 sessions"
              : "",
            isBelowStop
              ? "Below stop loss — emergency alert"
              : "",
            isAtRangeHigh
              ? "Range high"
              : "",
            volumeActivity
              ? "Elevated volume"
              : "",
          ].filter(Boolean).join(" · ");

        return (

          <button

            key={symbol}

            type="button"

            draggable

            aria-label={
              tooltip || symbol
            }

            onMouseEnter={() => {
              void loadCompanyProfile(
                normalizedSymbol
              );
            }}

            onFocus={() => {
              void loadCompanyProfile(
                normalizedSymbol
              );
            }}

            onDragStart={event => {
              didDrag.current =
                true;
              draggedSymbol.current =
                symbol;
              setDraggingSymbol(
                symbol
              );
              event.dataTransfer.effectAllowed =
                "move";
              event.dataTransfer.setData(
                "text/plain",
                symbol,
              );
            }}

            onDragOver={event => {
              event.preventDefault();
              event.dataTransfer.dropEffect =
                "move";
            }}

            onDrop={event => {
              handleDrop(
                event,
                symbol,
              );
            }}

            onDragEnd={() => {
              draggedSymbol.current =
                undefined;
              setDraggingSymbol(
                undefined
              );

              window.setTimeout(() => {
                didDrag.current =
                  false;
              }, 0);
            }}

            onClick={event => {
              if (
                didDrag.current
              ) {
                return;
              }

              if (
                event.ctrlKey &&
                isLineMode
              ) {
                event.preventDefault();
                onCompareSelect(
                  symbol
                );
                return;
              }

              const existingTimeout =
                clickTimeouts.current.get(symbol);

              if (existingTimeout) {
                clearTimeout(existingTimeout);
                clickTimeouts.current.delete(symbol);
              }

              if (event.detail > 1) {
                return;
              }

              const timeout = setTimeout(() => {
                clickTimeouts.current.delete(symbol);
                playClick();
                onSelect(symbol);
              }, 400);

              clickTimeouts.current.set(symbol, timeout);
            }}

            onDoubleClick={() => {
              const timeout =
                clickTimeouts.current.get(symbol);

              if (timeout) {
                clearTimeout(timeout);
                clickTimeouts.current.delete(symbol);
              }

              onDelete(symbol);
            }}

            className={`
              group
              relative
              hover:z-50
              focus-visible:z-50
              rounded
              border-2
              px-1.5
              py-0.5
              text-xs
              select-none
              transition-colors
              ${
                draggingSymbol ===
                  symbol
                  ? "cursor-move"
                  : "cursor-pointer"
              }
              ${selectionClassName}
              ${borderClassName}
              ${isBelowStop ? "animate-pulse ring-2 ring-red-500" : ""}
            `}
          >

            {symbol}

            <span
              role="tooltip"
              className="
                pointer-events-none
                invisible
                absolute
                left-0
                top-full
                z-[100]
                mt-2
                max-w-64
                rounded
                border
                border-gray-300
                bg-white/90
                px-2
                py-1
                text-xs
                text-gray-900
                opacity-0
                shadow-sm
                transition-opacity
                group-hover:visible
                group-hover:opacity-100
                group-focus-visible:visible
                group-focus-visible:opacity-100
              "
            >
              <span className="block whitespace-nowrap">
                {profileTooltip}
              </span>

              {statusTooltip && (
                <span className="block whitespace-normal text-gray-600">
                  {statusTooltip}
                </span>
              )}
            </span>

          </button>

        );

      })}

    </div>

  );

}