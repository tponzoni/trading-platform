import {
    fetchFinnhubCompanyProfile,
} from "../providers/finnhubCompanyProfileProvider";

import type {
    CompanyProfile,
} from "../types";

import {
    getCachedCompanyProfile,
    saveCompanyProfile,
} from "./companyProfileCache";
import { normalizeMarketSymbol } from "./marketSymbol";
import { isAsxSymbol } from "./marketSymbol";
import { fetchEodhdCompanyProfile } from "../providers/eodhdCompanyProfileProvider";

const pendingRequests =
    new Map<
        string,
        Promise<CompanyProfile | undefined>
    >();

export async function getCompanyProfile(
    symbol: string,
): Promise<CompanyProfile | undefined> {
    const normalizedSymbol =
        normalizeMarketSymbol(symbol);

    if (!normalizedSymbol) {
        return undefined;
    }

    const cached =
        getCachedCompanyProfile(
            normalizedSymbol
        );

    if (cached) {
        return cached;
    }

    const pending =
        pendingRequests.get(
            normalizedSymbol
        );

    if (pending) {
        return pending;
    }

    const request =
        (isAsxSymbol(normalizedSymbol)
            ? fetchFinnhubCompanyProfile(normalizedSymbol).then(profile =>
                profile ?? fetchEodhdCompanyProfile(normalizedSymbol))
            : fetchFinnhubCompanyProfile(normalizedSymbol))
            .then(profile => {
                if (profile) {
                    saveCompanyProfile(
                        profile
                    );
                }

                return profile;
            })
            .finally(() => {
                pendingRequests.delete(
                    normalizedSymbol
                );
            });

    pendingRequests.set(
        normalizedSymbol,
        request,
    );

    return request;
}
