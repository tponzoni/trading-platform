export interface SavedStopLoss {

  price: number;

  updatedAt: string;

  isManual: boolean;

}

type CompactStopLoss =
  string;

type SymbolStopLossMap =
  Record<string, CompactStopLoss>;

type PortfolioStopLossMap =
  Record<string, SymbolStopLossMap>;

const STORAGE_KEY =
  "stopLosses";

const MANUAL_STORAGE_KEY =
  "manualStopLosses";

type LegacySavedStopLoss = {
  price: number;
  updatedAt: string;
  isManual?: boolean;
};

type StoredStopLoss =
  CompactStopLoss |
  LegacySavedStopLoss;

type StoredPortfolioStopLossMap =
  Record<
    string,
    Record<
      string,
      StoredStopLoss
    >
  >;

type ManualStopLossMap =
  Record<
    string,
    Record<
      string,
      true
    >
  >;

function normalizeSymbol(
  symbol: string
): string {

  return symbol
    .trim()
    .toUpperCase();

}

function formatUpdatedDate(
  value: string,
): string {
  return value
    .slice(0, 10)
    .replaceAll("-", "");
}

function getCurrentUpdatedDate():
  string {
  return formatUpdatedDate(
    new Date().toISOString()
  );
}

function loadManualStopLosses():
  ManualStopLossMap {
  const value =
    localStorage.getItem(
      MANUAL_STORAGE_KEY
    );

  if (!value) {
    return {};
  }

  try {
    return JSON.parse(
      value
    ) as ManualStopLossMap;
  } catch {
    return {};
  }
}

function saveManualStopLosses(
  manualStopLosses:
    ManualStopLossMap,
): void {
  if (
    Object.keys(
      manualStopLosses
    ).length === 0
  ) {
    localStorage.removeItem(
      MANUAL_STORAGE_KEY
    );
    return;
  }

  localStorage.setItem(
    MANUAL_STORAGE_KEY,
    JSON.stringify(
      manualStopLosses
    ),
  );
}

function parseCompactStopLoss(
  value: CompactStopLoss,
  isManual: boolean,
): SavedStopLoss | undefined {
  const [
    priceValue,
    updatedAt,
  ] = value.split(",");

  const price =
    Number(priceValue);

  if (
    !Number.isFinite(price) ||
    price <= 0 ||
    !/^\d{8}$/.test(
      updatedAt ?? ""
    )
  ) {
    return undefined;
  }

  return {
    price,
    updatedAt,
    isManual,
  };
}

function loadStopLosses():
  PortfolioStopLossMap {

  const value =
    localStorage.getItem(
      STORAGE_KEY
    );

  if (!value) {
    return {};
  }

  try {
    const stored =
      JSON.parse(
        value
      ) as StoredPortfolioStopLossMap;

    const compact:
      PortfolioStopLossMap = {};

    const manual =
      loadManualStopLosses();

    let migrated =
      false;

    for (
      const [
        portfolioId,
        symbols,
      ] of Object.entries(stored)
    ) {
      compact[portfolioId] = {};

      for (
        const [
          symbol,
          stopLoss,
        ] of Object.entries(symbols)
      ) {
        if (
          typeof stopLoss ===
          "string"
        ) {
          const [
            priceValue,
            updatedAt,
          ] =
            stopLoss.split(",");

          const price =
            Number(priceValue);

          if (
            Number.isFinite(
              price
            ) &&
            price > 0
          ) {
            compact[portfolioId][symbol] =
              `${price.toFixed(2)},${
                /^\d{8}$/.test(
                  updatedAt ?? ""
                )
                  ? updatedAt
                  : getCurrentUpdatedDate()
              }`;

            if (
              stopLoss !==
              compact[portfolioId][symbol]
            ) {
              migrated =
                true;
            }
          }

          continue;
        }

        migrated =
          true;

        compact[portfolioId][symbol] =
          `${stopLoss.price.toFixed(2)},${
            formatUpdatedDate(
              stopLoss.updatedAt
            )
          }`;

        if (
          stopLoss.isManual
        ) {
          manual[portfolioId] ??= {};
          manual[portfolioId][symbol] =
            true;
        }
      }
    }

    if (migrated) {
      saveStopLosses(
        compact
      );

      saveManualStopLosses(
        manual
      );
    }

    return compact;
  } catch {

    return {};

  }

}

