import { useState } from "react";

import { useAtom, useAtomValue, useSetAtom } from "../app-jotai";

import {
  currentMaterialAtom,
  isAddMaterialModalOpenAtom,
  materialFeedAtom,
  perUserViewStateAtom,
} from "./materialsAtoms";
import { generateOrderKey } from "./fractionalIndex";
import { MaterialViewer } from "./MaterialViewer";
import { AddMaterialModal } from "./AddMaterialModal";

export const MaterialPanel = () => {
  const [feed, setFeed] = useAtom(materialFeedAtom);
  const [view, setView] = useAtom(perUserViewStateAtom);
  const current = useAtomValue(currentMaterialAtom);
  const setAddModalOpen = useSetAtom(isAddMaterialModalOpenAtom);
  const [jumpValue, setJumpValue] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);

  const items = feed.items;
  const currentIndex = items.findIndex(
    (item) => item.id === view.currentMaterialId,
  );

  const selectIndex = (index: number) => {
    const clamped = Math.max(0, Math.min(items.length - 1, index));
    const item = items[clamped];
    if (item) {
      setView((v) => ({
        ...v,
        currentMaterialId: item.id,
        currentPage: 1,
        currentTime: 0,
      }));
    }
  };

  const handleJump = () => {
    const n = parseInt(jumpValue, 10);
    if (!Number.isNaN(n) && n >= 1 && n <= items.length) {
      selectIndex(n - 1);
    }
    setJumpValue("");
  };

  const handleReorder = (overId: string) => {
    if (!dragId || dragId === overId) {
      return;
    }
    setFeed((f) => {
      const dragged = f.items.find((i) => i.id === dragId);
      if (!dragged) {
        return f;
      }
      const rest = f.items.filter((i) => i.id !== dragId);
      const overIndex = rest.findIndex((i) => i.id === overId);
      const before = rest[overIndex - 1]?.order;
      const after = rest[overIndex]?.order;
      const order = generateOrderKey(before, after);
      const next = [...rest];
      next.splice(overIndex, 0, { ...dragged, order });
      return {
        ...f,
        items: next.sort((a, b) =>
          a.order < b.order ? -1 : a.order > b.order ? 1 : 0,
        ),
      };
    });
  };

  return (
    <div className="material-panel">
      <div className="material-panel__toolbar">
        <button type="button" onClick={() => setAddModalOpen(true)}>
          + Добавить материал
        </button>
        {feed.globalSyncEnabled && (
          <span className="material-panel__sync-badge">Синхронизировано</span>
        )}
      </div>

      {items.length === 0 ? (
        <div className="material-panel__empty">Материалы не добавлены</div>
      ) : (
        <>
          <div className="material-panel__nav">
            <button
              type="button"
              disabled={currentIndex <= 0}
              onClick={() => selectIndex(currentIndex - 1)}
            >
              ←
            </button>
            <span className="material-panel__position">
              {current
                ? `${current.title} — ${currentIndex + 1} из ${items.length}`
                : `— / ${items.length}`}
              {current && !current.supportsSync && (
                <span
                  className="material-panel__sync-indicator material-panel__sync-indicator--unsupported"
                  title="Синхронизированный просмотр не поддерживается"
                >
                  ●
                </span>
              )}
              {current && current.supportsSync && (
                <span
                  className="material-panel__sync-indicator material-panel__sync-indicator--supported"
                  title="Поддерживает синхронизированный просмотр"
                >
                  ●
                </span>
              )}
            </span>
            <button
              type="button"
              disabled={currentIndex >= items.length - 1}
              onClick={() => selectIndex(currentIndex + 1)}
            >
              →
            </button>
            <input
              className="material-panel__jump-input"
              type="number"
              min={1}
              max={items.length}
              placeholder="№"
              value={jumpValue}
              onChange={(e) => setJumpValue(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleJump()}
              disabled={feed.globalSyncEnabled && view.syncFollowing}
            />
            <button
              type="button"
              onClick={handleJump}
              disabled={feed.globalSyncEnabled && view.syncFollowing}
            >
              Перейти
            </button>
          </div>

          <ul className="material-panel__feed">
            {items.map((item, index) => (
              <li
                key={item.id}
                draggable
                onDragStart={() => setDragId(item.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleReorder(item.id)}
                className={`material-panel__feed-item${
                  item.id === view.currentMaterialId
                    ? " material-panel__feed-item--active"
                    : ""
                }`}
                onClick={() => selectIndex(index)}
              >
                <span
                  className={`material-panel__sync-indicator${
                    item.supportsSync
                      ? " material-panel__sync-indicator--supported"
                      : " material-panel__sync-indicator--unsupported"
                  }`}
                  title={
                    item.supportsSync
                      ? "Поддерживает синхронизацию"
                      : "Не поддерживает синхронизацию"
                  }
                >
                  ●
                </span>
                <span className="material-panel__feed-item-title">
                  {item.title}
                </span>
                <span className="material-panel__feed-item-type">
                  {item.type}
                </span>
              </li>
            ))}
          </ul>

          <div className="material-panel__viewer">
            {current && <MaterialViewer item={current} />}
          </div>
        </>
      )}

      <AddMaterialModal />
    </div>
  );
};
