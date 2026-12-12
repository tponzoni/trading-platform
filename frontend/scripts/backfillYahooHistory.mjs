import {
  readdir,
  rename,
  writeFile,
} from "node:fs/promises";
import {
  dirname,
  join,
} from "node:path";
import {
  fileURLToPath,
} from "node:url";

const scriptsDirectory =
  dirname(fileURLToPath(import.meta.url));

const seedDirectory =
  join(
    scriptsDirectory,
    "../src/features/market/data/historical-price-seed-symbols",
  );

const dateFormatter =
  new Intl.DateTimeFormat(
    "en-CA",
    {
      timeZone:
        "America/New_York",
      year:
        "numeric",
      month:
        "2-digit",
      day:
        "2-digit",
    },
  );

function formatDate(
  timestamp,
) {
  return dateFormatter
    .format(
      new Date(
        timestamp * 1000
      )
    )
    .replaceAll("-", "");
}

function formatPrice(
  value,
) {
  if (
    !Number.isFinite(
      value
    )
  ) {
    return value;
  }

  return Number(
    value.toFixed(2)
  );
}

function getYahooUrl(
  symbol,
) {
  const periodTwo =
    Math.floor(
      Date.now() / 1000
    );

  return (
    "https://query2.finance.yahoo.com/v8/finance/chart/" +
    `${encodeURIComponent(symbol)}?` +
    "period1=0" +
    `&period2=${periodTwo}` +
    "&interval=1d" +
    "&events=history"
  );
}

async function fetchYahooHistory(
  symbol,
) {
  let lastError;

  for (
    let attempt = 0;
    attempt < 5;
    attempt++
  ) {
    try {
      const response =
        await fetch(
          getYahooUrl(
            symbol
          ),
          {
            headers: {
              "User-Agent":
                "Mozilla/5.0",
            },
          },
        );

      if (
        response.status === 429 ||
        response.status >= 500
      ) {
        throw new Error(
          `Yahoo returned ${response.status}.`
        );
      }

      if (!response.ok) {
        throw new Error(
          `Yahoo returned ${response.status}.`
        );
      }

      const responseJson =
        await response.json();

      const result =
        responseJson
          .chart
          ?.result?.[0];

      const timestamps =
        result?.timestamp;

      const quote =
        result
          ?.indicators
          ?.quote?.[0];

      if (
        !Array.isArray(
          timestamps
        ) ||
        !quote
      ) {
        throw new Error(
          "Yahoo returned no daily quote array."
        );
      }

      const history = [];

      timestamps.forEach(
        (timestamp, index) => {
          const values = [
            formatDate(
              timestamp
            ),
            formatPrice(
              quote.open?.[index]
            ),
            formatPrice(
              quote.high?.[index]
            ),
            formatPrice(
              quote.low?.[index]
            ),
            formatPrice(
              quote.close?.[index]
            ),
            quote.volume?.[index],
          ];

          const hasValidValues =
            values.every(
              (value, valueIndex) =>
                valueIndex === 0
                  ? /^\d{8}$/.test(
                      value
                    )
                  : Number.isFinite(
                      value
                    )
            );

          if (
            hasValidValues
          ) {
            history.push(
              values
            );
          }
        },
      );

      return history;
    } catch (error) {
      lastError =
        error;

      await new Promise(
        resolve =>
          setTimeout(
            resolve,
            1000 *
              2 ** attempt,
          )
      );
    }
  }

  throw lastError;
}

function serializeHistory(
  history,
) {
  const candles =
    history.map(
      (candle, index) =>
        `    [${candle.join(",")}]` +
        (
          index <
          history.length - 1
            ? ","
            : ""
        )
    );

  return [
    "[",
    ...candles,
    "]",
  ].join("\n");
}

async function writeHistory(
  symbol,
  history,
) {
  const target =
    join(
      seedDirectory,
      `${symbol}.json`,
    );

  const temporary =
    `${target}.tmp`;

  await writeFile(
    temporary,
    serializeHistory(
      history
    ),
  );

  await rename(
    temporary,
    target,
  );
}

async function main() {
  const files =
    await readdir(
      seedDirectory
    );

  const symbols =
    files
      .filter(file =>
        file.endsWith(
          ".json"
        )
      )
      .map(file =>
        file.slice(
          0,
          -5,
        )
      );

  for (
    const symbol of symbols
  ) {
    try {
      const history =
        await fetchYahooHistory(
          symbol
        );

      if (
        history.length === 0
      ) {
        throw new Error(
          "No valid daily candles returned."
        );
      }

      await writeHistory(
        symbol,
        history,
      );

      console.log(
        `${symbol}: ${history.length} candles`
      );
    } catch (error) {
      console.error(
        `${symbol}: ${
          error instanceof Error
            ? error.message
            : String(error)
        }`
      );
    }

    await new Promise(
      resolve =>
        setTimeout(
          resolve,
          250,
        )
    );
  }
}

await main();
