import { useCallback, useRef } from "react";

import type { ReactNode } from "react";

import { useAtom, useAtomValue, useSetAtom } from "../app-jotai";

import {
  isAddMaterialModalOpenAtom,
  isMaterialPanelOpenAtom,
  materialFeedAtom,
  materialPanelSizeAtom,
} from "./materialsAtoms";
import { MaterialPanel } from "./MaterialPanel";
import { AddMaterialModal } from "./AddMaterialModal";
import "./MaterialSplitLayout.scss";

const MIN_RATIO = 0.2;
const MAX_RATIO = 0.8;

interface MaterialSplitLayoutProps {
  children: ReactNode;
}

export const MaterialSplitLayout = ({ children }: MaterialSplitLayoutProps) => {
  const isPanelOpen = useAtomValue(isMaterialPanelOpenAtom);
  const feed = useAtomValue(materialFeedAtom);
  const [panelSize, setPanelSize] = useAtom(materialPanelSizeAtom);
  const setAddModalOpen = useSetAtom(isAddMaterialModalOpenAtom);
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const onPointerDown = useCallback(() => {
    draggingRef.current = true;
    const onMove = (e: PointerEvent) => {
      if (!draggingRef.current || !containerRef.current) {
        return;
      }
      const rect = containerRef.current.getBoundingClientRect();
      const ratioFromRight = (rect.right - e.clientX) / rect.width;
      setPanelSize(Math.min(MAX_RATIO, Math.max(MIN_RATIO, ratioFromRight)));
    };
    const onUp = () => {
      draggingRef.current = false;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }, [setPanelSize]);

  if (!isPanelOpen || feed.items.length === 0) {
    // Panel auto-hides when there's nothing to show yet; board takes the full width.
    return (
      <>
        {children}
        <button
          type="button"
          className="material-split-layout__open-trigger"
          onClick={() => setAddModalOpen(true)}
        >
          + Материал
        </button>
        <AddMaterialModal />
      </>
    );
  }

  return (
    <div ref={containerRef} className="material-split-layout">
      <div
        className="material-split-layout__board"
        style={{ flexBasis: `${(1 - panelSize) * 100}%` }}
      >
        {children}
      </div>
      <div
        className="material-split-layout__divider"
        onPointerDown={onPointerDown}
      />
      <div
        className="material-split-layout__panel"
        style={{ flexBasis: `${panelSize * 100}%` }}
      >
        <MaterialPanel />
      </div>
    </div>
  );
};
