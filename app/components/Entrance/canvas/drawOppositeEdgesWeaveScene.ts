import { drawWeaveScene, type TrackSpec } from "./drawBurstWeaveScene";
import type { DustOrder } from "./titleDust";
import { composeTrackText, type WeaveTextConfig } from "./weaveText";

// An odd number of tracks places one line exactly on each centre axis.
function centredPositions(size: number, spacing: number) {
  const minimumCount = Math.max(3, Math.ceil(size / spacing));
  const count = minimumCount % 2 === 0 ? minimumCount + 1 : minimumCount;
  return Array.from({ length: count }, (_, index) => (index + 0.5) / count);
}

function buildTracks(width: number, height: number, textConfig: WeaveTextConfig): TrackSpec[] {
  const columns = centredPositions(width, 96);
  const rows = centredPositions(height, 72);
  const tracks: TrackSpec[] = [];

  // Adjacent rows and columns enter from opposite sides.
  const count = Math.max(columns.length, rows.length);
  for (let index = 0; index < count; index++) {
    if (index < rows.length) {
      const position = rows[index];
      tracks.push({
        from: { side: index % 2 === 0 ? "left" : "right", position },
        to: { side: index % 2 === 0 ? "right" : "left", position },
        text: composeTrackText(textConfig, index),
      });
    }
    if (index < columns.length) {
      const position = columns[index];
      tracks.push({
        from: { side: index % 2 === 0 ? "bottom" : "top", position },
        to: { side: index % 2 === 0 ? "top" : "bottom", position },
        text: composeTrackText(textConfig, index + 2),
      });
    }
  }
  return tracks;
}

export function drawOppositeEdgesWeaveScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  progress: number,
  textConfig: WeaveTextConfig,
  dustProgress = 0,
  dustOrder: DustOrder = "simultaneous",
) {
  drawWeaveScene(ctx, width, height, progress, buildTracks(width, height, textConfig), true, dustProgress, dustOrder);
}
