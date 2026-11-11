import { atom } from "../app-jotai";

import type {
  IncomingSyncState,
  MaterialFeed,
  MaterialItem,
  MediaPlaybackState,
  PerUserViewState,
} from "./types";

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

// Reported by the currently open video/audio/html viewer when this client is
// leading sync, so the leader heartbeat (in MaterialPanel) can broadcast it.
export const localPlaybackStateAtom = atom<MediaPlaybackState>({
  time: 0,
  playing: false,
});

// Applied to the open viewer by a follower when it receives sync:leaderState.
export const incomingSyncStateAtom = atom<IncomingSyncState | null>(null);

// true only for the client that created the room (set by Collab.tsx); only
// the organizer may toggle global sync.
export const isRoomOwnerAtom = atom<boolean>(true);
