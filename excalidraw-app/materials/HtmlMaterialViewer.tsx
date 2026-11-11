import { useEffect, useRef } from "react";

import { useAtom, useAtomValue, useSetAtom } from "../app-jotai";

import {
  incomingSyncStateAtom,
  localPlaybackStateAtom,
  materialFeedAtom,
  perUserViewStateAtom,
} from "./materialsAtoms";
import {
  broadcastHtmlCapability,
  materialsSocketAtom,
} from "./materialsRealtime";

import type { MaterialItem } from "./types";

const PING_TIMEOUT_MS = 1500;
const MESSAGE_PREFIX = "blabla:material:";

interface HtmlMaterialViewerProps {
  item: MaterialItem;
  sandbox: string;
}

// Capability detection + sync forwarding for html materials, per the
// postMessage ping/pong contract in docs/material-split-screen-plan.md §6.
export const HtmlMaterialViewer = ({
  item,
  sandbox,
}: HtmlMaterialViewerProps) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const setFeed = useSetAtom(materialFeedAtom);
  const feed = useAtomValue(materialFeedAtom);
  const view = useAtomValue(perUserViewStateAtom);
  const conn = useAtomValue(materialsSocketAtom);
  const [, setPlayback] = useAtom(localPlaybackStateAtom);
  const incoming = useAtomValue(incomingSyncStateAtom);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) {
      return;
    }

    let settled = false;
    const reportCapability = (supportsSync: boolean) => {
      if (settled) {
        return;
      }
      settled = true;
      setFeed((f) => ({
        ...f,
        items: f.items.map((i) =>
          i.id === item.id ? { ...i, supportsSync } : i,
        ),
      }));
      if (conn) {
        broadcastHtmlCapability(conn.roomId, item.id, supportsSync);
      }
    };

    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframe.contentWindow) {
        return;
      }
      if (event.data?.type === `${MESSAGE_PREFIX}pong`) {
        reportCapability(true);
      } else if (event.data?.type === `${MESSAGE_PREFIX}state`) {
        // Leader side: relay the page's own reported state into the heartbeat.
        setPlayback((p) => ({ ...p, customState: event.data.payload }));
      }
    };
    window.addEventListener("message", onMessage);

    const timeout = window.setTimeout(
      () => reportCapability(false),
      PING_TIMEOUT_MS,
    );

    const onLoad = () => {
      iframe.contentWindow?.postMessage({ type: `${MESSAGE_PREFIX}ping` }, "*");
    };
    iframe.addEventListener("load", onLoad);

    return () => {
      window.removeEventListener("message", onMessage);
      window.clearTimeout(timeout);
      iframe.removeEventListener("load", onLoad);
    };
    // Re-run capability check whenever the embedded source changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id, item.source]);

  // Follower: forward the leader's broadcast custom-state to the embed via
  // the same postMessage contract, once it has confirmed it supports sync.
  useEffect(() => {
    const iframe = iframeRef.current;
    const isFollowing =
      feed.globalSyncEnabled && view.syncFollowing && item.supportsSync;
    if (
      !iframe ||
      !isFollowing ||
      !incoming ||
      incoming.materialId !== item.id ||
      incoming.customState === undefined
    ) {
      return;
    }
    iframe.contentWindow?.postMessage(
      { type: `${MESSAGE_PREFIX}sync`, payload: incoming.customState },
      "*",
    );
  }, [
    feed.globalSyncEnabled,
    view.syncFollowing,
    incoming,
    item.id,
    item.supportsSync,
  ]);

  return (
    <>
      <iframe
        ref={iframeRef}
        key={item.id}
        className="material-viewer__frame"
        src={item.source}
        title={item.title}
        sandbox={sandbox}
        referrerPolicy="no-referrer-when-downgrade"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      />
      {feed.globalSyncEnabled && !item.supportsSync && (
        <div className="material-viewer__sync-unsupported-banner">
          Этот материал не поддерживает синхронный просмотр
        </div>
      )}
    </>
  );
};
