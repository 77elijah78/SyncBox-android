import { create } from 'zustand';
import type {
  CaptureLifecycleState,
  ConnectionDiagnosticsResult,
  ConnectionLifecycleState,
  DiscoveredEspDevice,
  EdgePreviewEvent,
  PipelineTelemetryEvent,
  TransmissionLifecycleState,
  TransportType,
  UsbDeviceInfo,
} from 'syncbox-native';
import type { StructuredAppError } from '@/core/errors/SyncBoxError';
import type { CalibrationPatternId } from '@/modules/edge/EdgeExtractionManager';

export interface RuntimeState {
  nativeAvailable: boolean;
  captureState: CaptureLifecycleState;
  transmissionState: TransmissionLifecycleState;
  activeTransport: TransportType;
  usbConnectionState: ConnectionLifecycleState;
  wifiConnectionState: ConnectionLifecycleState;
  connectedUsbDevice: UsbDeviceInfo | null;
  usbDevices: UsbDeviceInfo[];
  discoveredWifiDevices: DiscoveredEspDevice[];
  isDiscoveringWifi: boolean;
  isRunningDiagnostics: boolean;
  lastDiagnostics: ConnectionDiagnosticsResult | null;
  telemetry: PipelineTelemetryEvent;
  edgePreview: EdgePreviewEvent | null;
  activeCalibrationPattern: CalibrationPatternId | null;
  errors: StructuredAppError[];
}

export interface RuntimeActions {
  setNativeAvailable: (available: boolean) => void;
  setCaptureState: (state: CaptureLifecycleState) => void;
  setTransmissionState: (state: TransmissionLifecycleState) => void;
  setActiveTransport: (transport: TransportType) => void;
  setUsbConnection: (state: ConnectionLifecycleState, device: UsbDeviceInfo | null) => void;
  setUsbDevices: (devices: UsbDeviceInfo[]) => void;
  setWifiConnectionState: (state: ConnectionLifecycleState) => void;
  upsertDiscoveredWifiDevice: (device: DiscoveredEspDevice) => void;
  clearDiscoveredWifiDevices: () => void;
  setIsDiscoveringWifi: (discovering: boolean) => void;
  setIsRunningDiagnostics: (running: boolean) => void;
  setLastDiagnostics: (result: ConnectionDiagnosticsResult | null) => void;
  setTelemetry: (telemetry: PipelineTelemetryEvent) => void;
  setEdgePreview: (preview: EdgePreviewEvent | null) => void;
  setActiveCalibrationPattern: (pattern: CalibrationPatternId | null) => void;
  pushError: (err: StructuredAppError) => void;
  dismissError: (id: string) => void;
  clearErrors: () => void;
}

export type RuntimeStore = RuntimeState & RuntimeActions;

export const INITIAL_TELEMETRY: PipelineTelemetryEvent = {
  captureState: 'idle',
  transmissionState: 'stopped',
  activeTransport: 'wifi',
  transportConnected: false,
  captureWidth: 0,
  captureHeight: 0,
  captureFps: 0,
  transmissionFps: 0,
  processingLatencyMs: 0,
  transmissionLatencyMs: 0,
  bitrateKbps: 0,
  deltaSkipRatio: 0,
  activeZoneCount: 76,
  framesProcessed: 0,
  packetsSent: 0,
  packetsSkippedUnchanged: 0,
  packetErrors: 0,
  timestamp: 0,
};

const MAX_STORED_ERRORS = 6;

export const useRuntimeStore = create<RuntimeStore>((set) => ({
  nativeAvailable: false,
  captureState: 'idle',
  transmissionState: 'stopped',
  activeTransport: 'wifi',
  usbConnectionState: 'disconnected',
  wifiConnectionState: 'disconnected',
  connectedUsbDevice: null,
  usbDevices: [],
  discoveredWifiDevices: [],
  isDiscoveringWifi: false,
  isRunningDiagnostics: false,
  lastDiagnostics: null,
  telemetry: INITIAL_TELEMETRY,
  edgePreview: null,
  activeCalibrationPattern: null,
  errors: [],

  setNativeAvailable: (nativeAvailable) => set({ nativeAvailable }),

  setCaptureState: (captureState) =>
    set((s) => ({
      captureState,
      telemetry: { ...s.telemetry, captureState },
    })),

  setTransmissionState: (transmissionState) =>
    set((s) => ({
      transmissionState,
      telemetry: { ...s.telemetry, transmissionState },
    })),

  setActiveTransport: (activeTransport) =>
    set((s) => ({
      activeTransport,
      telemetry: { ...s.telemetry, activeTransport },
    })),

  setUsbConnection: (usbConnectionState, connectedUsbDevice) =>
    set({ usbConnectionState, connectedUsbDevice }),

  setUsbDevices: (usbDevices) => set({ usbDevices }),

  setWifiConnectionState: (wifiConnectionState) => set({ wifiConnectionState }),

  upsertDiscoveredWifiDevice: (device) =>
    set((state) => {
      const idx = state.discoveredWifiDevices.findIndex(
        (d) => d.host === device.host && d.port === device.port
      );
      if (idx >= 0) {
        const updated = [...state.discoveredWifiDevices];
        updated[idx] = device;
        return { discoveredWifiDevices: updated };
      }
      return {
        discoveredWifiDevices: [device, ...state.discoveredWifiDevices].slice(0, 20),
      };
    }),

  clearDiscoveredWifiDevices: () => set({ discoveredWifiDevices: [] }),

  setIsDiscoveringWifi: (isDiscoveringWifi) => set({ isDiscoveringWifi }),

  setIsRunningDiagnostics: (isRunningDiagnostics) => set({ isRunningDiagnostics }),

  setLastDiagnostics: (lastDiagnostics) => set({ lastDiagnostics }),

  setTelemetry: (telemetry) =>
    set({
      telemetry,
      captureState: telemetry.captureState,
      transmissionState: telemetry.transmissionState,
      activeTransport: telemetry.activeTransport,
    }),

  setEdgePreview: (edgePreview) => set({ edgePreview }),

  setActiveCalibrationPattern: (activeCalibrationPattern) =>
    set({ activeCalibrationPattern }),

  pushError: (err) =>
    set((state) => {
      // Deduplicate consecutive identical error codes within 2 seconds
      const head = state.errors[0];
      if (
        head &&
        head.code === err.code &&
        head.message === err.message &&
        err.timestamp - head.timestamp < 2000
      ) {
        return state;
      }
      return {
        errors: [err, ...state.errors].slice(0, MAX_STORED_ERRORS),
      };
    }),

  dismissError: (id) =>
    set((state) => ({
      errors: state.errors.filter((e) => e.id !== id),
    })),

  clearErrors: () => set({ errors: [] }),
}));
