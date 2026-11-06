import {
  NativeModule,
  requireOptionalNativeModule,
  UnavailabilityError,
  type EventSubscription,
} from 'expo-modules-core';
import type {
  CaptureConfig,
  CaptureStateEvent,
  ConnectionDiagnosticsResult,
  DiscoveredEspDevice,
  EdgePreviewEvent,
  NativeErrorEvent,
  PipelineTelemetryEvent,
  TransmissionConfig,
  TransportType,
  UsbDeviceInfo,
  UsbSerialParams,
  UsbStateEvent,
  WifiConnectionParams,
  WifiStateEvent,
} from './src/SyncBoxNativeTypes';

export * from './src/SyncBoxNativeTypes';

export type SyncBoxNativeEvents = {
  onTelemetry: (event: PipelineTelemetryEvent) => void;
  onEdgePreview: (event: EdgePreviewEvent) => void;
  onCaptureStateChanged: (event: CaptureStateEvent) => void;
  onUsbStateChanged: (event: UsbStateEvent) => void;
  onWifiStateChanged: (event: WifiStateEvent) => void;
  onDeviceDiscovered: (event: DiscoveredEspDevice) => void;
  onError: (event: NativeErrorEvent) => void;
};

declare class SyncBoxNativeModuleType extends NativeModule<SyncBoxNativeEvents> {
  // Persistent native key-value storage (Android SharedPreferences)
  getPersistedItemSync(key: string): string | null;
  setPersistedItemAsync(key: string, value: string): Promise<void>;
  removePersistedItemAsync(key: string): Promise<void>;

  // Screen Capture & Processing Pipeline
  requestAndStartCaptureAsync(config: CaptureConfig): Promise<CaptureStateEvent>;
  stopCaptureAsync(): Promise<void>;
  updateCaptureConfigAsync(config: CaptureConfig): Promise<void>;
  setUiPreviewEnabledAsync(enabled: boolean, previewHz: number): Promise<void>;

  // USB Host & Serial Communication
  listUsbDevicesAsync(): Promise<UsbDeviceInfo[]>;
  requestUsbPermissionAsync(deviceId: number): Promise<boolean>;
  connectUsbDeviceAsync(deviceId: number, params: UsbSerialParams): Promise<UsbStateEvent>;
  disconnectUsbDeviceAsync(): Promise<void>;
  updateUsbParamsAsync(params: UsbSerialParams): Promise<void>;

  // Wi-Fi Communication & Discovery
  connectWifiAsync(params: WifiConnectionParams): Promise<WifiStateEvent>;
  disconnectWifiAsync(): Promise<void>;
  startWifiDiscoveryAsync(serviceType: string, broadcastPort: number): Promise<void>;
  stopWifiDiscoveryAsync(): Promise<void>;

  // Transmission Engine & Hardware Test Mode
  setActiveTransportAsync(transport: TransportType): Promise<void>;
  configureTransmissionAsync(config: TransmissionConfig): Promise<void>;
  startTransmissionAsync(config: TransmissionConfig): Promise<void>;
  stopTransmissionAsync(): Promise<void>;
  sendRawPacketAsync(bytes: number[]): Promise<boolean>;
  sendTestFrameAsync(rgbFlat: number[], config: TransmissionConfig): Promise<boolean>;
  runConnectionDiagnosticsAsync(transport: TransportType): Promise<ConnectionDiagnosticsResult>;
  getPipelineSnapshotAsync(): Promise<PipelineTelemetryEvent>;
}

const rawNativeModule = requireOptionalNativeModule<SyncBoxNativeModuleType>('SyncBoxNative');

function ensureNativeModule(methodName: string): SyncBoxNativeModuleType {
  if (!rawNativeModule) {
    throw new UnavailabilityError(
      'SyncBoxNative',
      `${methodName} (Build and run the SyncBox Android Development Build or EAS APK/AAB; Expo Go does not include custom MediaProjection or USB Host native modules)`
    );
  }
  return rawNativeModule;
}

const noopSubscription: EventSubscription = {
  remove: () => {},
};

/**
 * Typed gateway to the Kotlin `SyncBoxNative` Android module.
 */
