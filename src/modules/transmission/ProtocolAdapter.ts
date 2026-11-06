import type {
  ChannelOrder,
  ChecksumMode,
  LengthFieldFormat,
  NativeProtocolAdapterConfig,
} from 'syncbox-native';

export interface EdgeFramePayload {
  sequence: number;
  zoneCount: number;
  /** Flat RGB bytes [R0, G0, B0, R1, G1, B1, ...] of length zoneCount * 3 */
  rgbFlat: readonly number[];
}

export interface EdgeDeltaEntry {
  zoneIndex: number;
  r: number;
  g: number;
  b: number;
}

export interface EdgeDeltaPayload {
  sequence: number;
  totalZones: number;
  changes: readonly EdgeDeltaEntry[];
}

export interface DecodedDeviceMessage {
  type: 'ack' | 'pong' | 'status' | 'unknown';
  firmwareVersion?: string;
  rawBytes: Uint8Array;
}

/**
 * Pluggable ESP Communication Protocol Adapter Contract.
 *
 * SyncBox intentionally avoids locking into a rigid, final packet specification.
 * Once the ESP firmware wire format is finalized, either configure
 * `NativeProtocolAdapterConfig` (executed natively in Kotlin with zero JS bridge cost)
 * or register a custom `EspProtocolAdapter` implementation in `protocolAdapterRegistry`.
 */
export interface EspProtocolAdapter {
  readonly id: string;
  readonly name: string;
  readonly supportsSparseDelta: boolean;

  encodeFullFrame(payload: EdgeFramePayload): Uint8Array;
  encodeDeltaFrame?(payload: EdgeDeltaPayload): Uint8Array;
  encodeHeartbeat?(): Uint8Array;
  decodeDeviceResponse?(bytes: Uint8Array): DecodedDeviceMessage | null;
}

export function computeChecksumBytes(
  mode: ChecksumMode,
  data: Uint8Array,
  startOffset = 0,
  endExclusive = data.length
): number[] {
  switch (mode) {
    case 'none':
      return [];
    case 'xor8': {
      let xor = 0;
      for (let i = startOffset; i < endExclusive; i += 1) {
        xor ^= data[i]!;
      }
      return [xor & 0xff];
    }
    case 'sum8': {
      let sum = 0;
      for (let i = startOffset; i < endExclusive; i += 1) {
        sum = (sum + data[i]!) & 0xff;
      }
      return [sum];
    }
    case 'crc8': {
      // Polynomial 0x07 (SMBus / standard 8-bit CRC)
      let crc = 0x00;
      for (let i = startOffset; i < endExclusive; i += 1) {
        crc ^= data[i]!;
        for (let bit = 0; bit < 8; bit += 1) {
          if ((crc & 0x80) !== 0) {
            crc = ((crc << 1) ^ 0x07) & 0xff;
          } else {
            crc = (crc << 1) & 0xff;
          }
        }
      }
      return [crc];
    }
    case 'crc16_ccitt': {
      // CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF)
      let crc = 0xffff;
      for (let i = startOffset; i < endExclusive; i += 1) {
        crc ^= data[i]! << 8;
        for (let bit = 0; bit < 8; bit += 1) {
          if ((crc & 0x8000) !== 0) {
            crc = ((crc << 1) ^ 0x1021) & 0xffff;
          } else {
            crc = (crc << 1) & 0xffff;
          }
        }
      }
      return [(crc >> 8) & 0xff, crc & 0xff];
    }
  }
}

function writeChannelOrderedTriplet(
  target: Uint8Array,
  offset: number,
  r: number,
  g: number,
  b: number,
  order: ChannelOrder
): void {
  switch (order) {
    case 'RGB':
      target[offset] = r & 0xff;
      target[offset + 1] = g & 0xff;
      target[offset + 2] = b & 0xff;
      break;
    case 'GRB':
      target[offset] = g & 0xff;
      target[offset + 1] = r & 0xff;
      target[offset + 2] = b & 0xff;
      break;
    case 'BGR':
      target[offset] = b & 0xff;
      target[offset + 1] = g & 0xff;
      target[offset + 2] = r & 0xff;
      break;
  }
}

