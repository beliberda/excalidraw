import { useCallback, useRef, useState } from "react";

import type { ReactNode, PointerEvent as ReactPointerEvent } from "react";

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
  const [isDragging, setIsDragging] = useState(false);

  // Pointer capture keeps move/up events on the divider even over the panel's
  // iframe; Firefox otherwise loses pointerup there and the drag gets stuck.
  const onPointerDown = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) {
      return;
    }
    // Prevents Firefox native drag/selection from cancelling the gesture.
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    // drop any selection made before the drag; the --dragging class (applied
    // on next render) keeps new ones from starting
    window.getSelection()?.removeAllRanges();
    setIsDragging(true);
  }, []);

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
        return;
      }
      if (!containerRef.current) {
        return;
      }
      const rect = containerRef.current.getBoundingClientRect();
      const ratioFromRight = (rect.right - e.clientX) / rect.width;
      setPanelSize(Math.min(MAX_RATIO, Math.max(MIN_RATIO, ratioFromRight)));
    },
    [setPanelSize],
  );

  const endDrag = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
  }, []);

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
    <div
      ref={containerRef}
      className={`material-split-layout${
        isDragging ? " material-split-layout--dragging" : ""
      }`}
    >
      <div
        className="material-split-layout__board"
        style={{ flexBasis: `${(1 - panelSize) * 100}%` }}
      >
        {children}
      </div>
      <div
        className="material-split-layout__divider"
        onPointerDown={onPointerDown}
        onMouseDown={(e) => e.preventDefault()}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={() => setIsDragging(false)}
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
