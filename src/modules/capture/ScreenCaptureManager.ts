import {
  SyncBoxNative,
  type CaptureConfig,
  type CaptureStateEvent,
} from 'syncbox-native';
import { mapCaughtException } from '@/core/errors/SyncBoxError';

/**
 * Module 1: Screen Capture Engine (TypeScript Controller)
 *
 * Delegates frame acquisition to the Kotlin MediaProjection ForegroundService
 * (`com.syncbox.native.capture.ScreenCaptureService` + `ScreenCaptureEngine`)
 * and manages configuration synchronization across lifecycle changes.
 */
export class ScreenCaptureManager {
  async requestAndStart(config: CaptureConfig): Promise<CaptureStateEvent> {
    try {
      return await SyncBoxNative.requestAndStartCaptureAsync(config);
    } catch (err) {
      throw mapCaughtException(err, 'capture', 'CAPTURE_PERMISSION_DENIED');
    }
  }

  async stop(): Promise<void> {
    try {
      await SyncBoxNative.stopCaptureAsync();
    } catch (err) {
      throw mapCaughtException(err, 'capture');
    }
  }

  async applyConfig(config: CaptureConfig): Promise<void> {
    try {
      await SyncBoxNative.updateCaptureConfigAsync(config);
    } catch (err) {
      throw mapCaughtException(err, 'capture');
    }
  }

  async setUiPreviewRate(enabled: boolean, hz: number): Promise<void> {
    await SyncBoxNative.setUiPreviewEnabledAsync(enabled, hz);
  }
}

export const screenCaptureManager = new ScreenCaptureManager();
