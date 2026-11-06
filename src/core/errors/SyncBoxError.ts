import type { NativeErrorEvent } from 'syncbox-native';

export type SyncBoxErrorCode =
  | 'CAPTURE_PERMISSION_DENIED'
  | 'MEDIA_PROJECTION_TERMINATED'
  | 'USB_PERMISSION_DENIED'
  | 'USB_DISCONNECTED'
  | 'USB_UNSUPPORTED_DEVICE'
  | 'WIFI_DISCONNECTED'
  | 'ESP_DEVICE_UNAVAILABLE'
  | 'INVALID_IP_ADDRESS'
  | 'INVALID_PORT'
  | 'TRANSMISSION_FAILURE'
  | 'BACKGROUND_EXECUTION_RESTRICTED'
  | 'SESSION_RECOVERY_NOTICE'
  | 'NATIVE_MODULE_UNAVAILABLE'
  | 'UNKNOWN_ERROR';

export type ErrorSubsystem =
  | 'capture'
  | 'processing'
  | 'usb'
  | 'wifi'
  | 'transmission'
  | 'system';

export type ErrorSeverity = 'info' | 'warning' | 'error';

export interface StructuredAppError {
  id: string;
  code: SyncBoxErrorCode;
  subsystem: ErrorSubsystem;
  severity: ErrorSeverity;
  title: string;
  message: string;
  recoveryHint: string;
  recoverable: boolean;
  timestamp: number;
}

const ERROR_CATALOG: Record<
  SyncBoxErrorCode,
  {
    title: string;
    severity: ErrorSeverity;
    defaultHint: string;
    recoverable: boolean;
  }
> = {
  CAPTURE_PERMISSION_DENIED: {
    title: 'Screen Capture Permission Denied',
    severity: 'warning',
    defaultHint:
      'Tap "Start Capture" again and approve Android\'s system screen recording prompt to allow SyncBox to sample edge pixels.',
    recoverable: true,
  },
  MEDIA_PROJECTION_TERMINATED: {
    title: 'Screen Capture Stopped by Android',
    severity: 'warning',
    defaultHint:
      'Android revoked or ended the active MediaProjection session (screen lock, resolution security policy, or notification stop). Restart capture to resume.',
    recoverable: true,
  },
  USB_PERMISSION_DENIED: {
    title: 'USB Hardware Access Denied',
    severity: 'warning',
    defaultHint:
      'Grant USB device access when prompted, or reconnect the OTG cable and tap "Connect" in Device Management.',
    recoverable: true,
  },
  USB_DISCONNECTED: {
    title: 'USB Device Disconnected',
    severity: 'warning',
    defaultHint:
      'Verify your USB-C OTG adapter and data-capable USB cable. SyncBox will reconnect automatically when re-attached if Auto-Reconnect is enabled.',
    recoverable: true,
  },
  USB_UNSUPPORTED_DEVICE: {
    title: 'Unsupported USB Device',
    severity: 'error',
    defaultHint:
      'Connected USB device does not expose a supported ESP serial interface (Espressif Native USB, CP210x, CH340/CH9102, FTDI, PL2303, or CDC-ACM).',
    recoverable: false,
  },
  WIFI_DISCONNECTED: {
    title: 'Wi-Fi Link Interrupted',
    severity: 'warning',
    defaultHint:
      'Ensure your Android phone is connected to the same 2.4 GHz / LAN subnet as the ESP controller (or ESP SoftAP).',
    recoverable: true,
  },
  ESP_DEVICE_UNAVAILABLE: {
    title: 'ESP Controller Unreachable',
    severity: 'error',
    defaultHint:
      'Confirm the ESP board is powered on, listening on the configured port, and not blocked by router client isolation.',
    recoverable: true,
  },
  INVALID_IP_ADDRESS: {
    title: 'Invalid ESP IP Address or Hostname',
    severity: 'error',
    defaultHint:
      'Enter a valid IPv4 address (e.g. 192.168.1.120 or 192.168.4.1) or an mDNS hostname ending in .local.',
    recoverable: true,
  },
  INVALID_PORT: {
    title: 'Invalid Network Port',
    severity: 'error',
    defaultHint: 'Specify a valid UDP/TCP port number between 1 and 65535 (e.g. 21324 or 4210).',
    recoverable: true,
  },
  TRANSMISSION_FAILURE: {
    title: 'Data Transmission Error',
    severity: 'error',
    defaultHint:
      'Repeated packet write errors occurred. Lower transmission frequency or check USB baud rate / Wi-Fi signal quality.',
    recoverable: true,
  },
  BACKGROUND_EXECUTION_RESTRICTED: {
    title: 'Background Execution Restricted',
    severity: 'warning',
    defaultHint:
      'Android battery optimization interfered with foreground capture. Set SyncBox Battery Usage to "Unrestricted" in Android App Info.',
    recoverable: true,
  },
  SESSION_RECOVERY_NOTICE: {
    title: 'Session Restored',
    severity: 'info',
    defaultHint:
      'SyncBox recovered your previous hardware & edge configuration. Re-approve screen capture when ready to resume live sync.',
    recoverable: true,
  },
  NATIVE_MODULE_UNAVAILABLE: {
    title: 'Android Native Engine Required',
    severity: 'error',
    defaultHint:
      'Run SyncBox using an Expo Android Development Build (`npx expo run:android`) or EAS APK/AAB so Kotlin MediaProjection & USB Host modules are loaded.',
    recoverable: false,
  },
  UNKNOWN_ERROR: {
    title: 'Unexpected System Error',
    severity: 'error',
    defaultHint: 'Inspect connection diagnostics or restart the active session.',
    recoverable: true,
  },
};

