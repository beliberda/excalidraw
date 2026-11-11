import { atom } from "../app-jotai";

import type { MaterialFeed, MaterialItem, PerUserViewState } from "./types";

export const materialFeedAtom = atom<MaterialFeed>({
  items: [],
  globalSyncEnabled: false,
});

export const perUserViewStateAtom = atom<PerUserViewState>({
  currentMaterialId: null,
  currentPage: 1,
  currentTime: 0,
  syncFollowing: true,
});

export const isMaterialPanelOpenAtom = atom<boolean>(false);

// Panel width as a fraction of the available split width (0.2-0.8).
export const materialPanelSizeAtom = atom<number>(0.4);

export const isAddMaterialModalOpenAtom = atom<boolean>(false);

export const currentMaterialAtom = atom<MaterialItem | null>((get) => {
  const feed = get(materialFeedAtom);
  const view = get(perUserViewStateAtom);
  return feed.items.find((item) => item.id === view.currentMaterialId) ?? null;
});
