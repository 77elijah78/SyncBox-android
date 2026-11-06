import {
  SyncBoxNative,
  type ConnectionDiagnosticsResult,
  type WifiConnectionParams,
  type WifiStateEvent,
} from 'syncbox-native';
import {
  createStructuredError,
  mapCaughtException,
} from '@/core/errors/SyncBoxError';
import { validateEspHost, validatePort } from '@/core/validation/networkValidation';

/**
 * Module 5: Wi-Fi Communication Manager
 *
 * Manages low-latency UDP (`IPTOS_LOWDELAY`) and TCP (`TCP_NODELAY`) links
 * to the ESP device, validates endpoint parameters prior to socket creation,
 * and controls native mDNS (`NsdManager`) + UDP broadcast discovery.
 */
export class WifiManager {
  validateParams(params: WifiConnectionParams): void {
    const hostCheck = validateEspHost(params.host);
    if (!hostCheck.valid) {
      throw createStructuredError('INVALID_IP_ADDRESS', 'wifi', hostCheck.error);
    }

    const portCheck = validatePort(params.port);
    if (!portCheck.valid) {
      throw createStructuredError('INVALID_PORT', 'wifi', portCheck.error);
    }
  }

  async connect(params: WifiConnectionParams): Promise<WifiStateEvent> {
    this.validateParams(params);
    try {
      return await SyncBoxNative.connectWifiAsync({
        ...params,
        host: params.host.trim(),
      });
    } catch (err) {
      throw mapCaughtException(err, 'wifi', 'ESP_DEVICE_UNAVAILABLE');
    }
  }

  async disconnect(): Promise<void> {
    try {
      await SyncBoxNative.disconnectWifiAsync();
    } catch (err) {
      throw mapCaughtException(err, 'wifi');
    }
  }

  async startDiscovery(serviceType: string, broadcastPort: number): Promise<void> {
    const portCheck = validatePort(broadcastPort);
    if (!portCheck.valid) {
      throw createStructuredError('INVALID_PORT', 'wifi', portCheck.error);
    }
    try {
      await SyncBoxNative.startWifiDiscoveryAsync(
        serviceType.trim() || '_syncbox._udp.',
        broadcastPort
      );
    } catch (err) {
      throw mapCaughtException(err, 'wifi');
    }
  }

  async stopDiscovery(): Promise<void> {
    try {
      await SyncBoxNative.stopWifiDiscoveryAsync();
    } catch (err) {
      throw mapCaughtException(err, 'wifi');
    }
  }

  async runDiagnostics(): Promise<ConnectionDiagnosticsResult> {
    try {
      return await SyncBoxNative.runConnectionDiagnosticsAsync('wifi');
    } catch (err) {
      throw mapCaughtException(err, 'wifi');
    }
  }
}

export const wifiManager = new WifiManager();
