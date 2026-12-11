import type {
    CompanyProfile,
} from "../types";

type StoredCompanyProfiles =
    Record<string, CompanyProfile>;

const STORAGE_KEY =
    "companyProfileCache";

function loadCompanyProfiles():
    StoredCompanyProfiles {
    const value =
        localStorage.getItem(
            STORAGE_KEY
        );

    if (!value) {
        return {};
    }

    try {
        return JSON.parse(
            value
        ) as StoredCompanyProfiles;
    } catch {
        return {};
    }
}

function saveCompanyProfiles(
    profiles: StoredCompanyProfiles,
): void {
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(profiles),
    );
}

export function getCachedCompanyProfile(
    symbol: string,
): CompanyProfile | undefined {
    const normalizedSymbol =
        symbol.trim().toUpperCase();

    return loadCompanyProfiles()[
        normalizedSymbol
    ];
}

export function saveCompanyProfile(
    profile: CompanyProfile,
): void {
    const profiles =
        loadCompanyProfiles();

    profiles[
        profile.symbol
    ] = profile;

    saveCompanyProfiles(
        profiles
    );
}
