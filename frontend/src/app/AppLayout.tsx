// export function AppLayout() {
//   return (
//     <>
//       <h1>Bullly - Trading Platform</h1>
//       <p>Application Layout di tschesse</p>
//     </>
//   );
// }

import { Header } from "./Header/Header";
import { Workspace } from "./Workspace/Workspace";
import { StatusBar } from "./StatusBar/StatusBar";
import { LearningVideos } from "../features/decision-support/ui/LearningVideos";
import { useEffect, useState } from "react";
import { loadUserPreferences } from "../shared/services/storage/userPreferencesService";
import { applyTheme } from "../shared/theme";

export function AppLayout() {
  const [showLearningVideosButton, setShowLearningVideosButton] = useState(
    () => loadUserPreferences().showLearningVideosButton,
  );
  useEffect(() => {
    const theme = loadUserPreferences().theme;
    applyTheme(theme);
  }, []);

  return (
    <div className="flex h-screen flex-col bg-gray-50 text-gray-900">

      <Header />

      <Workspace
        showLearningVideosButton={showLearningVideosButton}
        onLearningVideosVisibilityChanged={setShowLearningVideosButton}
      />

      <LearningVideos showButton={showLearningVideosButton} />

      <StatusBar />

    </div>
  );
}