import type { EdgeExtractionConfig, EdgeId } from 'syncbox-native';

export interface NormalizedEdgeZone {
  /** Global sequential index in transmitted zone stream (0..totalZones-1) */
  streamIndex: number;
  /** Which physical screen edge this zone belongs to */
  edge: EdgeId;
  /** 0-based index within this specific edge */
  edgeLocalIndex: number;
  /** Normalized coordinates [0..1] relative to full capture frame */
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface FrameDeltaAnalysis {
  hasChanges: boolean;
  changedIndices: number[];
  maxChannelDelta: number;
  changeRatio: number;
}

export type CalibrationPatternId =
  | 'edge_identify'
  | 'perimeter_spectrum'
  | 'chase_index'
  | 'neutral_white'
  | 'blackout';

function hsvToRgb(hDeg: number, s: number, v: number): RgbColor {
  const h = ((hDeg % 360) + 360) % 360;
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (h < 60) {
    r1 = c;
    g1 = x;
  } else if (h < 120) {
    r1 = x;
    g1 = c;
  } else if (h < 180) {
    g1 = c;
    b1 = x;
  } else if (h < 240) {
    g1 = x;
    b1 = c;
  } else if (h < 300) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }

  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}

/**
 * Module 3: Edge Data Extraction Engine
 *
 * Computes deterministic screen-edge sampling geometry, unpacks RGB zone streams,
 * evaluates inter-frame color deltas, and synthesizes hardware test frames.
 */
export class EdgeExtractionManager {
  computeNormalizedZones(config: EdgeExtractionConfig): NormalizedEdgeZone[] {
    const zones: NormalizedEdgeZone[] = [];
    let streamIndex = 0;

    const topDepth = config.top.enabled ? config.top.depthPercent / 100 : 0;
    const bottomDepth = config.bottom.enabled ? config.bottom.depthPercent / 100 : 0;
    const leftDepth = config.left.enabled ? config.left.depthPercent / 100 : 0;
    const rightDepth = config.right.enabled ? config.right.depthPercent / 100 : 0;

    const leftInset = config.left.enabled ? config.left.insetPercent / 100 : 0;
    const rightInset = config.right.enabled ? config.right.insetPercent / 100 : 0;
    const topInset = config.top.enabled ? config.top.insetPercent / 100 : 0;
    const bottomInset = config.bottom.enabled ? config.bottom.insetPercent / 100 : 0;

    for (const edgeId of config.edgeOrder) {
      const seg = config[edgeId];
      if (!seg.enabled || seg.ledCount <= 0) continue;

      const inset = seg.insetPercent / 100;
      const depth = seg.depthPercent / 100;
      const count = Math.max(1, Math.min(256, Math.round(seg.ledCount)));

      if (edgeId === 'top' || edgeId === 'bottom') {
        const startX = config.excludeCorners
          ? Math.max(inset, leftInset + leftDepth)
          : inset;
        const endX = config.excludeCorners
          ? Math.min(1 - inset, 1 - (rightInset + rightDepth))
          : 1 - inset;
        const spanX = Math.max(0.04, endX - startX);
        const stepX = spanX / count;
        const y = edgeId === 'top' ? inset : Math.max(0, 1 - inset - depth);

        for (let i = 0; i < count; i += 1) {
          const physicalIdx = seg.direction === 'normal' ? i : count - 1 - i;
          zones.push({
            streamIndex,
            edge: edgeId,
            edgeLocalIndex: i,
            x: startX + physicalIdx * stepX,
            y,
            width: stepX,
            height: depth,
          });
          streamIndex += 1;
        }
      } else {
        const startY = config.excludeCorners
          ? Math.max(inset, topInset + topDepth)
          : inset;
        const endY = config.excludeCorners
          ? Math.min(1 - inset, 1 - (bottomInset + bottomDepth))
          : 1 - inset;
        const spanY = Math.max(0.04, endY - startY);
        const stepY = spanY / count;
        const x = edgeId === 'left' ? inset : Math.max(0, 1 - inset - depth);

        for (let i = 0; i < count; i += 1) {
          const physicalIdx = seg.direction === 'normal' ? i : count - 1 - i;
          zones.push({
            streamIndex,
            edge: edgeId,
            edgeLocalIndex: i,
            x,
            y: startY + physicalIdx * stepY,
            width: depth,
            height: stepY,
          });
          streamIndex += 1;
        }
      }
    }

    return zones;
  }

