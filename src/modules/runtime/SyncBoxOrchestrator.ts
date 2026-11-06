import type { EventSubscription } from 'expo-modules-core';
import {
  SyncBoxNative,
  type TransportType,
  type UsbDeviceInfo,
} from 'syncbox-native';
import {
  createStructuredError,
  mapCaughtException,
  mapNativeErrorEvent,
} from '@/core/errors/SyncBoxError';
import { AppLifecycleObserver } from '@/core/lifecycle/AppLifecycleObserver';
import { screenCaptureManager } from '@/modules/capture/ScreenCaptureManager';
import { espDeviceManager } from '@/modules/device/EspDeviceManager';
import {
  edgeExtractionManager,
  type CalibrationPatternId,
} from '@/modules/edge/EdgeExtractionManager';
import { countTotalEnabledLeds } from '@/modules/settings/defaultSettings';
import { useSettingsStore } from '@/modules/settings/useSettingsStore';
import { transmissionEngine } from '@/modules/transmission/TransmissionEngine';
import { usbManager } from '@/modules/usb/UsbManager';
import { wifiManager } from '@/modules/wifi/WifiManager';
import { useRuntimeStore } from './useRuntimeStore';

class SyncBoxOrchestrator {
  private subscriptions: EventSubscription[] = [];
  private lifecycleObserver = new AppLifecycleObserver();
  private settingsUnsubscribe: (() => void) | null = null;
  private calibrationTimer: ReturnType<typeof setInterval> | null = null;
  private calibrationPhase = 0;
  private initialized = false;

  initialize(): void {
    if (this.initialized) return;
    this.initialized = true;

    const runtime = useRuntimeStore.getState();
    const settings = useSettingsStore.getState();

    runtime.setNativeAvailable(SyncBoxNative.isAvailable);
    runtime.setActiveTransport(settings.preferredTransport);

    if (SyncBoxNative.isAvailable) {
      this.bindNativeEvents();
      this.lifecycleObserver.start({
        getDesiredPreviewHz: () => {
          const s = useSettingsStore.getState();
          return s.performance.uiPreviewHz;
        },
        onReturnedToForeground: () => {
          void this.reconcileWithNativeSnapshot();
          void this.refreshUsbDevicesSilent();
        },
      });

      void SyncBoxNative.setActiveTransportAsync(settings.preferredTransport);
      void SyncBoxNative.configureTransmissionAsync(settings.transmission);
      void this.reconcileWithNativeSnapshot();
      void this.refreshUsbDevicesSilent();
    }

    // Push live config updates to native pipeline when user edits sliders/toggles
    this.settingsUnsubscribe = useSettingsStore.subscribe((nextState, prevState) => {
      if (!SyncBoxNative.isAvailable) return;

      if (
        nextState.processing !== prevState.processing ||
        nextState.edges !== prevState.edges ||
        nextState.performance.uiPreviewHz !== prevState.performance.uiPreviewHz
      ) {
        const currentCapture = useRuntimeStore.getState().captureState;
        if (currentCapture === 'capturing' || currentCapture === 'paused') {
          void screenCaptureManager
            .applyConfig(nextState.buildCaptureConfig())
            .catch(() => {});
        }
      }

      if (nextState.transmission !== prevState.transmission) {
        void transmissionEngine.configure(nextState.transmission).catch(() => {});
      }
    });
  }

  dispose(): void {
    this.stopCalibrationPattern();
    for (const sub of this.subscriptions) {
      sub.remove();
    }
    this.subscriptions = [];
    this.lifecycleObserver.stop();
    if (this.settingsUnsubscribe) {
      this.settingsUnsubscribe();
      this.settingsUnsubscribe = null;
    }
    this.initialized = false;
  }