function formatLengthBytes(format: LengthFieldFormat, byteLen: number): number[] {
  switch (format) {
    case 'none':
      return [];
    case 'u8':
      return [byteLen & 0xff];
    case 'u16_le':
      return [byteLen & 0xff, (byteLen >> 8) & 0xff];
    case 'u16_be':
      return [(byteLen >> 8) & 0xff, byteLen & 0xff];
  }
}

/**
 * Configurable binary frame adapter mirroring Kotlin's `ConfigurableBinaryProtocolAdapter`.
 */
export class ConfigurableBinaryProtocolAdapter implements EspProtocolAdapter {
  readonly id: string;
  readonly name = 'Configurable Binary Frame Adapter';
  private config: NativeProtocolAdapterConfig;

  constructor(config: NativeProtocolAdapterConfig) {
    this.id = config.adapterId || 'configurable_binary';
    this.config = config;
  }

  get supportsSparseDelta(): boolean {
    return this.config.deltaFrameOpcode !== null;
  }

  updateConfig(config: NativeProtocolAdapterConfig): void {
    this.config = config;
  }

  encodeFullFrame(payload: EdgeFramePayload): Uint8Array {
    const zoneCount = Math.max(0, Math.min(payload.zoneCount, Math.floor(payload.rgbFlat.length / 3)));
    const bodyByteLen = zoneCount * 3;
    const header: number[] = [...this.config.preambleBytes];

    if (this.config.fullFrameOpcode !== null) {
      header.push(this.config.fullFrameOpcode & 0xff);
    }
    if (this.config.includeSequenceByte) {
      header.push(payload.sequence & 0xff);
    }
    if (this.config.includeZoneCountHeader) {
      header.push(zoneCount & 0xff, (zoneCount >> 8) & 0xff);
    }
    header.push(...formatLengthBytes(this.config.lengthFieldFormat, bodyByteLen));

    const tempBuffer = new Uint8Array(header.length + bodyByteLen + 8);
    tempBuffer.set(header, 0);

    let writePos = header.length;
    for (let z = 0; z < zoneCount; z += 1) {
      const src = z * 3;
      writeChannelOrderedTriplet(
        tempBuffer,
        writePos,
        payload.rgbFlat[src] ?? 0,
        payload.rgbFlat[src + 1] ?? 0,
        payload.rgbFlat[src + 2] ?? 0,
        this.config.channelOrder
      );
      writePos += 3;
    }

    const checksum = computeChecksumBytes(this.config.checksumMode, tempBuffer, 0, writePos);
    for (const b of checksum) {
      tempBuffer[writePos++] = b;
    }
    for (const b of this.config.postambleBytes) {
      tempBuffer[writePos++] = b & 0xff;
    }

    return tempBuffer.subarray(0, writePos);
  }

  encodeDeltaFrame(payload: EdgeDeltaPayload): Uint8Array {
    const use16BitIndex = payload.totalZones > 255;
    const entrySize = (use16BitIndex ? 2 : 1) + 3;
    const bodyByteLen = payload.changes.length * entrySize;
    const header: number[] = [...this.config.preambleBytes];

    if (this.config.deltaFrameOpcode !== null) {
      header.push(this.config.deltaFrameOpcode & 0xff);
    }
    if (this.config.includeSequenceByte) {
      header.push(payload.sequence & 0xff);
    }
    if (this.config.includeZoneCountHeader) {
      const c = payload.changes.length;
      header.push(c & 0xff, (c >> 8) & 0xff);
    }
    header.push(...formatLengthBytes(this.config.lengthFieldFormat, bodyByteLen));

    const tempBuffer = new Uint8Array(header.length + bodyByteLen + 8);
    tempBuffer.set(header, 0);
    let writePos = header.length;

    for (const change of payload.changes) {
      if (use16BitIndex) {
        tempBuffer[writePos++] = change.zoneIndex & 0xff;
        tempBuffer[writePos++] = (change.zoneIndex >> 8) & 0xff;
      } else {
        tempBuffer[writePos++] = change.zoneIndex & 0xff;
      }
      writeChannelOrderedTriplet(
        tempBuffer,
        writePos,
        change.r,
        change.g,
        change.b,
        this.config.channelOrder
      );
      writePos += 3;
    }

    const checksum = computeChecksumBytes(this.config.checksumMode, tempBuffer, 0, writePos);
    for (const b of checksum) {
      tempBuffer[writePos++] = b;
    }
    for (const b of this.config.postambleBytes) {
      tempBuffer[writePos++] = b & 0xff;
    }

    return tempBuffer.subarray(0, writePos);
  }

