/**
 * SyncBox Native Module Type Definitions
 *
 * Defines the zero-overhead event-driven interface between the React Native
 * TypeScript layer and the Kotlin Android hardware pipeline (`com.syncbox.native`).
 */

export type EdgeId = 'top' | 'bottom' | 'left' | 'right';
export type ScanDirection = 'normal' | 'reverse';
export type SamplingDensity = 'low' | 'medium' | 'high' | 'custom';
export type CaptureResolutionPreset = '240p' | '360p' | '480p' | '540p' | '720p';
export type TransportType = 'usb' | 'wifi';
export type WifiProtocolType = 'udp' | 'tcp';
export type ChannelOrder = 'RGB' | 'GRB' | 'BGR';
export type ChecksumMode = 'none' | 'xor8' | 'sum8' | 'crc8' | 'crc16_ccitt';
export type LengthFieldFormat = 'none' | 'u8' | 'u16_le' | 'u16_be';
export type DeltaTransmissionMode = 'continuous' | 'full_on_change' | 'sparse_delta';

export type CaptureLifecycleState =
  | 'idle'
  | 'requesting_permission'
  | 'starting_service'
  | 'capturing'
  | 'paused'
  | 'stopping'
  | 'revoked'
  | 'error';

export type ConnectionLifecycleState =
  | 'disconnected'
  | 'scanning'
  | 'requesting_permission'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'error';

export type TransmissionLifecycleState =
  | 'stopped'
  | 'standby'
  | 'streaming'
  | 'recovering'
  | 'error';

export interface EdgeSegmentConfig {
  enabled: boolean;
  /** Number of output LED / color zones along this edge (1..256) */
  ledCount: number;
  /** Scan order along the edge ('normal': left->right / top->bottom, 'reverse': inverted) */
  direction: ScanDirection;
  /** Inset percentage from outer screen bezel (0..25%) to skip letterboxes/status bars */
  insetPercent: number;
  /** Thickness / depth percentage into screen from the inset line (2..35%) */
  depthPercent: number;
}

export interface EdgeExtractionConfig {
  top: EdgeSegmentConfig;
  right: EdgeSegmentConfig;
  bottom: EdgeSegmentConfig;
  left: EdgeSegmentConfig;
  /** Order in which enabled edges are concatenated into the output zone stream */
  edgeOrder: EdgeId[];
  /** Exclude overlapping corner rectangles so corners are not double-sampled */
  excludeCorners: boolean;
  /** Sampling stride density inside each zone rectangle */
  samplingDensity: SamplingDensity;
  /** Custom pixel stride (1..16) used when samplingDensity === 'custom' */
  customPixelStride: number;
}

export interface ImageProcessingConfig {
  /** Capture downscale preset (applied directly at VirtualDisplay / ImageReader creation) */
  resolutionPreset: CaptureResolutionPreset;
  /** Target capture & extraction rate in frames per second (5..60) */
  targetFps: number;
  /** Per-channel gamma curve exponent (1.0 = linear, 2.2 = standard LED perceptual gamma) */
  gamma: number;
  /** Temporal exponential moving average smoothing factor (0.0 = off, 0.85 = heavy smoothing) */
  smoothingAlpha: number;
  /** Minimum RGB channel luminance (0..40) below which dark noise snaps to pure black (0,0,0) */
  blackThreshold: number;
  /** Global brightness scalar (0.05..1.0) applied natively in fixed-point integer math */
  brightness: number;
  /** Minimum max-channel change (0..64) required to classify a zone as changed between frames */
  deltaThreshold: number;
}

export interface CaptureConfig {
  processing: ImageProcessingConfig;
  edges: EdgeExtractionConfig;
  /** Rate in Hz (0..20) at which native layer emits RGB edge previews to JS UI; 0 disables UI bridge preview */
  uiPreviewHz: number;
}

/**
 * Declarative Protocol Adapter configuration executed directly in Kotlin
 * so custom ESP firmware framing formats require zero JS bridge round-trips.
 * When `mode === 'js_passthrough'`, raw extracted RGB arrays are forwarded to
 * a registered TypeScript `ProtocolAdapter` before calling `sendRawPacket`.
 */
export interface NativeProtocolAdapterConfig {
  adapterId: string;
  mode: 'configurable_binary' | 'raw_rgb' | 'js_passthrough';
  preambleBytes: number[];
  fullFrameOpcode: number | null;
  deltaFrameOpcode: number | null;
  includeSequenceByte: boolean;
  includeZoneCountHeader: boolean;
  lengthFieldFormat: LengthFieldFormat;
  channelOrder: ChannelOrder;
  checksumMode: ChecksumMode;
  postambleBytes: number[];
  heartbeatPayloadBytes: number[];
}

