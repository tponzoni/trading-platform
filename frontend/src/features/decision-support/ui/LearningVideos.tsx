import { useState } from "react";

import {
  loadUserPreferences,
  updateUserPreferences,
} from "../../../shared/services/storage/userPreferencesService";

const VIDEO_IDS = [
  "3kSLijMEtIA",
  "FYNqhicfqS8",
  "BQW3mu3d7Mw",
  "JC_yHuR_jyc",
  "zwDrvFkMFgo",
  "v5-p5brURHc",
  "xYxHLdH2ydw",
  "E-KzFiEqq14",
  "46pdY5lFOlw",
  "k6PL_4HiiyI",
  "XaI70LTDTIw",
  "WQk7igzgJ5g",
  "sgWugVB_yiw",
  "zV1AVEUsaEk",
  "xJNc49VR4zs",
  "fXKtJtlWixY",
  "aUIcgg8Hr54",
  "HVkqOQVCTbw",
  "oaI-9vIyOQg",
  "NHqd1Wq00Fg",
  "JFRc0_8L2Gw",
  "lr681tjnaZY",
  "JZGoi8aAoj0",
  "Cu-A0TgR7Yk",
  "b1ylo_9FJZs",
  "IINQe4-5jnU",
  "Aid8XpLKhZg",
  "4ZcsK9E-e3w",
  "bKBmO3FBvW8",
  "rViCsB0vB2k",
] as const;

export function LearningVideos() {
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() => {
    const savedIndex = loadUserPreferences().activeVideoIndex;
    return Number.isInteger(savedIndex) && savedIndex >= 0 && savedIndex < VIDEO_IDS.length
      ? savedIndex
      : 0;
  });

  function changeVideo(direction: -1 | 1): void {
    const nextIndex = (activeIndex + direction + VIDEO_IDS.length) % VIDEO_IDS.length;
    setActiveIndex(nextIndex);
    updateUserPreferences({ activeVideoIndex: nextIndex });
  }

  return (
    <aside className="fixed top-16 right-0 z-50 flex items-start">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="learning-videos"
        onClick={() => {
          setHasOpened(true);
          setIsOpen(open => !open);
        }}
        className="rounded-l border border-r-0 border-gray-300 bg-white px-2 py-2 text-xs text-gray-700 shadow-sm hover:bg-blue-50"
      >
        {isOpen ? "Close" : "Learning videos"}
      </button>
      {hasOpened && (
        <section
          id="learning-videos"
          aria-label="Learning videos"
          aria-hidden={!isOpen}
          inert={!isOpen}
          className={`w-[min(380px,calc(100vw-100px))] rounded-bl border border-gray-300 bg-white p-2 shadow-lg ${
            isOpen ? "" : "pointer-events-none absolute right-0 translate-x-full"
          }`}
        >
          <iframe
            className="aspect-video w-full rounded"
            src={`https://www.youtube.com/embed/${VIDEO_IDS[activeIndex]}?autoplay=0`}
            title={`Learning video ${activeIndex + 1} of ${VIDEO_IDS.length}`}
            allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
          <div className="mt-2 flex items-center justify-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => changeVideo(-1)}
              className="rounded border border-gray-300 px-2 py-1 hover:bg-blue-50"
              aria-label="Previous video"
            >
              Previous
            </button>
            <span>{activeIndex + 1} / {VIDEO_IDS.length}</span>
            <button
              type="button"
              onClick={() => changeVideo(1)}
              className="rounded border border-gray-300 px-2 py-1 hover:bg-blue-50"
              aria-label="Next video"
            >
              Next
            </button>
          </div>
        </section>
      )}
    </aside>
  );
}
