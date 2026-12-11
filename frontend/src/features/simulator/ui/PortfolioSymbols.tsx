import {
  useEffect,
  useRef,
  useState,
} from "react";
import { playClick } from "../../../shared/sounds/soundService";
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

  onSelect: (
    symbol: string
  ) => void;

  onCompareSelect: (
    symbol: string
  ) => void;

  onDelete: (
    symbol: string
  ) => void;

  isLineMode:
  boolean;

};

export function PortfolioSymbols({
  portfolio,
  symbolsAtRangeHigh,
  volumeActivityBySymbol,
  onSelect,
  onCompareSelect,
  onDelete,
  isLineMode,
}: PortfolioSymbolsProps) {

  const clickTimeouts = useRef(
    new Map<string, ReturnType<typeof setTimeout>>(),
  );

  const inFlightProfiles =
    useRef(
      new Set<string>()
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

  const symbols =
    [...portfolio.symbols]
      .sort((left, right) =>
        left.localeCompare(
          right,
          undefined,
          {
            sensitivity: "base",
          },
        )
      );

  return (

    <div className="flex flex-wrap gap-2">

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

        const borderClassName =
          volumeActivity
            ? "border-purple-500 shadow-sm shadow-purple-100"
            : isAtRangeHigh
              ? "border-emerald-300 shadow-sm shadow-emerald-100"
              : "border-transparent";

        const selectionClassName =
          isSelected
            ? `
              bg-blue-600
              text-white
            `
            : `
              bg-gray-100
              text-gray-900
              hover:bg-blue-100
            `;

        const tooltip = [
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

        return (

          <button

            key={symbol}

            type="button"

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

            onClick={event => {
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
              rounded
              border-2
              px-2
              py-1
              text-sm
              transition-colors
              ${selectionClassName}
              ${borderClassName}
            `}
          >

            {symbol}

            <span
              role="tooltip"
              className="
                pointer-events-none
                invisible
                absolute
                left-1/2
                bottom-full
                z-20
                mb-2
                -translate-x-1/2
                max-w-64
                rounded
                bg-gray-900
                px-2
                py-1
                text-xs
                text-white
                opacity-0
                shadow-lg
                transition-opacity
                group-hover:visible
                group-hover:opacity-100
                group-focus-visible:visible
                group-focus-visible:opacity-100
              "
            >
              {profileTooltip}
            </span>

          </button>

        );

      })}

    </div>

  );

}