export interface TransmissionConfig {
  /** Maximum packets/sec dispatched to transport (5..60) */
  maxTransmitHz: number;
  /** Change-aware transmission strategy */
  deltaMode: DeltaTransmissionMode;
  /** Milliseconds between keep-alive frames when static screen suppresses delta frames (0 = disabled) */
  keepAliveIntervalMs: number;
  /** Automatically attempt transport recovery after consecutive write errors */
  autoRecoverOnError: boolean;
  /** Consecutive packet error threshold before triggering transport reconnect */
  maxConsecutiveErrors: number;
  /** Active protocol framing specification */
  protocol: NativeProtocolAdapterConfig;
}

export type UsbSerialParity = 'none' | 'even' | 'odd' | 'mark' | 'space';
export type UsbSerialStopBits = 1 | 1.5 | 2;
export type UsbSerialDataBits = 7 | 8;

export interface UsbSerialParams {
  baudRate: number;
  dataBits: UsbSerialDataBits;
  stopBits: UsbSerialStopBits;
  parity: UsbSerialParity;
  dtr: boolean;
  rts: boolean;
  writeTimeoutMs: number;
  autoReconnect: boolean;
}

export interface UsbDeviceInfo {
  deviceId: number;
  deviceName: string;
  vendorId: number;
  productId: number;
  manufacturerName: string | null;
  productName: string | null;
  serialNumber: string | null;
  chipsetFamily: string;
  isSupportedEspBridge: boolean;
  hasPermission: boolean;
  interfaceCount: number;
}

export interface WifiConnectionParams {
  host: string;
  port: number;
  protocol: WifiProtocolType;
  connectTimeoutMs: number;
  autoReconnect: boolean;
  reconnectIntervalMs: number;
  discoveryServiceType: string;
  discoveryBroadcastPort: number;
}

export interface DiscoveredEspDevice {
  id: string;
  name: string;
  host: string;
  port: number;
  protocol: WifiProtocolType;
  discoverySource: 'mdns' | 'udp_probe';
  rssiOrLatencyMs: number | null;
  firmwareHint: string | null;
  discoveredAt: number;
}

export interface ConnectionDiagnosticsResult {
  transport: TransportType;
  connected: boolean;
  reachable: boolean;
  roundTripLatencyMs: number | null;
  writeLatencyUs: number | null;
  mtuBytes: number;
  bytesSentTotal: number;
  packetsSentTotal: number;
  packetsDroppedTotal: number;
  consecutiveErrors: number;
  lastErrorMessage: string | null;
  endpointSummary: string;
  timestamp: number;
}

export interface PipelineTelemetryEvent {
  captureState: CaptureLifecycleState;
  transmissionState: TransmissionLifecycleState;
  activeTransport: TransportType;
  transportConnected: boolean;
  captureWidth: number;
  captureHeight: number;
  captureFps: number;
  transmissionFps: number;
  processingLatencyMs: number;
  transmissionLatencyMs: number;
  bitrateKbps: number;
  deltaSkipRatio: number;
  activeZoneCount: number;
  framesProcessed: number;
  packetsSent: number;
  packetsSkippedUnchanged: number;
  packetErrors: number;
  timestamp: number;
}

export interface EdgePreviewEvent {
  /** Flat RGB byte triplets [R0, G0, B0, R1, G1, B1, ...] for all enabled zones */
  rgbFlat: number[];
  /** Number of zones per edge in current stream */
  counts: Record<EdgeId, number>;
  /** Order in which edges appear in `rgbFlat` */
  edgeOrder: EdgeId[];
  frameSequence: number;
  changedZones: number;
  processingTimeUs: number;
}

export interface CaptureStateEvent {
  state: CaptureLifecycleState;
  width: number;
  height: number;
  reason?: string;
}

export interface UsbStateEvent {
  state: ConnectionLifecycleState;
  device: UsbDeviceInfo | null;
  reason?: string;
}

export interface WifiStateEvent {
  state: ConnectionLifecycleState;
  host: string;
  port: number;
  protocol: WifiProtocolType;
  reason?: string;
}

export interface NativeErrorEvent {
  code: string;
  subsystem: 'capture' | 'processing' | 'usb' | 'wifi' | 'transmission' | 'system';
  message: string;
  recoverable: boolean;
  timestamp: number;
}
