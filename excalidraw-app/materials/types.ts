export type MaterialType =
  | "pdf"
  | "video"
  | "audio"
  | "html"
  | "image"
  | "file";

export interface MaterialItem {
  id: string;
  type: MaterialType;
  /** URL for link-based materials, or an object URL / API URL for uploaded files */
  source: string;
  title: string;
  /** fractional index string used for ordering; see fractionalIndex.ts */
  order: string;
  /** pdf/video/audio are always sync-capable; html depends on postMessage capability check */
  supportsSync: boolean;
}

export interface MaterialFeed {
  items: MaterialItem[];
  globalSyncEnabled: boolean;
}

export interface PerUserViewState {
  currentMaterialId: string | null;
  currentPage: number;
  currentTime: number;
  syncFollowing: boolean;
}

/** Live playback info for the currently open video/audio/html material. */
export interface MediaPlaybackState {
  time: number;
  playing: boolean;
  customState?: unknown;
}

/** A leader's broadcast position, as applied/relayed by a follower's viewer. */
export interface IncomingSyncState {
  materialId: string | null;
  page: number;
  time: number;
  playing: boolean;
  customState?: unknown;
}
