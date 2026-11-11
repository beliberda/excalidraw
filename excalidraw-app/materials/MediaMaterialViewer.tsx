import { useEffect, useRef } from "react";

import { useAtom, useAtomValue } from "../app-jotai";

import {
  incomingSyncStateAtom,
  localPlaybackStateAtom,
  materialFeedAtom,
  perUserViewStateAtom,
} from "./materialsAtoms";

import type { MaterialItem } from "./types";

// Hard seek if drift exceeds this; otherwise let playback continue
// uncorrected to avoid visible jumping on every heartbeat.
const DRIFT_SEEK_THRESHOLD_S = 0.75;

function useMediaSync(item: MaterialItem) {
  const ref = useRef<HTMLMediaElement>(null);
  const [, setPlayback] = useAtom(localPlaybackStateAtom);
  const feed = useAtomValue(materialFeedAtom);
  const view = useAtomValue(perUserViewStateAtom);
  const incoming = useAtomValue(incomingSyncStateAtom);

  const isFollowing = feed.globalSyncEnabled && view.syncFollowing;

  useEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    const report = () =>
      setPlayback({ time: el.currentTime, playing: !el.paused });
    el.addEventListener("timeupdate", report);
    el.addEventListener("play", report);
    el.addEventListener("pause", report);
    return () => {
      el.removeEventListener("timeupdate", report);
      el.removeEventListener("play", report);
      el.removeEventListener("pause", report);
    };
  }, [item.id, setPlayback]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !isFollowing || !incoming || incoming.materialId !== item.id) {
      return;
    }
    if (Math.abs(el.currentTime - incoming.time) > DRIFT_SEEK_THRESHOLD_S) {
      el.currentTime = incoming.time;
    }
    if (incoming.playing && el.paused) {
      el.play().catch(() => {});
    } else if (!incoming.playing && !el.paused) {
      el.pause();
    }
  }, [incoming, isFollowing, item.id]);

  return { ref, isFollowing };
}

interface MediaMaterialViewerProps {
  item: MaterialItem;
}

export const VideoMaterialViewer = ({ item }: MediaMaterialViewerProps) => {
  const { ref, isFollowing } = useMediaSync(item);
  return (
    <video
      ref={ref as React.RefObject<HTMLVideoElement>}
      key={item.id}
      className="material-viewer__media"
      src={item.source}
      controls={!isFollowing}
    />
  );
};

export const AudioMaterialViewer = ({ item }: MediaMaterialViewerProps) => {
  const { ref, isFollowing } = useMediaSync(item);
  return (
    <audio
      ref={ref as React.RefObject<HTMLAudioElement>}
      key={item.id}
      className="material-viewer__media"
      src={item.source}
      controls={!isFollowing}
    />
  );
};
