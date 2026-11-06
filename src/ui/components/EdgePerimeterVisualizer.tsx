import React, { useMemo } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';
import type { EdgeId } from 'syncbox-native';
import { edgeExtractionManager } from '@/modules/edge/EdgeExtractionManager';
import { useRuntimeStore } from '@/modules/runtime/useRuntimeStore';
import { countTotalEnabledLeds } from '@/modules/settings/defaultSettings';
import { useSettingsStore } from '@/modules/settings/useSettingsStore';
import { useTheme } from '@/ui/theme/ThemeContext';
import { RADIUS, SPACING } from '@/ui/theme/tokens';

export interface EdgePerimeterVisualizerProps {
  interactive?: boolean;
  selectedEdge?: EdgeId;
  onSelectEdge?: (edge: EdgeId) => void;
  compact?: boolean;
}

const EDGE_IDLE_COLOR: Record<EdgeId, string> = {
  top: '#00E5FF',
  right: '#A855F7',
  bottom: '#F59E0B',
  left: '#10B981',
};

const MONO_FONT = Platform.select({ android: 'monospace', default: 'monospace' });

export const EdgePerimeterVisualizer: React.FC<EdgePerimeterVisualizerProps> =
  React.memo(
    ({ interactive = false, selectedEdge, onSelectEdge, compact = false }) => {
      const theme = useTheme();
      const edges = useSettingsStore((s) => s.edges);
      const edgePreview = useRuntimeStore((s) => s.edgePreview);
      const captureState = useRuntimeStore((s) => s.captureState);
      const activeCalibration = useRuntimeStore((s) => s.activeCalibrationPattern);

      const zones = useMemo(
        () => edgeExtractionManager.computeNormalizedZones(edges),
        [edges]
      );
      const totalLeds = useMemo(() => countTotalEnabledLeds(edges), [edges]);

      // SVG coordinate space 320 x 190
      const vw = 320;
      const vh = compact ? 168 : 196;
      const pad = 18;
      const innerW = vw - pad * 2;
      const innerH = vh - pad * 2;

      const hasLivePreview =
        edgePreview !== null && edgePreview.rgbFlat.length >= zones.length * 3;

      const statusBadgeText = activeCalibration
        ? `TEST PATTERN: ${activeCalibration.replace('_', ' ').toUpperCase()}`
        : captureState === 'capturing'
          ? 'LIVE MEDIAPROJECTION SAMPLE'
          : 'GEOMETRY PREVIEW (IDLE)';

      return (
        <View style={styles.wrapper}>
          <View
            style={[
              styles.canvasShell,
              {
                backgroundColor: theme.bezelFill,
                borderColor: theme.borderStrong,
              },
            ]}
          >
            <Svg
              width="100%"
              height={vh}
              viewBox={`0 0 ${vw} ${vh}`}
              preserveAspectRatio="xMidYMid meet"
            >
              {/* Screen Bezel Frame */}
              <Rect
                x={pad}
                y={pad}
                width={innerW}
                height={innerH}
                rx={8}
                fill="#0B101B"
                stroke={theme.bezelGrid}
                strokeWidth={1.4}
              />

              {/* Subtle technical reticule lines */}
              <Line
                x1={pad + innerW / 2}
                y1={pad + 8}
                x2={pad + innerW / 2}
                y2={pad + innerH - 8}
                stroke={theme.bezelGrid}
                strokeWidth={0.8}
                strokeDasharray="3 4"
              />
              <Line
                x1={pad + 8}
                y1={pad + innerH / 2}
                x2={pad + innerW - 8}
                y2={pad + innerH / 2}
                stroke={theme.bezelGrid}
                strokeWidth={0.8}
                strokeDasharray="3 4"
              />

              {/* Sampling Zone Rectangles + Outer Perimeter LED Bars */}
              {zones.map((zone) => {
                const zx = pad + zone.x * innerW;
                const zy = pad + zone.y * innerH;
                const zw = Math.max(1.8, zone.width * innerW);
                const zh = Math.max(1.8, zone.height * innerH);

                let fillRgb = EDGE_IDLE_COLOR[zone.edge];
                let fillOpacity = selectedEdge && selectedEdge !== zone.edge ? 0.22 : 0.42;
                let ledColor = EDGE_IDLE_COLOR[zone.edge];

                if (hasLivePreview && edgePreview) {
                  const base = zone.streamIndex * 3;
                  const r = edgePreview.rgbFlat[base] ?? 0;
                  const g = edgePreview.rgbFlat[base + 1] ?? 0;
                  const b = edgePreview.rgbFlat[base + 2] ?? 0;
                  fillRgb = `rgb(${r},${g},${b})`;
                  ledColor = fillRgb;
                  fillOpacity = selectedEdge && selectedEdge !== zone.edge ? 0.45 : 0.88;
                } else if (zone.edgeLocalIndex === 0) {
                  // Highlight index 0 of each edge in idle geometry preview to show scan direction
                  fillOpacity = 0.85;
                }

                // Outer physical LED strip indicator bar outside bezel
                let barX = zx;
                let barY = zy;
                let barW = zw;
                let barH = zh;
                if (zone.edge === 'top') {
                  barX = zx + 0.6;
                  barY = pad - 8;
                  barW = Math.max(1.5, zw - 1.2);
                  barH = 4.5;
                } else if (zone.edge === 'bottom') {
                  barX = zx + 0.6;
                  barY = pad + innerH + 3.5;
                  barW = Math.max(1.5, zw - 1.2);
                  barH = 4.5;
                } else if (zone.edge === 'left') {
                  barX = pad - 8;
                  barY = zy + 0.6;
                  barW = 4.5;
                  barH = Math.max(1.5, zh - 1.2);
                } else {
                  barX = pad + innerW + 3.5;
                  barY = zy + 0.6;
                  barW = 4.5;
                  barH = Math.max(1.5, zh - 1.2);
                }

                const isSelected = selectedEdge === zone.edge;

                return (
                  <React.Fragment key={`${zone.edge}_${zone.streamIndex}`}>
                    <Rect
                      x={zx}
                      y={zy}
                      width={zw}
                      height={zh}
                      fill={fillRgb}
                      fillOpacity={fillOpacity}
                      stroke={isSelected ? '#FFFFFF' : '#0B101B'}
                      strokeWidth={isSelected ? 0.8 : 0.45}
                    />
                    <Rect
                      x={barX}
                      y={barY}
                      width={barW}
                      height={barH}
                      rx={1.5}
                      fill={ledColor}
                      fillOpacity={hasLivePreview ? 1 : 0.72}
                    />
                  </React.Fragment>
                );
              })}

              {/* Center Telemetry Label */}
              <SvgText
                x={vw / 2}
                y={vh / 2 - 4}
                fill="#94A3B8"
                fontSize={9.5}
                fontWeight="700"
                textAnchor="middle"
                letterSpacing={1}
              >
                {statusBadgeText}
              </SvgText>
              <SvgText
                x={vw / 2}
                y={vh / 2 + 11}
                fill="#64748B"
                fontSize={8.5}
                fontWeight="600"
                textAnchor="middle"
              >
                {`${totalLeds} ACTIVE ZONES  •  ${
                  edges.excludeCorners ? 'CORNERS EXCLUDED' : 'FULL CORNERS'
                }`}
              </SvgText>
            </Svg>
          </View>

          {interactive && onSelectEdge ? (
            <View style={styles.edgeSelectorBar}>
              {(['top', 'right', 'bottom', 'left'] as const).map((edgeId) => {
                const seg = edges[edgeId];
                const isSelected = selectedEdge === edgeId;
                const edgeAccent = EDGE_IDLE_COLOR[edgeId];
                return (
                  <Pressable
                    key={edgeId}
                    onPress={() => onSelectEdge(edgeId)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    style={[
                      styles.edgeChip,
                      {
                        backgroundColor: isSelected
                          ? theme.surfaceElevated
                          : theme.surfaceRecessed,
                        borderColor: isSelected ? edgeAccent : theme.border,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.edgeChipDot,
                        {
                          backgroundColor: seg.enabled
                            ? edgeAccent
                            : theme.textMuted,
                        },
                      ]}
                    />
                    <Text
                      style={[
                        styles.edgeChipTitle,
                        {
                          color: isSelected
                            ? theme.textPrimary
                            : theme.textSecondary,
                        },
                      ]}
                    >
                      {edgeId.toUpperCase()}
                    </Text>
                    <Text
                      style={[
                        styles.edgeChipCount,
                        {
                          color: seg.enabled ? edgeAccent : theme.textMuted,
                          fontFamily: MONO_FONT,
                        },
                      ]}
                    >
                      {seg.enabled ? `${seg.ledCount}` : 'OFF'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </View>
      );
    }
  );

const styles = StyleSheet.create({
  wrapper: {
    gap: SPACING.xs,
  },
  canvasShell: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    overflow: 'hidden',
    paddingVertical: 4,
  },
  edgeSelectorBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
  },
  edgeChip: {
    flex: 1,
    minWidth: 70,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: RADIUS.sm,
    borderWidth: 1.2,
    gap: 5,
  },
  edgeChipDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  edgeChipTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  edgeChipCount: {
    fontSize: 11,
    fontWeight: '700',
  },
});
