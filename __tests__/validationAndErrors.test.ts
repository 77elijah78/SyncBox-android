import {
  createStructuredError,
  mapCaughtException,
  mapNativeErrorEvent,
} from '@/core/errors/SyncBoxError';
import {
  formatHexByteSequence,
  parseHexByteSequence,
  validateBaudRate,
  validateEspHost,
  validatePort,
} from '@/core/validation/networkValidation';

describe('Network Validation & Structured Error Handling', () => {
  test('validates IPv4 addresses and .local mDNS hostnames while rejecting invalid targets', () => {
    expect(validateEspHost('192.168.1.120').valid).toBe(true);
    expect(validateEspHost('192.168.4.1').valid).toBe(true);
    expect(validateEspHost('syncbox-esp32.local').valid).toBe(true);

    expect(validateEspHost('').valid).toBe(false);
    expect(validateEspHost('0.0.0.0').valid).toBe(false);
    expect(validateEspHost('255.255.255.255').valid).toBe(false);
    expect(validateEspHost('999.168.1.1').valid).toBe(false);
    expect(validateEspHost('not_a_host').valid).toBe(false);
  });

  test('validates TCP/UDP ports and UART baud rates', () => {
    expect(validatePort(21324).valid).toBe(true);
    expect(validatePort(1).valid).toBe(true);
    expect(validatePort(65535).valid).toBe(true);
    expect(validatePort(0).valid).toBe(false);
    expect(validatePort(70000).valid).toBe(false);

    expect(validateBaudRate(921600).valid).toBe(true);
    expect(validateBaudRate(4800).valid).toBe(false);
  });

  test('parses and formats hex byte framing sequences cleanly', () => {
    const parsed = parseHexByteSequence('0x53, 42, aa');
    expect(parsed.valid).toBe(true);
    expect(parsed.bytes).toEqual([0x53, 0x42, 0xaa]);
    expect(formatHexByteSequence(parsed.bytes)).toBe('53 42 AA');

    expect(parseHexByteSequence('ZZ 12').valid).toBe(false);
  });

  test('maps native hardware errors into actionable recovery hints', () => {
    const captureDenied = mapCaughtException(
      new Error('RESULT_CANCELED: user denied permission'),
      'capture'
    );
    expect(captureDenied.code).toBe('CAPTURE_PERMISSION_DENIED');
    expect(captureDenied.recoveryHint).toContain('Start Capture');

    const unreachable = mapCaughtException(
      new Error('java.net.SocketTimeoutException: connect timed out'),
      'wifi'
    );
    expect(unreachable.code).toBe('ESP_DEVICE_UNAVAILABLE');

    const nativeEvent = mapNativeErrorEvent({
      code: 'USB_DISCONNECTED',
      subsystem: 'usb',
      message: 'Cable detached',
      recoverable: true,
      timestamp: Date.now(),
    });
    expect(nativeEvent.code).toBe('USB_DISCONNECTED');

    const usbUnsupported = createStructuredError('USB_UNSUPPORTED_DEVICE', 'usb');
    expect(usbUnsupported.recoverable).toBe(false);
  });
});
