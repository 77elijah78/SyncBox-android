import { edgeExtractionManager } from '@/modules/edge/EdgeExtractionManager';
import { imageProcessingManager } from '@/modules/processing/ImageProcessingManager';
import { DEFAULT_EDGE_EXTRACTION_CONFIG } from '@/modules/settings/defaultSettings';

describe('EdgeExtractionManager & ImageProcessingManager', () => {
  test('computes exact zone count and sequential stream indices across all 4 edges', () => {
    const zones = edgeExtractionManager.computeNormalizedZones(
      DEFAULT_EDGE_EXTRACTION_CONFIG
    );
    const expectedTotal =
      DEFAULT_EDGE_EXTRACTION_CONFIG.top.ledCount +
      DEFAULT_EDGE_EXTRACTION_CONFIG.right.ledCount +
      DEFAULT_EDGE_EXTRACTION_CONFIG.bottom.ledCount +
      DEFAULT_EDGE_EXTRACTION_CONFIG.left.ledCount;

    expect(zones).toHaveLength(expectedTotal);
    expect(zones.map((z) => z.streamIndex)).toEqual(
      Array.from({ length: expectedTotal }, (_, i) => i)
    );

    for (const z of zones) {
      expect(z.x).toBeGreaterThanOrEqual(0);
      expect(z.y).toBeGreaterThanOrEqual(0);
      expect(z.x + z.width).toBeLessThanOrEqual(1.0001);
      expect(z.y + z.height).toBeLessThanOrEqual(1.0001);
    }
  });

  test('honors reverse scan direction on bottom and left edges', () => {
    const zones = edgeExtractionManager.computeNormalizedZones(
      DEFAULT_EDGE_EXTRACTION_CONFIG
    );
    const topZones = zones.filter((z) => z.edge === 'top');
    const bottomZones = zones.filter((z) => z.edge === 'bottom');

    // Top is normal (Left -> Right): x increases
    expect(topZones[0]!.x).toBeLessThan(topZones[topZones.length - 1]!.x);
    // Bottom is reverse (Right -> Left): x decreases
    expect(bottomZones[0]!.x).toBeGreaterThan(
      bottomZones[bottomZones.length - 1]!.x
    );
  });

  test('prevents corner rectangle overlap when excludeCorners is true', () => {
    const zones = edgeExtractionManager.computeNormalizedZones({
      ...DEFAULT_EDGE_EXTRACTION_CONFIG,
      excludeCorners: true,
    });
    const firstTop = zones.find((z) => z.edge === 'top')!;
    const leftZones = zones.filter((z) => z.edge === 'left');
    const leftRightEdge = leftZones[0]!.x + leftZones[0]!.width;

    expect(firstTop.x).toBeGreaterThanOrEqual(leftRightEdge - 1e-6);
  });

  test('detects frame color deltas accurately against threshold', () => {
    const prev = [10, 20, 30, 100, 100, 100, 0, 0, 0];
    const subThreshold = [12, 22, 29, 101, 99, 100, 2, 1, 0];
    const aboveThreshold = [10, 20, 30, 112, 100, 100, 0, 0, 15];

    const noDiff = edgeExtractionManager.computeFrameDelta(prev, subThreshold, 5);
    expect(noDiff.hasChanges).toBe(false);
    expect(noDiff.changedIndices).toEqual([]);

    const diff = edgeExtractionManager.computeFrameDelta(prev, aboveThreshold, 5);
    expect(diff.hasChanges).toBe(true);
    expect(diff.changedIndices).toEqual([1, 2]);
    expect(diff.maxChannelDelta).toBe(15);
  });

  test('aligns downscaled VirtualDisplay dimensions to 8px boundaries in portrait and landscape', () => {
    const portrait = imageProcessingManager.computeScaledCaptureSize(
      1080,
      2400,
      '360p'
    );
    expect(portrait.width).toBe(360);
    expect(portrait.height % 8).toBe(0);
    expect(portrait.height).toBe(800);

    const landscape = imageProcessingManager.computeScaledCaptureSize(
      2400,
      1080,
      '360p'
    );
    expect(landscape.height).toBe(360);
    expect(landscape.width).toBe(800);
  });

  test('builds perceptual gamma LUT with black cutoff zeroing', () => {
    const lut = imageProcessingManager.buildGammaLut({
      gamma: 2.2,
      brightness: 1.0,
      blackThreshold: 10,
    });
    expect(lut[0]).toBe(0);
    expect(lut[10]).toBe(0);
    expect(lut[11]).toBeGreaterThanOrEqual(0);
    expect(lut[255]).toBe(255);
  });

  test('generates calibration patterns matching enabled edge zone count', () => {
    const cal = edgeExtractionManager.generateCalibrationFrame(
      'edge_identify',
      DEFAULT_EDGE_EXTRACTION_CONFIG
    );
    expect(cal.rgbFlat).toHaveLength(76 * 3);
    // First zone of Top edge is pure white index marker
    expect(cal.rgbFlat.slice(0, 3)).toEqual([255, 255, 255]);
  });
});
