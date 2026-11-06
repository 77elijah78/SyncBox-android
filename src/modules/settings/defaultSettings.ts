import type {
  CaptureResolutionPreset,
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

export type ThemePreference = 'dark' | 'light' | 'system';

export interface PerformanceSettings {
  /** Emit live RGB preview frames to UI when SyncBox is open (Hz) */
  uiPreviewHz: number;
  /** Pause UI preview animations automatically when battery saver / low FPS detected */
  pausePreviewInBackground: boolean;
  /** Keep screen awake while actively configuring/testing on Edge Config or Capture screens */
  keepScreenAwakeWhileTesting: boolean;
  /** Automatically resume transmission when ESP device reconnects */
  autoStartTransmissionOnConnect: boolean;
}

export interface SyncBoxSettingsState {
  theme: ThemePreference;
  preferredTransport: TransportType;
  usb: UsbSerialParams;
  wifi: WifiConnectionParams;
  processing: ImageProcessingConfig;
  edges: EdgeExtractionConfig;
  transmission: TransmissionConfig;
  performance: PerformanceSettings;
}

export const RESOLUTION_DIMENSIONS: Record<
  CaptureResolutionPreset,
  { shortSide: number; label: string; description: string }
> = {
  '240p': {
    shortSide: 240,
    label: '240p Ultra-Light',
    description: 'Lowest CPU & RAM (~0.4 ms/frame); ideal for <= 90 LEDs',
  },
  '360p': {
    shortSide: 360,
    label: '360p Balanced',
    description: 'Recommended balance of sharp edge zones and low power draw',
  },
  '480p': {
    shortSide: 480,
    label: '480p High Detail',
    description: 'High zone precision for dense 120–240 LED strips',
  },
  '540p': {
    shortSide: 540,
    label: '540p qHD',
    description: 'Fine spatial detail on tablets & QHD+ displays',
  },
  '720p': {
    shortSide: 720,
    label: '720p HD Max',
    description: 'Maximum edge fidelity; higher GPU downscale bandwidth',
  },
};

export const DEFAULT_EDGE_EXTRACTION_CONFIG: EdgeExtractionConfig = {
  top: {
    enabled: true,
    ledCount: 24,
    direction: 'normal',
    insetPercent: 2,
    depthPercent: 10,
  },
  right: {
    enabled: true,
    ledCount: 14,
    direction: 'normal',
    insetPercent: 2,
    depthPercent: 10,
  },
  bottom: {
    enabled: true,
    ledCount: 24,
    direction: 'reverse',
    insetPercent: 2,
    depthPercent: 10,
  },
  left: {
    enabled: true,
    ledCount: 14,
    direction: 'reverse',
    insetPercent: 2,
    depthPercent: 10,
  },
  edgeOrder: ['top', 'right', 'bottom', 'left'],
  excludeCorners: true,
  samplingDensity: 'medium',
  customPixelStride: 4,
};

export const DEFAULT_IMAGE_PROCESSING_CONFIG: ImageProcessingConfig = {
  resolutionPreset: '360p',
  targetFps: 30,
  gamma: 2.2,
  smoothingAlpha: 0.25,
  blackThreshold: 8,
  brightness: 0.9,
  deltaThreshold: 4,
};

export const DEFAULT_PROTOCOL_ADAPTER_CONFIG: NativeProtocolAdapterConfig = {
  adapterId: 'configurable_binary',
  mode: 'configurable_binary',
  preambleBytes: [0x53, 0x42], // 'S', 'B' — fully customizable for final ESP firmware spec
  fullFrameOpcode: 0x01,
  deltaFrameOpcode: 0x02,
  includeSequenceByte: true,
  includeZoneCountHeader: true,
  lengthFieldFormat: 'u16_le',
  channelOrder: 'RGB',
  checksumMode: 'xor8',
  postambleBytes: [],
  heartbeatPayloadBytes: [0x53, 0x42, 0x00, 0x00, 0x11],
};

export const DEFAULT_TRANSMISSION_CONFIG: TransmissionConfig = {
  maxTransmitHz: 30,
  deltaMode: 'full_on_change',
  keepAliveIntervalMs: 1500,
  autoRecoverOnError: true,
  maxConsecutiveErrors: 8,
  protocol: DEFAULT_PROTOCOL_ADAPTER_CONFIG,
};

export const DEFAULT_USB_PARAMS: UsbSerialParams = {
  baudRate: 921600,
  dataBits: 8,
  stopBits: 1,
  parity: 'none',
  dtr: false,
  rts: false,
  writeTimeoutMs: 40,
  autoReconnect: true,
};

export const DEFAULT_WIFI_PARAMS: WifiConnectionParams = {
  host: '192.168.1.120',
  port: 21324,
  protocol: 'udp',
  connectTimeoutMs: 2500,
  autoReconnect: true,
  reconnectIntervalMs: 3000,
  discoveryServiceType: '_syncbox._udp.',
  discoveryBroadcastPort: 21324,
};

export const DEFAULT_PERFORMANCE_SETTINGS: PerformanceSettings = {
  uiPreviewHz: 12,
  pausePreviewInBackground: true,
  keepScreenAwakeWhileTesting: true,
  autoStartTransmissionOnConnect: false,
};

export const DEFAULT_SYNCBOX_SETTINGS: SyncBoxSettingsState = {
  theme: 'dark',
  preferredTransport: 'wifi',
  usb: DEFAULT_USB_PARAMS,
  wifi: DEFAULT_WIFI_PARAMS,
  processing: DEFAULT_IMAGE_PROCESSING_CONFIG,
  edges: DEFAULT_EDGE_EXTRACTION_CONFIG,
  transmission: DEFAULT_TRANSMISSION_CONFIG,
  performance: DEFAULT_PERFORMANCE_SETTINGS,
};

export function countTotalEnabledLeds(edges: EdgeExtractionConfig): number {
  let total = 0;
  for (const edgeId of edges.edgeOrder) {
    const seg: EdgeSegmentConfig = edges[edgeId];
    if (seg.enabled) {
      total += seg.ledCount;
    }
  }
  return total;
}

export function countEnabledEdges(edges: EdgeExtractionConfig): EdgeId[] {
  return edges.edgeOrder.filter((id) => edges[id].enabled);
}
