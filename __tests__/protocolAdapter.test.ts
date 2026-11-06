import { DEFAULT_PROTOCOL_ADAPTER_CONFIG } from '@/modules/settings/defaultSettings';
import {
  computeChecksumBytes,
  ConfigurableBinaryProtocolAdapter,
  protocolAdapterRegistry,
  RawRgbStreamProtocolAdapter,
  type EspProtocolAdapter,
} from '@/modules/transmission/ProtocolAdapter';

describe('Pluggable ESP Protocol Adapter Suite', () => {
  test('encodes configurable binary full frame with preamble, headers, GRB swap, and XOR8 checksum', () => {
    const adapter = new ConfigurableBinaryProtocolAdapter({
      ...DEFAULT_PROTOCOL_ADAPTER_CONFIG,
      preambleBytes: [0xaa, 0x55],
      fullFrameOpcode: 0x01,
      includeSequenceByte: true,
      includeZoneCountHeader: true,
      lengthFieldFormat: 'u16_le',
      channelOrder: 'GRB',
      checksumMode: 'xor8',
      postambleBytes: [0x7e],
    });

    const packet = adapter.encodeFullFrame({
      sequence: 7,
      zoneCount: 2,
      rgbFlat: [10, 20, 30, 40, 50, 60],
    });

    // Header: [AA, 55, opcode=01, seq=07, countLE=02,00, lenLE=06,00] -> 8 bytes
    // Body (GRB): [20, 10, 30, 50, 40, 60] -> 6 bytes
    // Checksum: XOR8 of first 14 bytes -> 1 byte
    // Postamble: [7E] -> 1 byte => total 16 bytes
    expect(packet).toHaveLength(16);
    expect(Array.from(packet.slice(0, 8))).toEqual([
      0xaa, 0x55, 0x01, 0x07, 0x02, 0x00, 0x06, 0x00,
    ]);
    expect(Array.from(packet.slice(8, 14))).toEqual([20, 10, 30, 50, 40, 60]);
    expect(packet[15]).toBe(0x7e);

    const expectedXor = computeChecksumBytes('xor8', packet, 0, 14)[0];
    expect(packet[14]).toBe(expectedXor);
  });

  test('encodes sparse delta frame for partial zone updates', () => {
    const adapter = new ConfigurableBinaryProtocolAdapter({
      ...DEFAULT_PROTOCOL_ADAPTER_CONFIG,
      preambleBytes: [0x53],
      deltaFrameOpcode: 0x02,
      includeSequenceByte: false,
      includeZoneCountHeader: true,
      lengthFieldFormat: 'none',
      channelOrder: 'RGB',
      checksumMode: 'crc8',
      postambleBytes: [],
    });

    const delta = adapter.encodeDeltaFrame({
      sequence: 1,
      totalZones: 76,
      changes: [{ zoneIndex: 12, r: 255, g: 128, b: 64 }],
    });

    // [0x53, 0x02, countLE=1,0, idx=12, 255, 128, 64, crc8] => 9 bytes
    expect(delta).toHaveLength(9);
    expect(Array.from(delta.slice(0, 8))).toEqual([
      0x53, 0x02, 0x01, 0x00, 12, 255, 128, 64,
    ]);
  });

  test('supports CRC16-CCITT and RawRgbStreamAdapter', () => {
    const asciiTest = new TextEncoder().encode('123456789');
    // Standard CRC-16/CCITT-FALSE check value for "123456789" is 0x29B1
    const crc16 = computeChecksumBytes('crc16_ccitt', asciiTest);
    expect(crc16).toEqual([0x29, 0xb1]);

    const raw = new RawRgbStreamProtocolAdapter('BGR');
    const encoded = raw.encodeFullFrame({
      sequence: 0,
      zoneCount: 1,
      rgbFlat: [11, 22, 33],
    });
    expect(Array.from(encoded)).toEqual([33, 22, 11]);
  });

  test('allows registering custom TypeScript EspProtocolAdapter in registry', () => {
    const customAdapter: EspProtocolAdapter = {
      id: 'esp_custom_v2',
      name: 'Custom Firmware Adapter',
      supportsSparseDelta: false,
      encodeFullFrame: (p) =>
        Uint8Array.from([0xfe, p.zoneCount, ...p.rgbFlat.slice(0, p.zoneCount * 3)]),
    };

    protocolAdapterRegistry.registerCustomAdapter(customAdapter);
    const resolved = protocolAdapterRegistry.resolveAdapter({
      ...DEFAULT_PROTOCOL_ADAPTER_CONFIG,
      adapterId: 'esp_custom_v2',
      mode: 'js_passthrough',
    });

    expect(resolved.id).toBe('esp_custom_v2');
    const bytes = resolved.encodeFullFrame({
      sequence: 1,
      zoneCount: 1,
      rgbFlat: [9, 8, 7],
    });
    expect(Array.from(bytes)).toEqual([0xfe, 1, 9, 8, 7]);
    protocolAdapterRegistry.unregisterCustomAdapter('esp_custom_v2');
  });
});