  encodeHeartbeat(): Uint8Array {
    return Uint8Array.from(this.config.heartbeatPayloadBytes.map((b) => b & 0xff));
  }

  decodeDeviceResponse(bytes: Uint8Array): DecodedDeviceMessage | null {
    if (bytes.length === 0) return null;
    const ascii = Array.from(bytes)
      .map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : ''))
      .join('');
    if (ascii.startsWith('PONG')) {
      return { type: 'pong', firmwareVersion: ascii.slice(4).trim() || undefined, rawBytes: bytes };
    }
    if (ascii.startsWith('ACK')) {
      return { type: 'ack', rawBytes: bytes };
    }
    return { type: 'unknown', rawBytes: bytes };
  }
}

/**
 * Unframed raw channel-ordered RGB byte stream adapter.
 */
export class RawRgbStreamProtocolAdapter implements EspProtocolAdapter {
  readonly id = 'raw_rgb';
  readonly name = 'Raw Unframed RGB Stream';
  readonly supportsSparseDelta = false;
  private channelOrder: ChannelOrder;

  constructor(channelOrder: ChannelOrder = 'RGB') {
    this.channelOrder = channelOrder;
  }

  setChannelOrder(order: ChannelOrder): void {
    this.channelOrder = order;
  }

  encodeFullFrame(payload: EdgeFramePayload): Uint8Array {
    const zoneCount = Math.max(0, Math.min(payload.zoneCount, Math.floor(payload.rgbFlat.length / 3)));
    const out = new Uint8Array(zoneCount * 3);
    for (let z = 0; z < zoneCount; z += 1) {
      const src = z * 3;
      writeChannelOrderedTriplet(
        out,
        src,
        payload.rgbFlat[src] ?? 0,
        payload.rgbFlat[src + 1] ?? 0,
        payload.rgbFlat[src + 2] ?? 0,
        this.channelOrder
      );
    }
    return out;
  }
}

export class ProtocolAdapterRegistry {
  private customAdapters = new Map<string, EspProtocolAdapter>();

  registerCustomAdapter(adapter: EspProtocolAdapter): void {
    this.customAdapters.set(adapter.id, adapter);
  }

  unregisterCustomAdapter(id: string): void {
    this.customAdapters.delete(id);
  }

  getCustomAdapter(id: string): EspProtocolAdapter | undefined {
    return this.customAdapters.get(id);
  }

  listRegisteredCustomAdapters(): EspProtocolAdapter[] {
    return Array.from(this.customAdapters.values());
  }

  resolveAdapter(config: NativeProtocolAdapterConfig): EspProtocolAdapter {
    if (config.mode === 'js_passthrough') {
      const custom = this.customAdapters.get(config.adapterId);
      if (custom) return custom;
    }
    if (config.mode === 'raw_rgb') {
      return new RawRgbStreamProtocolAdapter(config.channelOrder);
    }
    return new ConfigurableBinaryProtocolAdapter(config);
  }
}

export const protocolAdapterRegistry = new ProtocolAdapterRegistry();