export const SyncBoxNative = {
  get isAvailable(): boolean {
    return rawNativeModule !== null;
  },

  getPersistedItemSync(key: string): string | null {
    if (!rawNativeModule) return null;
    return rawNativeModule.getPersistedItemSync(key);
  },

  async setPersistedItemAsync(key: string, value: string): Promise<void> {
    if (!rawNativeModule) return;
    await rawNativeModule.setPersistedItemAsync(key, value);
  },

  async removePersistedItemAsync(key: string): Promise<void> {
    if (!rawNativeModule) return;
    await rawNativeModule.removePersistedItemAsync(key);
  },

  async requestAndStartCaptureAsync(config: CaptureConfig): Promise<CaptureStateEvent> {
    return ensureNativeModule('requestAndStartCaptureAsync').requestAndStartCaptureAsync(config);
  },

  async stopCaptureAsync(): Promise<void> {
    if (!rawNativeModule) return;
    await rawNativeModule.stopCaptureAsync();
  },

  async updateCaptureConfigAsync(config: CaptureConfig): Promise<void> {
    if (!rawNativeModule) return;
    await rawNativeModule.updateCaptureConfigAsync(config);
  },

  async setUiPreviewEnabledAsync(enabled: boolean, previewHz: number): Promise<void> {
    if (!rawNativeModule) return;
    await rawNativeModule.setUiPreviewEnabledAsync(enabled, previewHz);
  },

  async listUsbDevicesAsync(): Promise<UsbDeviceInfo[]> {
    return ensureNativeModule('listUsbDevicesAsync').listUsbDevicesAsync();
  },

  async requestUsbPermissionAsync(deviceId: number): Promise<boolean> {
    return ensureNativeModule('requestUsbPermissionAsync').requestUsbPermissionAsync(deviceId);
  },

  async connectUsbDeviceAsync(
    deviceId: number,
    params: UsbSerialParams
  ): Promise<UsbStateEvent> {
    return ensureNativeModule('connectUsbDeviceAsync').connectUsbDeviceAsync(deviceId, params);
  },

  async disconnectUsbDeviceAsync(): Promise<void> {
    if (!rawNativeModule) return;
    await rawNativeModule.disconnectUsbDeviceAsync();
  },

  async updateUsbParamsAsync(params: UsbSerialParams): Promise<void> {
    if (!rawNativeModule) return;
    await rawNativeModule.updateUsbParamsAsync(params);
  },

  async connectWifiAsync(params: WifiConnectionParams): Promise<WifiStateEvent> {
    return ensureNativeModule('connectWifiAsync').connectWifiAsync(params);
  },

  async disconnectWifiAsync(): Promise<void> {
    if (!rawNativeModule) return;
    await rawNativeModule.disconnectWifiAsync();
  },

  async startWifiDiscoveryAsync(serviceType: string, broadcastPort: number): Promise<void> {
    return ensureNativeModule('startWifiDiscoveryAsync').startWifiDiscoveryAsync(
      serviceType,
      broadcastPort
    );
  },

  async stopWifiDiscoveryAsync(): Promise<void> {
    if (!rawNativeModule) return;
    await rawNativeModule.stopWifiDiscoveryAsync();
  },

  async setActiveTransportAsync(transport: TransportType): Promise<void> {
    if (!rawNativeModule) return;
    await rawNativeModule.setActiveTransportAsync(transport);
  },

  async configureTransmissionAsync(config: TransmissionConfig): Promise<void> {
    if (!rawNativeModule) return;
    await rawNativeModule.configureTransmissionAsync(config);
  },

  async startTransmissionAsync(config: TransmissionConfig): Promise<void> {
    return ensureNativeModule('startTransmissionAsync').startTransmissionAsync(config);
  },

  async stopTransmissionAsync(): Promise<void> {
    if (!rawNativeModule) return;
    await rawNativeModule.stopTransmissionAsync();
  },

  async sendRawPacketAsync(bytes: number[]): Promise<boolean> {
    return ensureNativeModule('sendRawPacketAsync').sendRawPacketAsync(bytes);
  },

  async sendTestFrameAsync(rgbFlat: number[], config: TransmissionConfig): Promise<boolean> {
    return ensureNativeModule('sendTestFrameAsync').sendTestFrameAsync(rgbFlat, config);
  },

  async runConnectionDiagnosticsAsync(
    transport: TransportType
  ): Promise<ConnectionDiagnosticsResult> {
    return ensureNativeModule('runConnectionDiagnosticsAsync').runConnectionDiagnosticsAsync(
      transport
    );
  },

  async getPipelineSnapshotAsync(): Promise<PipelineTelemetryEvent> {
    return ensureNativeModule('getPipelineSnapshotAsync').getPipelineSnapshotAsync();
  },

  addListener<K extends keyof SyncBoxNativeEvents>(
    eventName: K,
    listener: SyncBoxNativeEvents[K]
  ): EventSubscription {
    if (!rawNativeModule) {
      return noopSubscription;
    }
    return rawNativeModule.addListener(eventName, listener);
  },
};
