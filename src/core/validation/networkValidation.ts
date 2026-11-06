/**
 * Strict validation utilities for network endpoints, serial parameters,
 * protocol byte sequences, and edge LED extraction bounds.
 */

export interface ValidationOutcome {
  valid: boolean;
  error?: string;
}

const IPV4_REGEX =
  /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/;

const MDNS_OR_HOSTNAME_REGEX =
  /^(?=.{1,253}$)([a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/;

export function validateEspHost(host: string): ValidationOutcome {
  const trimmed = host.trim();
  if (!trimmed) {
    return { valid: false, error: 'Host address cannot be empty.' };
  }
  if (trimmed === '0.0.0.0' || trimmed === '255.255.255.255') {
    return {
      valid: false,
      error: 'Unicast ESP IPv4 address required (cannot use 0.0.0.0 or 255.255.255.255 as target host).',
    };
  }
  if (IPV4_REGEX.test(trimmed)) {
    return { valid: true };
  }
  if (MDNS_OR_HOSTNAME_REGEX.test(trimmed)) {
    return { valid: true };
  }
  return {
    valid: false,
    error: `Invalid host "${trimmed}". Enter an IPv4 address (e.g. 192.168.1.50) or .local hostname.`,
  };
}

export function validatePort(port: number): ValidationOutcome {
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return {
      valid: false,
      error: `Port ${port} is out of range. Valid TCP/UDP ports are 1–65535.`,
    };
  }
  return { valid: true };
}

export const SUPPORTED_BAUD_RATES = [
  57600,
  115200,
  230400,
  460800,
  500000,
  921600,
  1000000,
  1500000,
  2000000,
] as const;

export function validateBaudRate(baudRate: number): ValidationOutcome {
  if (!Number.isInteger(baudRate) || baudRate < 9600 || baudRate > 4000000) {
    return {
      valid: false,
      error: 'Baud rate must be an integer between 9,600 and 4,000,000 bps.',
    };
  }
  return { valid: true };
}

/**
 * Parses space/comma-separated hex bytes (e.g. "AA 55" or "0x41, 0x64, 0x61")
 * into a validated byte array [0..255].
 */
export function parseHexByteSequence(input: string): {
  valid: boolean;
  bytes: number[];
  error?: string;
} {
  const cleaned = input.trim();
  if (!cleaned) {
    return { valid: true, bytes: [] };
  }
  const tokens = cleaned.split(/[\s,]+/).filter(Boolean);
  const bytes: number[] = [];
  for (const token of tokens) {
    const normalized = token.toLowerCase().startsWith('0x') ? token.slice(2) : token;
    if (!/^[0-9a-fA-F]{1,2}$/.test(normalized)) {
      return {
        valid: false,
        bytes: [],
        error: `Invalid hex byte "${token}". Use 2-digit hex values such as "AA 55" or "0x41 0x64".`,
      };
    }
    bytes.push(parseInt(normalized, 16));
  }
  if (bytes.length > 16) {
    return {
      valid: false,
      bytes: [],
      error: 'Framing byte sequence cannot exceed 16 bytes.',
    };
  }
  return { valid: true, bytes };
}

export function formatHexByteSequence(bytes: readonly number[]): string {
  return bytes
    .map((b) => (b & 0xff).toString(16).toUpperCase().padStart(2, '0'))
    .join(' ');
}

export function clampNumber(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}
