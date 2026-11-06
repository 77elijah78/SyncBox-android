import {
  SyncBoxNative,
  type ConnectionDiagnosticsResult,
  type TransportType,
  type UsbDeviceInfo,
  type UsbSerialParams,
  type WifiConnectionParams,
} from 'syncbox-native';
import { usbManager } from '@/modules/usb/UsbManager';
import { wifiManager } from '@/modules/wifi/WifiManager';

/**
 * Module 6: ESP Device Manager
 *
 * Provides a unified hardware control interface over USB Host and Wi-Fi transports,
 * enabling clean transport switching, active link selection, and diagnostics.
 */
export class EspDeviceManager {
  async switchTransport(nextTransport: TransportType): Promise<void> {
    await SyncBoxNative.setActiveTransportAsync(nextTransport);
  }

  async connectUsb(device: UsbDeviceInfo, params: UsbSerialParams): Promise<void> {
    await SyncBoxNative.setActiveTransportAsync('usb');
    await usbManager.connect(device, params);
  }

  async connectWifi(params: WifiConnectionParams): Promise<void> {
    await SyncBoxNative.setActiveTransportAsync('wifi');
    await wifiManager.connect(params);
  }

  async disconnectActive(transport: TransportType): Promise<void> {
    if (transport === 'usb') {
      await usbManager.disconnect();
    } else {
      await wifiManager.disconnect();
    }
  }

  async runDiagnostics(transport: TransportType): Promise<ConnectionDiagnosticsResult> {
    return transport === 'usb'
      ? usbManager.runDiagnostics()
      : wifiManager.runDiagnostics();
  }
}

export const espDeviceManager = new EspDeviceManager();