function saveStopLosses(
  stopLosses:
    PortfolioStopLossMap
): void {

  localStorage.setItem(

    STORAGE_KEY,

    JSON.stringify(
      stopLosses
    )

  );

}

function markManualStopLoss(
  portfolioId: string,
  symbol: string,
  isManual: boolean,
): void {
  const manual =
    loadManualStopLosses();

  if (isManual) {
    manual[portfolioId] ??= {};
    manual[portfolioId][symbol] =
      true;
  } else {
    delete manual[
      portfolioId
    ]?.[symbol];

    if (
      Object.keys(
        manual[portfolioId] ?? {}
      ).length === 0
    ) {
      delete manual[
        portfolioId
      ];
    }
  }

  saveManualStopLosses(
    manual
  );
}

export function getSavedStopLoss(
  portfolioId: string,
  symbol: string
): SavedStopLoss | undefined {

  const stopLosses =
    loadStopLosses();

  const normalizedSymbol =
    normalizeSymbol(symbol);

  const compact =
    stopLosses[
      portfolioId
    ]?.[normalizedSymbol];

  if (!compact) {
    return undefined;
  }

  const manual =
    loadManualStopLosses();

  return parseCompactStopLoss(
    compact,
    manual[portfolioId]?.[
      normalizedSymbol
    ] === true,
  );

}

export function removeSavedStopLoss(
  portfolioId: string,
  symbol: string,
): void {
  const normalizedSymbol =
    normalizeSymbol(symbol);
  const stopLosses =
    loadStopLosses();
  const portfolioStops =
    stopLosses[portfolioId];

  if (portfolioStops) {
    delete portfolioStops[normalizedSymbol];

    if (Object.keys(portfolioStops).length === 0) {
      delete stopLosses[portfolioId];
    }

    saveStopLosses(stopLosses);
  }

  markManualStopLoss(
    portfolioId,
    normalizedSymbol,
    false,
  );
}

export function initializeStopLoss(
  portfolioId: string,
  symbol: string,
  initialPrice: number
): SavedStopLoss {

  const existingStopLoss =
    getSavedStopLoss(
      portfolioId,
      symbol
    );

  if (existingStopLoss) {
    return existingStopLoss;
  }

  return saveHigherStopLoss(
    portfolioId,
    symbol,
    initialPrice,
    false,
  );

}

export function saveHigherStopLoss(
  portfolioId: string,
  symbol: string,
  price: number,
  isManual = true,
): SavedStopLoss {

  if (
    !Number.isFinite(price) ||
    price <= 0
  ) {

    throw new Error(
      "The stop-loss price must be greater than zero."
    );

  }

  const normalizedSymbol =
    normalizeSymbol(symbol);

  const stopLosses =
    loadStopLosses();

  const existingStopLoss =
    getSavedStopLoss(
      portfolioId,
      normalizedSymbol,
    );

  if (
    existingStopLoss &&
    price < existingStopLoss.price
  ) {

    throw new Error(
      "A saved stop-loss price cannot be lowered."
    );

  }

  const savedStopLoss:
    SavedStopLoss = {

    price:
      Number(
        price.toFixed(2)
      ),

    updatedAt:
      getCurrentUpdatedDate(),

    isManual,

  };

  saveStopLosses({
    ...stopLosses,
    [portfolioId]: {
      ...stopLosses[portfolioId],
      [normalizedSymbol]:
        `${savedStopLoss.price.toFixed(2)},${savedStopLoss.updatedAt}`,
    },
  });

  markManualStopLoss(
    portfolioId,
    normalizedSymbol,
    isManual,
  );

  return savedStopLoss;

}