  private bindNativeEvents(): void {
    this.subscriptions.push(
      SyncBoxNative.addListener('onTelemetry', (telemetry) => {
        useRuntimeStore.getState().setTelemetry(telemetry);
      }),

      SyncBoxNative.addListener('onEdgePreview', (preview) => {
        const runtime = useRuntimeStore.getState();
        // Do not overwrite calibration preview if user is actively running LED calibration test
        if (!runtime.activeCalibrationPattern) {
          runtime.setEdgePreview(preview);
        }
        const txConfig = useSettingsStore.getState().transmission;
        if (
          txConfig.protocol.mode === 'js_passthrough' &&
          runtime.transmissionState === 'streaming'
        ) {
          transmissionEngine.handleJsPassthroughPreview(preview, txConfig);
        }
      }),

      SyncBoxNative.addListener('onCaptureStateChanged', (evt) => {
        const runtime = useRuntimeStore.getState();
        runtime.setCaptureState(evt.state);
        if (evt.state === 'revoked') {
          runtime.pushError(
            createStructuredError(
              'MEDIA_PROJECTION_TERMINATED',
              'capture',
              evt.reason ?? 'Screen capture permission or session ended by Android.'
            )
          );
        } else if (evt.state === 'idle') {
          if (!runtime.activeCalibrationPattern) {
            runtime.setEdgePreview(null);
          }
        }
      }),

      SyncBoxNative.addListener('onUsbStateChanged', (evt) => {
        const runtime = useRuntimeStore.getState();
        runtime.setUsbConnection(evt.state, evt.device);
        void this.refreshUsbDevicesSilent();
        if (
          evt.state === 'connected' &&
          useSettingsStore.getState().performance.autoStartTransmissionOnConnect &&
          runtime.captureState === 'capturing'
        ) {
          void this.startTransmission();
        }
      }),

      SyncBoxNative.addListener('onWifiStateChanged', (evt) => {
        const runtime = useRuntimeStore.getState();
        runtime.setWifiConnectionState(evt.state);
        if (
          evt.state === 'connected' &&
          useSettingsStore.getState().performance.autoStartTransmissionOnConnect &&
          runtime.captureState === 'capturing'
        ) {
          void this.startTransmission();
        }
      }),

      SyncBoxNative.addListener('onDeviceDiscovered', (device) => {
        useRuntimeStore.getState().upsertDiscoveredWifiDevice(device);
      }),

      SyncBoxNative.addListener('onError', (nativeErr) => {
        useRuntimeStore.getState().pushError(mapNativeErrorEvent(nativeErr));
      })
    );
  }

  async reconcileWithNativeSnapshot(): Promise<void> {
    if (!SyncBoxNative.isAvailable) return;
    try {
      const snapshot = await SyncBoxNative.getPipelineSnapshotAsync();
      useRuntimeStore.getState().setTelemetry(snapshot);
    } catch {
      // Ignore during cold start before service initialization
    }
  }

  async startSyncSession(): Promise<void> {
    const runtime = useRuntimeStore.getState();
    const settings = useSettingsStore.getState();

    if (countTotalEnabledLeds(settings.edges) === 0) {
      runtime.pushError(
        createStructuredError(
          'UNKNOWN_ERROR',
          'processing',
          'At least one screen edge must be enabled before starting SyncBox.',
          'Open Edge Configuration and enable Top, Bottom, Left, or Right LEDs.'
        )
      );
      return;
    }

    this.stopCalibrationPattern();

    try {
      runtime.setCaptureState('requesting_permission');
      const captureResult = await screenCaptureManager.requestAndStart(
        settings.buildCaptureConfig()
      );
      runtime.setCaptureState(captureResult.state);

      if (captureResult.state === 'capturing') {
        await transmissionEngine.start(settings.transmission);
        runtime.setTransmissionState('streaming');
      }
    } catch (err) {
      runtime.setCaptureState('idle');
      runtime.pushError(mapCaughtException(err, 'capture', 'CAPTURE_PERMISSION_DENIED'));
    }
  }

  async stopSyncSession(): Promise<void> {
    const runtime = useRuntimeStore.getState();
    try {
      await transmissionEngine.stop();
      await screenCaptureManager.stop();
      runtime.setTransmissionState('stopped');
      runtime.setCaptureState('idle');
      if (!runtime.activeCalibrationPattern) {
        runtime.setEdgePreview(null);
      }
    } catch (err) {
      runtime.pushError(mapCaughtException(err, 'capture'));
    }
  }