  computeFrameDelta(
    previousRgbFlat: readonly number[] | null,
    currentRgbFlat: readonly number[],
    deltaThreshold: number
  ): FrameDeltaAnalysis {
    const zoneCount = Math.floor(currentRgbFlat.length / 3);
    if (zoneCount === 0) {
      return {
        hasChanges: false,
        changedIndices: [],
        maxChannelDelta: 0,
        changeRatio: 0,
      };
    }

    if (!previousRgbFlat || previousRgbFlat.length !== currentRgbFlat.length) {
      const allIndices = Array.from({ length: zoneCount }, (_, i) => i);
      return {
        hasChanges: true,
        changedIndices: allIndices,
        maxChannelDelta: 255,
        changeRatio: 1,
      };
    }

    const changedIndices: number[] = [];
    let maxChannelDelta = 0;

    for (let z = 0; z < zoneCount; z += 1) {
      const offset = z * 3;
      const dr = Math.abs((currentRgbFlat[offset] ?? 0) - (previousRgbFlat[offset] ?? 0));
      const dg = Math.abs((currentRgbFlat[offset + 1] ?? 0) - (previousRgbFlat[offset + 1] ?? 0));
      const db = Math.abs((currentRgbFlat[offset + 2] ?? 0) - (previousRgbFlat[offset + 2] ?? 0));
      const zoneMax = Math.max(dr, dg, db);
      if (zoneMax > maxChannelDelta) {
        maxChannelDelta = zoneMax;
      }
      if (zoneMax >= deltaThreshold) {
        changedIndices.push(z);
      }
    }

    return {
      hasChanges: changedIndices.length > 0,
      changedIndices,
      maxChannelDelta,
      changeRatio: changedIndices.length / zoneCount,
    };
  }

  sliceColorsByEdge(
    rgbFlat: readonly number[],
    counts: Record<EdgeId, number>,
    edgeOrder: readonly EdgeId[]
  ): Record<EdgeId, RgbColor[]> {
    const result: Record<EdgeId, RgbColor[]> = {
      top: [],
      right: [],
      bottom: [],
      left: [],
    };
    let cursor = 0;
    for (const edge of edgeOrder) {
      const count = counts[edge] ?? 0;
      const list: RgbColor[] = [];
      for (let i = 0; i < count; i += 1) {
        const base = (cursor + i) * 3;
        list.push({
          r: rgbFlat[base] ?? 0,
          g: rgbFlat[base + 1] ?? 0,
          b: rgbFlat[base + 2] ?? 0,
        });
      }
      result[edge] = list;
      cursor += count;
    }
    return result;
  }

  generateCalibrationFrame(
    pattern: CalibrationPatternId,
    config: EdgeExtractionConfig,
    phaseStep = 0
  ): {
    rgbFlat: number[];
    counts: Record<EdgeId, number>;
    edgeOrder: EdgeId[];
  } {
    const zones = this.computeNormalizedZones(config);
    const total = zones.length;
    const rgbFlat: number[] = new Array<number>(total * 3);
    const counts: Record<EdgeId, number> = {
      top: config.top.enabled ? config.top.ledCount : 0,
      right: config.right.enabled ? config.right.ledCount : 0,
      bottom: config.bottom.enabled ? config.bottom.ledCount : 0,
      left: config.left.enabled ? config.left.ledCount : 0,
    };

    const edgeSignature: Record<EdgeId, RgbColor> = {
      top: { r: 0, g: 229, b: 255 },    // Cyan
      right: { r: 168, g: 85, b: 247 }, // Violet
      bottom: { r: 245, g: 158, b: 11 }, // Amber
      left: { r: 16, g: 185, b: 129 },   // Emerald
    };

    for (let i = 0; i < total; i += 1) {
      const zone = zones[i]!;
      let color: RgbColor = { r: 0, g: 0, b: 0 };

      switch (pattern) {
        case 'edge_identify': {
          // First zone of each edge lights crisp white so the user can verify scan direction!
          if (zone.edgeLocalIndex === 0) {
            color = { r: 255, g: 255, b: 255 };
          } else {
            color = edgeSignature[zone.edge];
          }
          break;
        }
        case 'perimeter_spectrum': {
          const hue = ((i / Math.max(1, total)) * 360 + phaseStep * 12) % 360;
          color = hsvToRgb(hue, 0.92, 1.0);
          break;
        }
        case 'chase_index': {
          const activeIndex = total > 0 ? Math.abs(phaseStep) % total : 0;
          const dist = Math.min(
            Math.abs(i - activeIndex),
            total - Math.abs(i - activeIndex)
          );
          if (dist === 0) {
            color = { r: 0, g: 229, b: 255 };
          } else if (dist === 1) {
            color = { r: 0, g: 95, b: 120 };
          } else if (dist === 2) {
            color = { r: 0, g: 30, b: 45 };
          } else {
            color = { r: 0, g: 0, b: 0 };
          }
          break;
        }
        case 'neutral_white':
          color = { r: 255, g: 244, b: 229 };
          break;
        case 'blackout':
          color = { r: 0, g: 0, b: 0 };
          break;
      }

      const offset = i * 3;
      rgbFlat[offset] = color.r;
      rgbFlat[offset + 1] = color.g;
      rgbFlat[offset + 2] = color.b;
    }

    return {
      rgbFlat,
      counts,
      edgeOrder: [...config.edgeOrder],
    };
  }
}

export const edgeExtractionManager = new EdgeExtractionManager();
