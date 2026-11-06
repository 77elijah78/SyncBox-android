import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type {
  CaptureConfig,
  EdgeExtractionConfig,
  EdgeId,
  EdgeSegmentConfig,
  ImageProcessingConfig,
  NativeProtocolAdapterConfig,
  TransmissionConfig,
  TransportType,
  UsbSerialParams,
  WifiConnectionParams,
} from 'syncbox-native';
import { NativeKeyValueStorage } from '@/core/storage/NativeKeyValueStorage';
import { clampNumber } from '@/core/validation/networkValidation';
import {
  DEFAULT_SYNCBOX_SETTINGS,
  type PerformanceSettings,
  type SyncBoxSettingsState,
  type ThemePreference,
} from './defaultSettings';

export interface SyncBoxSettingsActions {
  setTheme: (theme: ThemePreference) => void;
  setPreferredTransport: (transport: TransportType) => void;
  updateUsbParams: (patch: Partial<UsbSerialParams>) => void;
  updateWifiParams: (patch: Partial<WifiConnectionParams>) => void;
  updateProcessing: (patch: Partial<ImageProcessingConfig>) => void;
  updateEdges: (patch: Partial<EdgeExtractionConfig>) => void;
  updateEdgeSegment: (edgeId: EdgeId, patch: Partial<EdgeSegmentConfig>) => void;
  updateTransmission: (patch: Partial<Omit<TransmissionConfig, 'protocol'>>) => void;
  updateProtocolAdapter: (patch: Partial<NativeProtocolAdapterConfig>) => void;
  updatePerformance: (patch: Partial<PerformanceSettings>) => void;
  resetToDefaults: () => void;
  buildCaptureConfig: () => CaptureConfig;
}

export type SyncBoxSettingsStore = SyncBoxSettingsState & SyncBoxSettingsActions;

function sanitizeSegment(seg: EdgeSegmentConfig): EdgeSegmentConfig {
  return {
    ...seg,
    ledCount: Math.round(clampNumber(seg.ledCount, 1, 256)),
    insetPercent: clampNumber(seg.insetPercent, 0, 25),
    depthPercent: clampNumber(seg.depthPercent, 2, 35),
  };
}

export const useSettingsStore = create<SyncBoxSettingsStore>()(
  persist(
    (set, get) => ({
      ...DEFAULT_SYNCBOX_SETTINGS,

      setTheme: (theme) => set({ theme }),

      setPreferredTransport: (preferredTransport) => set({ preferredTransport }),

      updateUsbParams: (patch) =>
        set((state) => ({
          usb: {
            ...state.usb,
            ...patch,
            writeTimeoutMs: Math.round(
              clampNumber(patch.writeTimeoutMs ?? state.usb.writeTimeoutMs, 10, 1000)
            ),
          },
        })),

      updateWifiParams: (patch) =>
        set((state) => ({
          wifi: {
            ...state.wifi,
            ...patch,
            port: Math.round(clampNumber(patch.port ?? state.wifi.port, 1, 65535)),
            connectTimeoutMs: Math.round(
              clampNumber(patch.connectTimeoutMs ?? state.wifi.connectTimeoutMs, 500, 15000)
            ),
            reconnectIntervalMs: Math.round(
              clampNumber(
                patch.reconnectIntervalMs ?? state.wifi.reconnectIntervalMs,
                500,
                30000
              )
            ),
          },
        })),

      updateProcessing: (patch) =>
        set((state) => ({
          processing: {
            ...state.processing,
            ...patch,
            targetFps: Math.round(
              clampNumber(patch.targetFps ?? state.processing.targetFps, 5, 60)
            ),
            gamma: Number(clampNumber(patch.gamma ?? state.processing.gamma, 1.0, 3.2).toFixed(2)),
            smoothingAlpha: Number(
              clampNumber(
                patch.smoothingAlpha ?? state.processing.smoothingAlpha,
                0,
                0.9
              ).toFixed(2)
            ),
            blackThreshold: Math.round(
              clampNumber(patch.blackThreshold ?? state.processing.blackThreshold, 0, 40)
            ),
            brightness: Number(
              clampNumber(patch.brightness ?? state.processing.brightness, 0.05, 1.0).toFixed(2)
            ),
            deltaThreshold: Math.round(
              clampNumber(patch.deltaThreshold ?? state.processing.deltaThreshold, 0, 64)
            ),
          },
        })),

      updateEdges: (patch) =>
        set((state) => {
          const merged: EdgeExtractionConfig = {
            ...state.edges,
            ...patch,
          };
          return {
            edges: {
              ...merged,
              top: sanitizeSegment(merged.top),
              right: sanitizeSegment(merged.right),
              bottom: sanitizeSegment(merged.bottom),
              left: sanitizeSegment(merged.left),
              customPixelStride: Math.round(
                clampNumber(merged.customPixelStride, 1, 16)
              ),
            },
          };
        }),

      updateEdgeSegment: (edgeId, patch) =>
        set((state) => ({
          edges: {
            ...state.edges,
            [edgeId]: sanitizeSegment({
              ...state.edges[edgeId],
              ...patch,
            }),
          },
        })),

      updateTransmission: (patch) =>
        set((state) => ({
          transmission: {
            ...state.transmission,
            ...patch,
            maxTransmitHz: Math.round(
              clampNumber(patch.maxTransmitHz ?? state.transmission.maxTransmitHz, 5, 60)
            ),
            keepAliveIntervalMs: Math.round(
              clampNumber(
                patch.keepAliveIntervalMs ?? state.transmission.keepAliveIntervalMs,
                0,
                15000
              )
            ),
            maxConsecutiveErrors: Math.round(
              clampNumber(
                patch.maxConsecutiveErrors ?? state.transmission.maxConsecutiveErrors,
                1,
                50
              )
            ),
          },
        })),

      updateProtocolAdapter: (patch) =>
        set((state) => ({
          transmission: {
            ...state.transmission,
            protocol: {
              ...state.transmission.protocol,
              ...patch,
            },
          },
        })),

      updatePerformance: (patch) =>
        set((state) => ({
          performance: {
            ...state.performance,
            ...patch,
            uiPreviewHz: Math.round(
              clampNumber(patch.uiPreviewHz ?? state.performance.uiPreviewHz, 0, 20)
            ),
          },
        })),

      resetToDefaults: () => set({ ...DEFAULT_SYNCBOX_SETTINGS }),

      buildCaptureConfig: (): CaptureConfig => {
        const state = get();
        return {
          processing: state.processing,
          edges: state.edges,
          uiPreviewHz: state.performance.uiPreviewHz,
        };
      },
    }),
    {
      name: 'syncbox.settings.v1',
      storage: createJSONStorage(() => NativeKeyValueStorage),
      partialize: (state) => ({
        theme: state.theme,
        preferredTransport: state.preferredTransport,
        usb: state.usb,
        wifi: state.wifi,
        processing: state.processing,
        edges: state.edges,
        transmission: state.transmission,
        performance: state.performance,
      }),
    }
  )
);