  async startCaptureOnly(): Promise<void> {
    const runtime = useRuntimeStore.getState();
    const settings = useSettingsStore.getState();
    this.stopCalibrationPattern();
    try {
      runtime.setCaptureState('requesting_permission');
      const evt = await screenCaptureManager.requestAndStart(settings.buildCaptureConfig());
      runtime.setCaptureState(evt.state);
    } catch (err) {
      runtime.setCaptureState('idle');
      runtime.pushError(mapCaughtException(err, 'capture', 'CAPTURE_PERMISSION_DENIED'));
    }
  }

  async stopCaptureOnly(): Promise<void> {
    const runtime = useRuntimeStore.getState();
    try {
      await screenCaptureManager.stop();
      runtime.setCaptureState('idle');
      if (!runtime.activeCalibrationPattern) {
        runtime.setEdgePreview(null);
      }
    } catch (err) {
      runtime.pushError(mapCaughtException(err, 'capture'));
    }
  }

  async startTransmission(): Promise<void> {
    const runtime = useRuntimeStore.getState();
    const settings = useSettingsStore.getState();
    try {
      await transmissionEngine.start(settings.transmission);
      runtime.setTransmissionState('streaming');
    } catch (err) {
      runtime.pushError(mapCaughtException(err, 'transmission', 'TRANSMISSION_FAILURE'));
    }
  }

  async stopTransmission(): Promise<void> {
    const runtime = useRuntimeStore.getState();
    try {
      await transmissionEngine.stop();
      runtime.setTransmissionState('stopped');
    } catch (err) {
      runtime.pushError(mapCaughtException(err, 'transmission'));
    }
  }

  async switchTransport(transport: TransportType): Promise<void> {
    const settings = useSettingsStore.getState();
    const runtime = useRuntimeStore.getState();
    settings.setPreferredTransport(transport);
    runtime.setActiveTransport(transport);
    try {
      await espDeviceManager.switchTransport(transport);
    } catch (err) {
      runtime.pushError(mapCaughtException(err, transport));
    }
  }

  async refreshUsbDevices(): Promise<void> {
    const runtime = useRuntimeStore.getState();
    try {
      const devices = await usbManager.scanDevices();
      runtime.setUsbDevices(devices);
    } catch (err) {
      runtime.pushError(mapCaughtException(err, 'usb'));
    }
  }

  private async refreshUsbDevicesSilent(): Promise<void> {
    if (!SyncBoxNative.isAvailable) return;
    try {
      const devices = await usbManager.scanDevices();
      useRuntimeStore.getState().setUsbDevices(devices);
    } catch {
      // Silent during background poll
    }
  }

  async connectUsbDevice(device: UsbDeviceInfo): Promise<void> {
    const runtime = useRuntimeStore.getState();
    const settings = useSettingsStore.getState();
    runtime.setUsbConnection('connecting', device);
    try {
      await espDeviceManager.connectUsb(device, settings.usb);
      settings.setPreferredTransport('usb');
      runtime.setActiveTransport('usb');
    } catch (err) {
      runtime.setUsbConnection('error', device);
      runtime.pushError(mapCaughtException(err, 'usb', 'USB_PERMISSION_DENIED'));
    }
  }

  async disconnectUsbDevice(): Promise<void> {
    const runtime = useRuntimeStore.getState();
    try {
      await usbManager.disconnect();
      runtime.setUsbConnection('disconnected', null);
    } catch (err) {
      runtime.pushError(mapCaughtException(err, 'usb'));
    }
  }

  async connectWifi(): Promise<void> {
    const runtime = useRuntimeStore.getState();
    const settings = useSettingsStore.getState();
    runtime.setWifiConnectionState('connecting');
    try {
      await espDeviceManager.connectWifi(settings.wifi);
      settings.setPreferredTransport('wifi');
      runtime.setActiveTransport('wifi');
    } catch (err) {
      runtime.setWifiConnectionState('error');
      runtime.pushError(mapCaughtException(err, 'wifi', 'ESP_DEVICE_UNAVAILABLE'));
    }
  }

