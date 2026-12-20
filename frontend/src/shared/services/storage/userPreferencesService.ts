import { EMPTY_USER_PREFERENCES, type UserPreferences } from "./userPreferences";

const STORAGE_KEY = "userPreferences";

export function loadUserPreferences(): UserPreferences {
  const value = localStorage.getItem(
    STORAGE_KEY
  );

  if (!value) {
    return EMPTY_USER_PREFERENCES;
  }

  try {

  const stored =
    JSON.parse(value) as Partial<UserPreferences> & { darkTheme?: boolean };

  const theme = stored.theme ?? (stored.darkTheme ? "dark" : undefined);

  return {

    ...EMPTY_USER_PREFERENCES,

    ...stored,
    theme: theme ?? EMPTY_USER_PREFERENCES.theme,

    layout: {

      ...EMPTY_USER_PREFERENCES.layout,

      ...stored.layout,

      panelLayout: {

        ...EMPTY_USER_PREFERENCES.layout.panelLayout,

        ...stored.layout?.panelLayout,

      },

      isPortfolioCollapsed:
        stored.layout
          ?.isPortfolioCollapsed ??
        EMPTY_USER_PREFERENCES
          .layout
          .isPortfolioCollapsed,

    },

    movingAverages: {

      ...EMPTY_USER_PREFERENCES
        .movingAverages,

      ...stored.movingAverages,

    },

    displayOptions: {
      ...EMPTY_USER_PREFERENCES.displayOptions,
      ...stored.displayOptions,
    },
    noteHeights: {
      ...EMPTY_USER_PREFERENCES.noteHeights,
      ...stored.noteHeights,
    },

  };

} catch {

  return EMPTY_USER_PREFERENCES;

}
}

export function saveUserPreferences(
  preferences: UserPreferences
): void {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(preferences)
  );
}

export function updateUserPreferences(
  updates: Partial<UserPreferences>
): void {

  const preferences = loadUserPreferences();

  saveUserPreferences({
    ...preferences,
    ...updates,
  });
}