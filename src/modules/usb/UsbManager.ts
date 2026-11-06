import {
  SyncBoxNative,
  type ConnectionDiagnosticsResult,
  type UsbDeviceInfo,
  type UsbSerialParams,
  type UsbStateEvent,
} from 'syncbox-native';
import {
  createStructuredError,
  mapCaughtException,
} from '@/core/errors/SyncBoxError';
import { validateBaudRate } from '@/core/validation/networkValidation';

/**
 * Module 4: USB Communication Manager
 *
 * Wraps Android native USB Host (`UsbManager`) enumeration, runtime device
 * permission negotiation, supported ESP USB-UART bridge verification,
 * serial parameter configuration, and bulk-endpoint health diagnostics.
 */
export class UsbManager {
  async scanDevices(): Promise<UsbDeviceInfo[]> {
    try {
      return await SyncBoxNative.listUsbDevicesAsync();
    } catch (err) {
      throw mapCaughtException(err, 'usb');
    }
  }

  async connect(device: UsbDeviceInfo, params: UsbSerialParams): Promise<UsbStateEvent> {
    if (!device.isSupportedEspBridge) {
      throw createStructuredError(
        'USB_UNSUPPORTED_DEVICE',
        'usb',
        `USB device "${device.productName ?? device.deviceName}" (VID 0x${device.vendorId
          .toString(16)
          .toUpperCase()
          .padStart(4, '0')} / PID 0x${device.productId
          .toString(16)
          .toUpperCase()
          .padStart(4, '0')}) is not a recognized ESP serial controller.`
      );
    }

    const baudValidation = validateBaudRate(params.baudRate);
    if (!baudValidation.valid) {
      throw createStructuredError('TRANSMISSION_FAILURE', 'usb', baudValidation.error);
    }

    try {
      if (!device.hasPermission) {
        const granted = await SyncBoxNative.requestUsbPermissionAsync(device.deviceId);
        if (!granted) {
          throw createStructuredError(
            'USB_PERMISSION_DENIED',
            'usb',
            `Android USB permission was denied for ${device.productName ?? device.deviceName}.`
          );
        }
      }

      return await SyncBoxNative.connectUsbDeviceAsync(device.deviceId, params);
    } catch (err) {
      throw mapCaughtException(err, 'usb', 'USB_DISCONNECTED');
    }
  }

  async disconnect(): Promise<void> {
    try {
      await SyncBoxNative.disconnectUsbDeviceAsync();
    } catch (err) {
      throw mapCaughtException(err, 'usb');
    }
  }

  async applySerialParams(params: UsbSerialParams): Promise<void> {
    const baudValidation = validateBaudRate(params.baudRate);
    if (!baudValidation.valid) {
      throw createStructuredError('TRANSMISSION_FAILURE', 'usb', baudValidation.error);
    }
    try {
      await SyncBoxNative.updateUsbParamsAsync(params);
    } catch (err) {
      throw mapCaughtException(err, 'usb');
    }
  }

  async runDiagnostics(): Promise<ConnectionDiagnosticsResult> {
    try {
      return await SyncBoxNative.runConnectionDiagnosticsAsync('usb');
    } catch (err) {
      throw mapCaughtException(err, 'usb');
    }
  }
}

export const usbManager = new UsbManager();