  async disconnectWifi(): Promise<void> {
    const runtime = useRuntimeStore.getState();
    try {
      await wifiManager.disconnect();
      runtime.setWifiConnectionState('disconnected');
    } catch (err) {
      runtime.pushError(mapCaughtException(err, 'wifi'));
    }
  }

  async startWifiDiscovery(): Promise<void> {
    const runtime = useRuntimeStore.getState();
    const { wifi } = useSettingsStore.getState();
    runtime.clearDiscoveredWifiDevices();
    runtime.setIsDiscoveringWifi(true);
    try {
      await wifiManager.startDiscovery(wifi.discoveryServiceType, wifi.discoveryBroadcastPort);
    } catch (err) {
      runtime.setIsDiscoveringWifi(false);
      runtime.pushError(mapCaughtException(err, 'wifi'));
    }
  }

  async stopWifiDiscovery(): Promise<void> {
    const runtime = useRuntimeStore.getState();
    runtime.setIsDiscoveringWifi(false);
    try {
      await wifiManager.stopDiscovery();
    } catch {
      // Ignore stop errors
    }
  }

  async runDiagnostics(transport?: TransportType): Promise<void> {
    const runtime = useRuntimeStore.getState();
    const target = transport ?? runtime.activeTransport;
    runtime.setIsRunningDiagnostics(true);
    try {
      const diag = await espDeviceManager.runDiagnostics(target);
      runtime.setLastDiagnostics(diag);
    } catch (err) {
      runtime.pushError(mapCaughtException(err, target));
    } finally {
      runtime.setIsRunningDiagnostics(false);
    }
  }

  /**
   * Hardware Calibration & Edge Color Test Mode (Section 7D: "Test extracted colors").
   * Previews the calibration pattern on the UI perimeter monitor and dispatches
   * real packets to the connected ESP controller if a transport is connected.
   */
  startCalibrationPattern(pattern: CalibrationPatternId): void {
    this.stopCalibrationPattern();
    const runtime = useRuntimeStore.getState();
    runtime.setActiveCalibrationPattern(pattern);
    this.calibrationPhase = 0;

    const tick = () => {
      const settings = useSettingsStore.getState();
      const frame = edgeExtractionManager.generateCalibrationFrame(
        pattern,
        settings.edges,
        this.calibrationPhase
      );
      this.calibrationPhase += 1;

      useRuntimeStore.getState().setEdgePreview({
        rgbFlat: frame.rgbFlat,
        counts: frame.counts,
        edgeOrder: frame.edgeOrder,
        frameSequence: this.calibrationPhase & 0xff,
        changedZones: Math.floor(frame.rgbFlat.length / 3),
        processingTimeUs: 120,
      });

      const rt = useRuntimeStore.getState();
      const isConnected =
        (rt.activeTransport === 'usb' && rt.usbConnectionState === 'connected') ||
        (rt.activeTransport === 'wifi' && rt.wifiConnectionState === 'connected');

      if (SyncBoxNative.isAvailable && isConnected) {
        void transmissionEngine
          .sendCalibrationFrame(frame.rgbFlat, settings.transmission)
          .catch(() => {});
      }
    };

    tick();
    const animated = pattern === 'perimeter_spectrum' || pattern === 'chase_index';
    if (animated) {
      this.calibrationTimer = setInterval(tick, 110);
    }
  }

  stopCalibrationPattern(): void {
    if (this.calibrationTimer) {
      clearInterval(this.calibrationTimer);
      this.calibrationTimer = null;
    }
    const runtime = useRuntimeStore.getState();
    if (runtime.activeCalibrationPattern !== null) {
      runtime.setActiveCalibrationPattern(null);
      if (runtime.captureState !== 'capturing') {
        runtime.setEdgePreview(null);
      }
    }
  }
}

export const syncBoxOrchestrator = new SyncBoxOrchestrator();