let errorSeq = 0;

export function createStructuredError(
  code: SyncBoxErrorCode,
  subsystem: ErrorSubsystem,
  detailMessage?: string,
  overrideHint?: string
): StructuredAppError {
  errorSeq += 1;
  const meta = ERROR_CATALOG[code] ?? ERROR_CATALOG.UNKNOWN_ERROR;
  return {
    id: `err_${Date.now()}_${errorSeq}`,
    code,
    subsystem,
    severity: meta.severity,
    title: meta.title,
    message: detailMessage && detailMessage.trim().length > 0 ? detailMessage : meta.title,
    recoveryHint: overrideHint ?? meta.defaultHint,
    recoverable: meta.recoverable,
    timestamp: Date.now(),
  };
}

export function mapNativeErrorEvent(event: NativeErrorEvent): StructuredAppError {
  const knownCodes: Set<string> = new Set<string>(Object.keys(ERROR_CATALOG));
  const normalizedCode: SyncBoxErrorCode = knownCodes.has(event.code)
    ? (event.code as SyncBoxErrorCode)
    : 'UNKNOWN_ERROR';

  return createStructuredError(normalizedCode, event.subsystem, event.message);
}

export function mapCaughtException(
  err: unknown,
  subsystem: ErrorSubsystem,
  fallbackCode: SyncBoxErrorCode = 'UNKNOWN_ERROR'
): StructuredAppError {
  if (err && typeof err === 'object' && 'code' in err && 'recoveryHint' in err) {
    return err as StructuredAppError;
  }

  const rawMessage = err instanceof Error ? err.message : String(err);

  if (rawMessage.includes('SyncBoxNative') || rawMessage.includes('UnavailabilityError')) {
    return createStructuredError('NATIVE_MODULE_UNAVAILABLE', 'system', rawMessage);
  }
  if (/permission.*denied|RESULT_CANCELED/i.test(rawMessage)) {
    return createStructuredError(
      subsystem === 'usb' ? 'USB_PERMISSION_DENIED' : 'CAPTURE_PERMISSION_DENIED',
      subsystem,
      rawMessage
    );
  }
  if (/ForegroundServiceStartNotAllowed|BackgroundService/i.test(rawMessage)) {
    return createStructuredError('BACKGROUND_EXECUTION_RESTRICTED', subsystem, rawMessage);
  }
  if (/ECONNREFUSED|ENETUNREACH|EHOSTUNREACH|SocketTimeoutException/i.test(rawMessage)) {
    return createStructuredError('ESP_DEVICE_UNAVAILABLE', subsystem, rawMessage);
  }

  return createStructuredError(fallbackCode, subsystem, rawMessage);
}
