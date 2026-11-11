import { useState } from "react";
import { Dialog } from "@excalidraw/excalidraw/components/Dialog";

import { useAtom, useAtomValue, useSetAtom } from "../app-jotai";

import {
  isAddMaterialModalOpenAtom,
  isMaterialPanelOpenAtom,
  materialFeedAtom,
  perUserViewStateAtom,
} from "./materialsAtoms";
import { generateOrderKey } from "./fractionalIndex";
import { broadcastMaterialAdd, materialsSocketAtom } from "./materialsRealtime";

import type { MaterialItem, MaterialType } from "./types";

const TYPE_OPTIONS: { value: MaterialType; label: string }[] = [
  { value: "html", label: "HTML / Website" },
  { value: "pdf", label: "PDF" },
  { value: "video", label: "Video" },
  { value: "audio", label: "Audio" },
  { value: "image", label: "Image" },
  { value: "file", label: "File" },
];

export const AddMaterialModal = () => {
  const [isOpen, setIsOpen] = useAtom(isAddMaterialModalOpenAtom);
  const setFeed = useSetAtom(materialFeedAtom);
  const setPanelOpen = useSetAtom(isMaterialPanelOpenAtom);
  const setView = useSetAtom(perUserViewStateAtom);
  const conn = useAtomValue(materialsSocketAtom);
  const [type, setType] = useState<MaterialType>("html");
  const [source, setSource] = useState("");
  const [title, setTitle] = useState("");

  if (!isOpen) {
    return null;
  }

  const close = () => {
    setIsOpen(false);
    setSource("");
    setTitle("");
    setType("html");
  };

  const handleAdd = () => {
    if (!source.trim()) {
      return;
    }
    const id = `material-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}`;
    let created: MaterialItem | null = null;
    setFeed((feed) => {
      const lastOrder = feed.items[feed.items.length - 1]?.order;
      const order = generateOrderKey(lastOrder, undefined);
      created = {
        id,
        type,
        source: source.trim(),
        title: title.trim() || source.trim(),
        order,
        // pdf/video/audio always support sync; html capability is
        // determined asynchronously via postMessage ping/pong once opened.
        supportsSync: type !== "html",
      };
      return { ...feed, items: [...feed.items, created] };
    });
    if (conn && created) {
      broadcastMaterialAdd(conn.roomId, created);
    }
    setView((v) => (v.currentMaterialId ? v : { ...v, currentMaterialId: id }));
    setPanelOpen(true);
    close();
  };

  return (
    <Dialog onCloseRequest={close} title="Добавить материал" size="small">
      <div className="add-material-modal">
        <label className="add-material-modal__field">
          <span>Тип</span>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as MaterialType)}
          >
            {TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
        <label className="add-material-modal__field">
          <span>Ссылка / URL</span>
          <input
            type="text"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder="https://..."
          />
        </label>
        <label className="add-material-modal__field">
          <span>Название (необязательно)</span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <div className="add-material-modal__actions">
          <button type="button" onClick={close}>
            Отмена
          </button>
          <button
            type="button"
            className="add-material-modal__primary"
            onClick={handleAdd}
          >
            Добавить
          </button>
        </div>
      </div>
    </Dialog>
  );
};
