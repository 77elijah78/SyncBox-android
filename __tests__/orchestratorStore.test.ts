import { createStructuredError } from '@/core/errors/SyncBoxError';
import { syncBoxOrchestrator } from '@/modules/runtime/SyncBoxOrchestrator';
import { useRuntimeStore } from '@/modules/runtime/useRuntimeStore';
import { countTotalEnabledLeds } from '@/modules/settings/defaultSettings';
import { useSettingsStore } from '@/modules/settings/useSettingsStore';

describe('Zustand Settings, Runtime Store & Orchestrator Integration', () => {
  beforeEach(() => {
    syncBoxOrchestrator.stopCalibrationPattern();
    useSettingsStore.getState().resetToDefaults();
    useRuntimeStore.getState().clearErrors();
    useRuntimeStore.getState().clearDiscoveredWifiDevices();
  });

  test('clamps settings parameters within hardware-safe bounds', () => {
    const store = useSettingsStore.getState();
    store.updateProcessing({ targetFps: 140, gamma: 5.0, smoothingAlpha: -1 });
    store.updateEdgeSegment('top', { ledCount: 999, insetPercent: 45, depthPercent: 80 });

    const next = useSettingsStore.getState();
    expect(next.processing.targetFps).toBe(60);
    expect(next.processing.gamma).toBe(3.2);
    expect(next.processing.smoothingAlpha).toBe(0);
    expect(next.edges.top.ledCount).toBe(256);
    expect(next.edges.top.insetPercent).toBe(25);
    expect(next.edges.top.depthPercent).toBe(35);
  });

  test('deduplicates rapid identical errors and upserts mDNS/UDP discovered devices', () => {
    const rt = useRuntimeStore.getState();
    const err1 = createStructuredError('WIFI_DISCONNECTED', 'wifi', 'Link lost');
    const err2 = { ...err1, id: 'err_dup', timestamp: err1.timestamp + 100 };

    rt.pushError(err1);
    rt.pushError(err2);
    expect(useRuntimeStore.getState().errors).toHaveLength(1);

    rt.upsertDiscoveredWifiDevice({
      id: '1',
      name: 'ESP32 Living Room',
      host: '192.168.1.88',
      port: 21324,
      protocol: 'udp',
      discoverySource: 'mdns',
      rssiOrLatencyMs: 3,
      firmwareHint: 'v1.0',
      discoveredAt: 100,
    });
    rt.upsertDiscoveredWifiDevice({
      id: '1_updated',
      name: 'ESP32 Living Room Pro',
      host: '192.168.1.88',
      port: 21324,
      protocol: 'udp',
      discoverySource: 'udp_probe',
      rssiOrLatencyMs: 2,
      firmwareHint: 'v1.1',
      discoveredAt: 200,
    });

    const discovered = useRuntimeStore.getState().discoveredWifiDevices;
    expect(discovered).toHaveLength(1);
    expect(discovered[0]!.name).toBe('ESP32 Living Room Pro');
  });

  test('runs and cleans up hardware LED calibration patterns cleanly', () => {
    const total = countTotalEnabledLeds(useSettingsStore.getState().edges);
    syncBoxOrchestrator.startCalibrationPattern('neutral_white');

    const rtAfterStart = useRuntimeStore.getState();
    expect(rtAfterStart.activeCalibrationPattern).toBe('neutral_white');
    expect(rtAfterStart.edgePreview).not.toBeNull();
    expect(rtAfterStart.edgePreview!.rgbFlat).toHaveLength(total * 3);

    syncBoxOrchestrator.stopCalibrationPattern();
    expect(useRuntimeStore.getState().activeCalibrationPattern).toBeNull();
  });
});
