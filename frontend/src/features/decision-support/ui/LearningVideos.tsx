import { useRef, useState } from "react";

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

export function LearningVideos({ showButton }: { showButton: boolean }) {
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() => {
    const savedIndex = loadUserPreferences().activeVideoIndex;
    return Number.isInteger(savedIndex) && savedIndex >= 0 && savedIndex < VIDEO_IDS.length
      ? savedIndex
      : 0;
  });
  const [top, setTop] = useState(() => Math.max(
    0,
    loadUserPreferences().learningVideosTop,
  ));
  const drag = useRef<{ startY: number; startTop: number; moved: boolean } | undefined>(
    undefined,
  );

  function changeVideo(direction: -1 | 1): void {
    const nextIndex = (activeIndex + direction + VIDEO_IDS.length) % VIDEO_IDS.length;
    setActiveIndex(nextIndex);
    updateUserPreferences({ activeVideoIndex: nextIndex });
  }

  return (
    <aside
      className="fixed right-0 z-50 flex items-start"
      style={{ top: `${top}px` }}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="learning-videos"
        onClick={() => {
          if (drag.current?.moved) {
            drag.current.moved = false;
            return;
          }
          setHasOpened(true);
          setIsOpen(open => !open);
        }}
        onPointerDown={event => {
          drag.current = {
            startY: event.clientY,
            startTop: top,
            moved: false,
          };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={event => {
          if (!drag.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
          const distance = event.clientY - drag.current.startY;
          drag.current.moved ||= Math.abs(distance) > 3;
          const buttonHeight = event.currentTarget.offsetHeight;
          const nextTop = Math.min(
            window.innerHeight - buttonHeight,
            Math.max(0, drag.current.startTop + distance),
          );
          setTop(nextTop);
        }}
        onPointerUp={event => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
          }
          updateUserPreferences({ learningVideosTop: top });
        }}
        onPointerCancel={() => updateUserPreferences({ learningVideosTop: top })}
        style={{ display: showButton ? undefined : "none", cursor: "ns-resize", touchAction: "none" }}
        className="select-none rounded-l border border-r-0 border-gray-300 bg-white px-2 py-2 text-xs text-gray-700 shadow-sm hover:bg-blue-50"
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
