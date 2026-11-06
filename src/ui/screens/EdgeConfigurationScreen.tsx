import React, { useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { EdgeId, ScanDirection } from 'syncbox-native';
import {
  edgeExtractionManager,
  type CalibrationPatternId,
} from '@/modules/edge/EdgeExtractionManager';
import { syncBoxOrchestrator } from '@/modules/runtime/SyncBoxOrchestrator';
import { useRuntimeStore } from '@/modules/runtime/useRuntimeStore';
import { countTotalEnabledLeds } from '@/modules/settings/defaultSettings';
import { useSettingsStore } from '@/modules/settings/useSettingsStore';
import { Card } from '@/ui/components/Card';
import { EdgePerimeterVisualizer } from '@/ui/components/EdgePerimeterVisualizer';
import { ParameterSlider } from '@/ui/components/ParameterSlider';
import { SegmentedControl } from '@/ui/components/SegmentedControl';
import { StatusPill } from '@/ui/components/StatusPill';
import { ToggleRow } from '@/ui/components/ToggleRow';
import { useResponsiveLayout } from '@/ui/hooks/useResponsiveLayout';
import { useTheme } from '@/ui/theme/ThemeContext';
import { RADIUS, SPACING } from '@/ui/theme/tokens';

const EDGE_ACCENTS: Record<EdgeId, string> = {
  top: '#00E5FF',
  right: '#A855F7',
  bottom: '#F59E0B',
  left: '#10B981',
};

const CALIBRATION_PATTERNS: { id: CalibrationPatternId; label: string }[] = [
  { id: 'edge_identify', label: 'Edge Identify' },
  { id: 'perimeter_spectrum', label: 'Spectrum' },
  { id: 'chase_index', label: 'Index Chase' },
  { id: 'neutral_white', label: 'Warm White' },
  { id: 'blackout', label: 'Blackout' },
];

const MONO_FONT = Platform.select({ android: 'monospace', default: 'monospace' });

export const EdgeConfigurationScreen: React.FC = () => {
  const theme = useTheme();
  const layout = useResponsiveLayout();

  const [selectedEdge, setSelectedEdge] = useState<EdgeId>('top');

  const edges = useSettingsStore((s) => s.edges);
  const updateEdges = useSettingsStore((s) => s.updateEdges);
  const updateEdgeSegment = useSettingsStore((s) => s.updateEdgeSegment);

  const edgePreview = useRuntimeStore((s) => s.edgePreview);
  const activeCalibration = useRuntimeStore((s) => s.activeCalibrationPattern);

  const currentSegment = edges[selectedEdge];
  const currentAccent = EDGE_ACCENTS[selectedEdge];
  const totalZones = countTotalEnabledLeds(edges);

  const selectedEdgeColors = useMemo(() => {
    if (!edgePreview) return [];
    const sliced = edgeExtractionManager.sliceColorsByEdge(
      edgePreview.rgbFlat,
      edgePreview.counts,
      edgePreview.edgeOrder
    );
    return sliced[selectedEdge] ?? [];
  }, [edgePreview, selectedEdge]);

  const applyTopologyPreset = (preset: 'full_76' | 'compact_48' | 'arch_top_sides') => {
    if (preset === 'full_76') {
      updateEdges({
        top: { ...edges.top, enabled: true, ledCount: 24, direction: 'normal' },
        right: { ...edges.right, enabled: true, ledCount: 14, direction: 'normal' },
        bottom: { ...edges.bottom, enabled: true, ledCount: 24, direction: 'reverse' },
        left: { ...edges.left, enabled: true, ledCount: 14, direction: 'reverse' },
      });
    } else if (preset === 'compact_48') {
      updateEdges({
        top: { ...edges.top, enabled: true, ledCount: 16, direction: 'normal' },
        right: { ...edges.right, enabled: true, ledCount: 8, direction: 'normal' },
        bottom: { ...edges.bottom, enabled: true, ledCount: 16, direction: 'reverse' },
        left: { ...edges.left, enabled: true, ledCount: 8, direction: 'reverse' },
      });
    } else {
      updateEdges({
        top: { ...edges.top, enabled: true, ledCount: 26, direction: 'normal' },
        right: { ...edges.right, enabled: true, ledCount: 14, direction: 'normal' },
        bottom: { ...edges.bottom, enabled: false, ledCount: 20, direction: 'reverse' },
        left: { ...edges.left, enabled: true, ledCount: 14, direction: 'reverse' },
      });
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={{
        paddingHorizontal: layout.horizontalPadding,
        paddingTop: SPACING.sm,
        paddingBottom: SPACING.xxl,
        maxWidth: layout.contentMaxWidth,
        width: '100%',
        alignSelf: 'center',
        gap: SPACING.md,
      }}
    >
      <View style={styles.screenHeader}>
        <Text style={[styles.screenEyebrow, { color: theme.accent }]}>
          INTERACTIVE LED GEOMETRY STUDIO
        </Text>
        <Text style={[styles.screenTitle, { color: theme.textPrimary }]}>
          Edge Configuration
        </Text>
      </View>

      <View
        style={[
          styles.responsiveRow,
          { flexDirection: layout.columns === 2 ? 'row' : 'column' },
        ]}
      >
        {/* Interactive Perimeter Visualizer */}
        <Card
          style={layout.columns === 2 ? { flex: 1.1 } : undefined}
          accentBarColor={currentAccent}
          eyebrow="VISUAL REGION MAPPER"
          title="Tap an Edge to Configure"
          subtitle={`Total active output stream: ${totalZones} RGB points (${
            totalZones * 3
          } payload bytes)`}
          rightSlot={
            <StatusPill
              label={`${selectedEdge.toUpperCase()} SELECTED`}
              tone="accent"
            />
          }
        >
          <EdgePerimeterVisualizer
            interactive
            selectedEdge={selectedEdge}
            onSelectEdge={setSelectedEdge}
          />

          {/* Sampled Color Swatch Strip for Selected Edge */}
          <View style={styles.swatchSection}>
            <View style={styles.swatchHeader}>
              <Text style={[styles.swatchLabel, { color: theme.textSecondary }]}>
                {`${selectedEdge.toUpperCase()} EDGE SAMPLED COLORS`}
              </Text>
              <Text
                style={[
                  styles.swatchMeta,
                  { color: theme.textMuted, fontFamily: MONO_FONT },
                ]}
              >
                {selectedEdgeColors.length > 0
                  ? `${selectedEdgeColors.length} LIVE ZONES`
                  : 'START CAPTURE OR TEST BELOW'}
              </Text>
            </View>
            <View
              style={[
                styles.swatchBar,
                {
                  backgroundColor: theme.surfaceRecessed,
                  borderColor: theme.border,
                },
              ]}
            >
              {selectedEdgeColors.length > 0 ? (
                selectedEdgeColors.map((c, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.swatchCell,
                      { backgroundColor: `rgb(${c.r},${c.g},${c.b})` },
                    ]}
                  />
                ))
              ) : (
                Array.from(
                  { length: Math.min(36, currentSegment.ledCount) },
                  (_, idx) => (
                    <View
                      key={idx}
                      style={[
                        styles.swatchCell,
                        {
                          backgroundColor: currentSegment.enabled
                            ? currentAccent
                            : theme.border,
                          opacity: idx === 0 ? 0.95 : 0.28,
                        },
                      ]}
                    />
                  )
                )
              )}
            </View>
          </View>
        </Card>

        {/* Selected Edge Region Inspector */}
        <Card
          style={layout.columns === 2 ? { flex: 0.9 } : undefined}
          accentBarColor={currentAccent}
          eyebrow={`${selectedEdge.toUpperCase()} EDGE PARAMETERS`}
          title={`Configure ${
            selectedEdge.charAt(0).toUpperCase() + selectedEdge.slice(1)
          } Region`}
          subtitle="Adjust LED point count, scan direction, border inset, and sampling depth"
        >
          <ToggleRow
            label={`Enable ${
              selectedEdge.charAt(0).toUpperCase() + selectedEdge.slice(1)
            } Edge`}
            description="Include this edge in native extraction & ESP transmission stream"
            value={currentSegment.enabled}
            accentColor={currentAccent}
            onValueChange={(enabled) =>
              updateEdgeSegment(selectedEdge, { enabled })
            }
          />

          <ParameterSlider
            label="Output LEDs / Points"
            value={currentSegment.ledCount}
            min={1}
            max={120}
            step={1}
            unit="LEDs"
            accentColor={currentAccent}
            onChange={(ledCount) =>
              updateEdgeSegment(selectedEdge, { ledCount })
            }
          />

          <View style={{ marginVertical: 6 }}>
            <Text style={[styles.fieldCaption, { color: theme.textSecondary }]}>
              Strip Scan Direction (Zone #0 Start End)
            </Text>
            <SegmentedControl<ScanDirection>
              value={currentSegment.direction}
              onChange={(direction) =>
                updateEdgeSegment(selectedEdge, { direction })
              }
              options={[
                {
                  value: 'normal',
                  label:
                    selectedEdge === 'top' || selectedEdge === 'bottom'
                      ? 'Left → Right'
                      : 'Top → Bottom',
                },
                {
                  value: 'reverse',
                  label:
                    selectedEdge === 'top' || selectedEdge === 'bottom'
                      ? 'Right → Left'
                      : 'Bottom → Top',
                },
              ]}
            />
          </View>

          <ParameterSlider
            label="Bezel / Letterbox Inset"
            value={currentSegment.insetPercent}
            min={0}
            max={25}
            step={1}
            unit="%"
            accentColor={currentAccent}
            onChange={(insetPercent) =>
              updateEdgeSegment(selectedEdge, { insetPercent })
            }
          />

          <ParameterSlider
            label="Sampling Region Depth"
            value={currentSegment.depthPercent}
            min={2}
            max={35}
            step={1}
            unit="%"
            accentColor={currentAccent}
            onChange={(depthPercent) =>
              updateEdgeSegment(selectedEdge, { depthPercent })
            }
          />
        </Card>
      </View>

      {/* Hardware Calibration & Color Test + Global Geometry */}
      <View
        style={[
          styles.responsiveRow,
          { flexDirection: layout.columns === 2 ? 'row' : 'column' },
        ]}
      >
        <Card
          style={layout.columns === 2 ? { flex: 1 } : undefined}
          eyebrow="COLOR VERIFICATION"
          title="Test Extracted Colors & ESP Strip"
          subtitle="Preview test patterns on screen and transmit live test frames to connected ESP"
          rightSlot={
            activeCalibration ? (
              <StatusPill label="TESTING" tone="warning" pulsing />
            ) : undefined
          }
        >
          <View style={styles.testPatternGrid}>
            {CALIBRATION_PATTERNS.map((pat) => {
              const active = activeCalibration === pat.id;
              return (
                <Pressable
                  key={pat.id}
                  onPress={() => {
                    if (active) {
                      syncBoxOrchestrator.stopCalibrationPattern();
                    } else {
                      syncBoxOrchestrator.startCalibrationPattern(pat.id);
                    }
                  }}
                  style={[
                    styles.patternBtn,
                    {
                      backgroundColor: active
                        ? theme.accentSoft
                        : theme.surfaceRecessed,
                      borderColor: active ? theme.accent : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.patternBtnText,
                      { color: active ? theme.accent : theme.textPrimary },
                    ]}
                  >
                    {pat.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {activeCalibration ? (
            <Pressable
              onPress={() => syncBoxOrchestrator.stopCalibrationPattern()}
              style={[
                styles.stopTestBtn,
                {
                  backgroundColor: theme.warningSoft,
                  borderColor: theme.warning,
                },
              ]}
            >
              <Text style={[styles.stopTestText, { color: theme.warning }]}>
                STOP COLOR CALIBRATION TEST
              </Text>
            </Pressable>
          ) : null}
        </Card>

        <Card
          style={layout.columns === 2 ? { flex: 1 } : undefined}
          eyebrow="GLOBAL PERIMETER TOPOLOGY"
          title="Sampling Density & Layout Presets"
          subtitle="Configure corner handling, pixel stride, and common strip layouts"
        >
          <ToggleRow
            label="Exclude Corner Overlap"
            description="Prevent corner screen regions from being sampled by both horizontal and vertical edges"
            value={edges.excludeCorners}
            onValueChange={(excludeCorners) => updateEdges({ excludeCorners })}
          />

          <Text style={[styles.fieldCaption, { color: theme.textSecondary }]}>
            Sampling Density
          </Text>
          <SegmentedControl
            value={edges.samplingDensity}
            onChange={(samplingDensity) => updateEdges({ samplingDensity })}
            options={[
              { value: 'low', label: 'Low' },
              { value: 'medium', label: 'Medium' },
              { value: 'high', label: 'High' },
              { value: 'custom', label: 'Custom' },
            ]}
          />

          <Text
            style={[
              styles.fieldCaption,
              { color: theme.textSecondary, marginTop: SPACING.sm },
            ]}
          >
            Quick Strip Presets
          </Text>
          <View style={styles.testPatternGrid}>
            <Pressable
              onPress={() => applyTopologyPreset('full_76')}
              style={[
                styles.patternBtn,
                {
                  backgroundColor: theme.surfaceRecessed,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text style={[styles.patternBtnText, { color: theme.textPrimary }]}>
                Full 4-Edge (76)
              </Text>
            </Pressable>
            <Pressable
              onPress={() => applyTopologyPreset('compact_48')}
              style={[
                styles.patternBtn,
                {
                  backgroundColor: theme.surfaceRecessed,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text style={[styles.patternBtnText, { color: theme.textPrimary }]}>
                Compact (48)
              </Text>
            </Pressable>
            <Pressable
              onPress={() => applyTopologyPreset('arch_top_sides')}
              style={[
                styles.patternBtn,
                {
                  backgroundColor: theme.surfaceRecessed,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text style={[styles.patternBtnText, { color: theme.textPrimary }]}>
                3-Sided Arch (54)
              </Text>
            </Pressable>
          </View>
        </Card>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screenHeader: {
    marginBottom: 2,
  },
  screenEyebrow: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: '800',
    marginTop: 2,
  },
  responsiveRow: {
    gap: SPACING.md,
  },
  swatchSection: {
    marginTop: SPACING.xs,
    gap: 5,
  },
  swatchHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  swatchLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  swatchMeta: {
    fontSize: 10,
    fontWeight: '600',
  },
  swatchBar: {
    flexDirection: 'row',
    height: 18,
    borderRadius: RADIUS.xs,
    borderWidth: 1,
    overflow: 'hidden',
    padding: 2,
    gap: 1.5,
  },
  swatchCell: {
    flex: 1,
    borderRadius: 2,
  },
  fieldCaption: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  testPatternGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  patternBtn: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
  },
  patternBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  stopTestBtn: {
    marginTop: SPACING.sm,
    minHeight: 40,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopTestText: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
});
