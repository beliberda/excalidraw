import { appJotaiStore, atom } from "../app-jotai";

import {
  incomingSyncStateAtom,
  materialFeedAtom,
  perUserViewStateAtom,
} from "./materialsAtoms";

import type { Socket } from "socket.io-client";
import type { MaterialFeed, MaterialItem } from "./types";

// Separate event namespace reusing the board's existing collab socket —
// no second transport, no encryption (unlike scene sync): material feed
// data isn't sensitive drawing content and benefits from being easy to
// extend without touching the encrypted SocketUpdateDataSource protocol.
const EVENTS = {
  ADD: "material:add",
  REMOVE: "material:remove",
  REORDER: "material:reorder",
  GLOBAL_TOGGLE: "sync:globalToggle",
  LEADER_STATE: "sync:leaderState",
  HTML_CAPABILITY: "material:htmlCapability",
} as const;

interface LeaderStatePayload {
  materialId: string | null;
  page: number;
  time: number;
  playing: boolean;
  customState?: unknown;
}

/** Holds the active collab socket + roomId while collaborating, set by Collab.tsx. */
export const materialsSocketAtom = atom<{
  socket: Socket;
  roomId: string;
} | null>(null);

let attachedSocket: Socket | null = null;

export function attachMaterialsRealtime(socket: Socket, roomId: string) {
  if (attachedSocket === socket) {
    return;
  }
  detachMaterialsRealtime();
  attachedSocket = socket;

  socket.on(EVENTS.ADD, (item: MaterialItem) => {
    appJotaiStore.set(materialFeedAtom, (feed) => ({
      ...feed,
      items: feed.items.some((i) => i.id === item.id)
        ? feed.items
        : [...feed.items, item].sort((a, b) =>
            a.order < b.order ? -1 : a.order > b.order ? 1 : 0,
          ),
    }));
  });

  socket.on(EVENTS.REMOVE, (materialId: string) => {
    appJotaiStore.set(materialFeedAtom, (feed) => ({
      ...feed,
      items: feed.items.filter((i) => i.id !== materialId),
    }));
  });

  socket.on(EVENTS.REORDER, (items: MaterialItem[]) => {
    appJotaiStore.set(materialFeedAtom, (feed) => ({ ...feed, items }));
  });

  socket.on(EVENTS.GLOBAL_TOGGLE, (enabled: boolean) => {
    appJotaiStore.set(materialFeedAtom, (feed) => ({
      ...feed,
      globalSyncEnabled: enabled,
    }));
    if (enabled) {
      // Re-entering sync mode: start out following until the user manually opts out.
      appJotaiStore.set(perUserViewStateAtom, (v) => ({
        ...v,
        syncFollowing: true,
      }));
    }
  });

  socket.on(EVENTS.LEADER_STATE, (state: LeaderStatePayload) => {
    const feed = appJotaiStore.get(materialFeedAtom);
    const view = appJotaiStore.get(perUserViewStateAtom);
    if (!feed.globalSyncEnabled || !view.syncFollowing) {
      return;
    }
    const item = feed.items.find((i) => i.id === state.materialId);
    if (item && !item.supportsSync) {
      return;
    }
    appJotaiStore.set(perUserViewStateAtom, (v) => ({
      ...v,
      currentMaterialId: state.materialId,
      currentPage: state.page,
      currentTime: state.time,
    }));
    appJotaiStore.set(incomingSyncStateAtom, {
      materialId: state.materialId,
      page: state.page,
      time: state.time,
      playing: state.playing,
      customState: state.customState,
    });
  });

  socket.on(
    EVENTS.HTML_CAPABILITY,
    ({
      materialId,
      supportsSync,
    }: {
      materialId: string;
      supportsSync: boolean;
    }) => {
      appJotaiStore.set(materialFeedAtom, (feed) => ({
        ...feed,
        items: feed.items.map((i) =>
          i.id === materialId ? { ...i, supportsSync } : i,
        ),
      }));
    },
  );
}

export function detachMaterialsRealtime() {
  attachedSocket?.removeAllListeners(EVENTS.ADD);
  attachedSocket?.removeAllListeners(EVENTS.REMOVE);
  attachedSocket?.removeAllListeners(EVENTS.REORDER);
  attachedSocket?.removeAllListeners(EVENTS.GLOBAL_TOGGLE);
  attachedSocket?.removeAllListeners(EVENTS.LEADER_STATE);
  attachedSocket?.removeAllListeners(EVENTS.HTML_CAPABILITY);
  attachedSocket = null;
}

function emit(event: string, roomId: string, payload: unknown) {
  const conn = appJotaiStore.get(materialsSocketAtom);
  if (conn && conn.socket.connected && conn.roomId === roomId) {
    conn.socket.emit(event, roomId, payload);
  }
}

export function broadcastMaterialAdd(roomId: string, item: MaterialItem) {
  emit(EVENTS.ADD, roomId, item);
}

export function broadcastMaterialRemove(roomId: string, materialId: string) {
  emit(EVENTS.REMOVE, roomId, materialId);
}

export function broadcastMaterialReorder(
  roomId: string,
  items: MaterialFeed["items"],
) {
  emit(EVENTS.REORDER, roomId, items);
}

export function broadcastGlobalSyncToggle(roomId: string, enabled: boolean) {
  emit(EVENTS.GLOBAL_TOGGLE, roomId, enabled);
}

export function broadcastLeaderState(
  roomId: string,
  state: LeaderStatePayload,
) {
  emit(EVENTS.LEADER_STATE, roomId, state);
}

export function broadcastHtmlCapability(
  roomId: string,
  materialId: string,
  supportsSync: boolean,
) {
  emit(EVENTS.HTML_CAPABILITY, roomId, { materialId, supportsSync });
}
