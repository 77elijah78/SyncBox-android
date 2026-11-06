import type {
  CaptureResolutionPreset,
  ImageProcessingConfig,
  SamplingDensity,
} from 'syncbox-native';
import { RESOLUTION_DIMENSIONS } from '@/modules/settings/defaultSettings';

export interface ScaledCaptureDimensions {
  width: number;
  height: number;
  scaleFactor: number;
}

/**
 * Module 2: Image Processing Engine (Configuration, Scaling & LUT Utilities)
 *
 * Computes VirtualDisplay target dimensions that preserve physical display
 * aspect ratio (in both portrait and landscape) without allocating full-screen
 * 1440p/1080p framebuffers, and provides exact gamma/smoothing LUT math
 * matching `com.syncbox.native.processing.ImageProcessingEngine`.
 */
export class ImageProcessingManager {
  computeScaledCaptureSize(
    displayWidthPx: number,
    displayHeightPx: number,
    preset: CaptureResolutionPreset
  ): ScaledCaptureDimensions {
    const safeW = Math.max(160, Math.round(displayWidthPx));
    const safeH = Math.max(160, Math.round(displayHeightPx));
    const targetShortSide = RESOLUTION_DIMENSIONS[preset].shortSide;
    const currentShortSide = Math.min(safeW, safeH);
    const scaleFactor = Math.min(1, targetShortSide / currentShortSide);

    // Align dimensions to multiples of 8 pixels for Android hardware GraphicBuffer stride efficiency
    const alignedW = Math.max(64, Math.round((safeW * scaleFactor) / 8) * 8);
    const alignedH = Math.max(64, Math.round((safeH * scaleFactor) / 8) * 8);

    return {
      width: alignedW,
      height: alignedH,
      scaleFactor,
    };
  }

  resolveSamplingStride(density: SamplingDensity, customStride: number): number {
    switch (density) {
      case 'high':
        return 1;
      case 'medium':
        return 3;
      case 'low':
        return 6;
      case 'custom':
        return Math.max(1, Math.min(16, Math.round(customStride)));
    }
  }

  buildGammaLut(config: Pick<ImageProcessingConfig, 'gamma' | 'brightness' | 'blackThreshold'>): Uint8Array {
    const lut = new Uint8Array(256);
    const gamma = Math.max(1.0, Math.min(3.2, config.gamma));
    const brightness = Math.max(0.05, Math.min(1.0, config.brightness));
    const blackCutoff = Math.max(0, Math.min(40, config.blackThreshold));

    for (let i = 0; i < 256; i += 1) {
      if (i <= blackCutoff) {
        lut[i] = 0;
      } else {
        const normalized = i / 255;
        const corrected = Math.pow(normalized, gamma) * brightness * 255;
        lut[i] = Math.max(0, Math.min(255, Math.round(corrected)));
      }
    }
    return lut;
  }
}

export const imageProcessingManager = new ImageProcessingManager();
