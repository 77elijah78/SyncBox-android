import {
  SyncBoxNative,
  type EdgePreviewEvent,
  type TransmissionConfig,
} from 'syncbox-native';
import { mapCaughtException } from '@/core/errors/SyncBoxError';
import { protocolAdapterRegistry } from './ProtocolAdapter';

/**
 * Module 7: Real-Time Data Transmission Engine
 *
 * Coordinates native real-time packet scheduling in Kotlin (`NativeTransmissionEngine`)
 * and supports optional TypeScript custom protocol passthrough (`js_passthrough`)
 * for rapid firmware framing experimentation without memory buildup.
 */
export class TransmissionEngine {
  private jsPassthroughInFlight = false;

  async configure(config: TransmissionConfig): Promise<void> {
    try {
      await SyncBoxNative.configureTransmissionAsync(config);
    } catch (err) {
      throw mapCaughtException(err, 'transmission', 'TRANSMISSION_FAILURE');
    }
  }

  async start(config: TransmissionConfig): Promise<void> {
    try {
      await SyncBoxNative.startTransmissionAsync(config);
    } catch (err) {
      throw mapCaughtException(err, 'transmission', 'TRANSMISSION_FAILURE');
    }
  }

  async stop(): Promise<void> {
    try {
      await SyncBoxNative.stopTransmissionAsync();
    } catch (err) {
      throw mapCaughtException(err, 'transmission');
    }
  }

  async sendCalibrationFrame(rgbFlat: number[], config: TransmissionConfig): Promise<boolean> {
    try {
      if (config.protocol.mode === 'js_passthrough') {
        const adapter = protocolAdapterRegistry.resolveAdapter(config.protocol);
        const packet = adapter.encodeFullFrame({
          sequence: Date.now() & 0xff,
          zoneCount: Math.floor(rgbFlat.length / 3),
          rgbFlat,
        });
        return await SyncBoxNative.sendRawPacketAsync(Array.from(packet));
      }
      return await SyncBoxNative.sendTestFrameAsync(rgbFlat, config);
    } catch (err) {
      throw mapCaughtException(err, 'transmission', 'TRANSMISSION_FAILURE');
    }
  }

  /**
   * Used only when `config.protocol.mode === 'js_passthrough'`.
   * Drops overlapping frames if a previous async bridge write is still pending
   * so JS memory never accumulates a backlog.
   */
  handleJsPassthroughPreview(event: EdgePreviewEvent, config: TransmissionConfig): void {
    if (config.protocol.mode !== 'js_passthrough') return;
    if (this.jsPassthroughInFlight) return;

    const adapter = protocolAdapterRegistry.resolveAdapter(config.protocol);
    const encoded = adapter.encodeFullFrame({
      sequence: event.frameSequence,
      zoneCount: Math.floor(event.rgbFlat.length / 3),
      rgbFlat: event.rgbFlat,
    });

    this.jsPassthroughInFlight = true;
    SyncBoxNative.sendRawPacketAsync(Array.from(encoded))
      .catch(() => {})
      .finally(() => {
        this.jsPassthroughInFlight = false;
      });
  }
}

export const transmissionEngine = new TransmissionEngine();
