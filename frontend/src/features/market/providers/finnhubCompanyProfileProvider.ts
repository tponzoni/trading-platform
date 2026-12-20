import {
    FINNHUB_API_KEYS,
} from "../config/apiKeys";

import {
    getNextApiKey,
    recordApiKeyUse,
    temporarilyDisableApiKey,
} from "../services/apiKeyPool";

import {
    ApiRequestError,
    safeFetchJson,
} from "../services/safeFetch";

import type {
    CompanyProfile,
} from "../types";
import { toFinnhubSymbol } from "../services/marketSymbol";

interface FinnhubCompanyProfileResponse {
    name?: string;
    finnhubIndustry?: string;
    exchange?: string;
}

const PROVIDER = "finnhub";

function normalizeOptionalString(
    value: string | undefined,
): string | undefined {
    const normalized =
        value?.trim();

    return normalized || undefined;
}

export async function fetchFinnhubCompanyProfile(
    symbol: string,
): Promise<CompanyProfile | undefined> {
    const attemptedKeys =
        new Set<string>();

    while (
        attemptedKeys.size <
        FINNHUB_API_KEYS.length
    ) {
        const key =
            getNextApiKey(
                PROVIDER,
                FINNHUB_API_KEYS.filter(
                    candidate =>
                        !attemptedKeys.has(candidate)
                ),
            );

        if (!key) {
            return undefined;
        }

        attemptedKeys.add(key);

        const normalizedSymbol = toFinnhubSymbol(symbol);

        const url =
            "https://finnhub.io/api/v1/stock/profile2" +
            `?symbol=${encodeURIComponent(normalizedSymbol)}` +
            `&token=${encodeURIComponent(key)}`;

        try {
            const data =
                await safeFetchJson<
                    FinnhubCompanyProfileResponse
                >(url);

            recordApiKeyUse(
                PROVIDER,
                key,
            );

            const name =
                normalizeOptionalString(
                    data.name
                );

            if (!name) {
                return undefined;
            }

            return {
                symbol:
                    normalizedSymbol,
                name,
                industry:
                    normalizeOptionalString(
                        data.finnhubIndustry
                    ),
                exchange:
                    normalizeOptionalString(
                        data.exchange
                    ),
            };
        } catch (error) {
            recordApiKeyUse(
                PROVIDER,
                key,
            );

            if (
                error instanceof ApiRequestError &&
                error.status === 429
            ) {
                temporarilyDisableApiKey(
                    PROVIDER,
                    key,
                    1000 * 60 * 15,
                );

                continue;
            }
        }
    }

    return undefined;
}
