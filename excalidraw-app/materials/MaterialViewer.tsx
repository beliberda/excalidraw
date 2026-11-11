import { HtmlMaterialViewer } from "./HtmlMaterialViewer";
import {
  AudioMaterialViewer,
  VideoMaterialViewer,
} from "./MediaMaterialViewer";

import type { MaterialItem } from "./types";

interface MaterialViewerProps {
  item: MaterialItem;
}

// Reuses the same sandbox restrictions as the board's embeddable iframe
// (packages/excalidraw/components/App.tsx) for html/generic link materials.
const IFRAME_SANDBOX =
  "allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-presentation allow-downloads";

export const MaterialViewer = ({ item }: MaterialViewerProps) => {
  switch (item.type) {
    case "pdf":
      return (
        <iframe
          key={item.id}
          className="material-viewer__frame"
          src={item.source}
          title={item.title}
          referrerPolicy="no-referrer-when-downgrade"
        />
      );
    case "video":
      return <VideoMaterialViewer item={item} />;
    case "audio":
      return <AudioMaterialViewer item={item} />;
    case "image":
      return (
        <img
          key={item.id}
          className="material-viewer__media"
          src={item.source}
          alt={item.title}
        />
      );
    case "html":
      return <HtmlMaterialViewer item={item} sandbox={IFRAME_SANDBOX} />;
    case "file":
    default:
      return (
        <div className="material-viewer__file">
          <a href={item.source} target="_blank" rel="noopener noreferrer">
            {item.title}
          </a>
        </div>
      );
  }
};
