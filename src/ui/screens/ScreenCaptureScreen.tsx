import React from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { CaptureResolutionPreset, EdgeId } from 'syncbox-native';
import { syncBoxOrchestrator } from '@/modules/runtime/SyncBoxOrchestrator';
import { useRuntimeStore } from '@/modules/runtime/useRuntimeStore';
import { RESOLUTION_DIMENSIONS } from '@/modules/settings/defaultSettings';
import { useSettingsStore } from '@/modules/settings/useSettingsStore';
import { Card } from '@/ui/components/Card';
import { EdgePerimeterVisualizer } from '@/ui/components/EdgePerimeterVisualizer';
import { ErrorBanner } from '@/ui/components/ErrorBanner';
import { ParameterSlider } from '@/ui/components/ParameterSlider';
import { SegmentedControl } from '@/ui/components/SegmentedControl';
import { StatusPill } from '@/ui/components/StatusPill';
import { ToggleRow } from '@/ui/components/ToggleRow';
import { useResponsiveLayout } from '@/ui/hooks/useResponsiveLayout';
import { PlaySignalIcon, StopSquareIcon } from '@/ui/icons/HardwareIcons';
import { useTheme } from '@/ui/theme/ThemeContext';
import { RADIUS, SPACING } from '@/ui/theme/tokens';

const MONO_FONT = Platform.select({ android: 'monospace', default: 'monospace' });
const FPS_PRESETS = [15, 24, 30, 45, 60] as const;
const RESOLUTION_LIST: CaptureResolutionPreset[] = [
  '240p',
  '360p',
  '480p',
  '540p',
  '720p',
];

export const ScreenCaptureScreen: React.FC = () => {
  const theme = useTheme();
  const layout = useResponsiveLayout();

  const captureState = useRuntimeStore((s) => s.captureState);
  const telemetry = useRuntimeStore((s) => s.telemetry);
  const errors = useRuntimeStore((s) => s.errors);
  const dismissError = useRuntimeStore((s) => s.dismissError);

  const processing = useSettingsStore((s) => s.processing);
  const edges = useSettingsStore((s) => s.edges);
  const updateProcessing = useSettingsStore((s) => s.updateProcessing);
  const updateEdges = useSettingsStore((s) => s.updateEdges);
  const updateEdgeSegment = useSettingsStore((s) => s.updateEdgeSegment);

  const isCapturing = captureState === 'capturing';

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
          ANDROID MEDIAPROJECTION ENGINE
        </Text>
        <Text style={[styles.screenTitle, { color: theme.textPrimary }]}>
          Screen Capture & Processing
        </Text>
      </View>

      {errors.slice(0, 2).map((err) => (
        <ErrorBanner key={err.id} error={err} onDismiss={dismissError} />
      ))}

      {/* Capture Control + Live Edge Preview */}
      <View
        style={[
          styles.responsiveRow,
          { flexDirection: layout.columns === 2 ? 'row' : 'column' },
        ]}
      >
        <Card
          style={layout.columns === 2 ? { flex: 1.1 } : undefined}
          accentBarColor={isCapturing ? theme.accent : theme.borderStrong}
          eyebrow="LIVE FRAMEBUFFER MONITOR"
          title="Capture Session & Preview"
          subtitle={
            isCapturing && telemetry.captureWidth > 0
              ? `VirtualDisplay ${telemetry.captureWidth}×${telemetry.captureHeight}px • Foreground Service Active`
              : 'Hardware-downscaled RGBA_8888 ImageReader with zero Bitmap copies'
          }
          rightSlot={
            <StatusPill
              label={captureState}
              tone={isCapturing ? 'accent' : 'neutral'}
              pulsing={isCapturing}
            />
          }
        >
          <EdgePerimeterVisualizer compact={layout.isCompactPhone} />

          <Pressable
            onPress={() => {
              if (isCapturing) {
                void syncBoxOrchestrator.stopCaptureOnly();
              } else {
                void syncBoxOrchestrator.startCaptureOnly();
              }
            }}
            style={[
              styles.captureBtn,
              {
                backgroundColor: isCapturing ? theme.danger : theme.accent,
              },
            ]}
          >
            {isCapturing ? (
              <StopSquareIcon size={18} color="#FFFFFF" />
            ) : (
              <PlaySignalIcon size={18} color={theme.accentText} />
            )}
            <Text
              style={[
                styles.captureBtnText,
                { color: isCapturing ? '#FFFFFF' : theme.accentText },
              ]}
            >
              {isCapturing ? 'STOP SCREEN CAPTURE' : 'START SCREEN CAPTURE'}
            </Text>
          </Pressable>
        </Card>

        {/* Frame Rate & Capture Resolution */}
        <Card
          style={layout.columns === 2 ? { flex: 0.9 } : undefined}
          eyebrow="ACQUISITION BUDGET"
          title="Frame Rate & Downscale Resolution"
          subtitle={RESOLUTION_DIMENSIONS[processing.resolutionPreset].description}
        >
          <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
            Capture Resolution Preset
          </Text>
          <View style={styles.presetWrap}>
            {RESOLUTION_LIST.map((preset) => {
              const active = processing.resolutionPreset === preset;
              return (
                <Pressable
                  key={preset}
                  onPress={() => updateProcessing({ resolutionPreset: preset })}
                  style={[
                    styles.presetChip,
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
                      styles.presetChipText,
                      {
                        color: active ? theme.accent : theme.textSecondary,
                        fontFamily: MONO_FONT,
                      },
                    ]}
                  >
                    {preset}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text
            style={[
              styles.sectionLabel,
              { color: theme.textSecondary, marginTop: SPACING.sm },
            ]}
          >
            Quick Target FPS Presets
          </Text>
          <View style={styles.presetWrap}>
            {FPS_PRESETS.map((fps) => {
              const active = processing.targetFps === fps;
              return (
                <Pressable
                  key={fps}
                  onPress={() => updateProcessing({ targetFps: fps })}
                  style={[
                    styles.presetChip,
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
                      styles.presetChipText,
                      {
                        color: active ? theme.accent : theme.textSecondary,
                        fontFamily: MONO_FONT,
                      },
                    ]}
                  >
                    {`${fps} FPS`}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <ParameterSlider
            label="Fine Target Frame Rate"
            value={processing.targetFps}
            min={5}
            max={60}
            step={1}
            unit="FPS"
            onChange={(targetFps) => updateProcessing({ targetFps })}
          />
        </Card>
      </View>

      {/* Edge Selection & Sampling Stride */}
      <View
        style={[
          styles.responsiveRow,
          { flexDirection: layout.columns === 2 ? 'row' : 'column' },
        ]}
      >
        <Card
          style={layout.columns === 2 ? { flex: 1 } : undefined}
          eyebrow="ACTIVE REGIONS"
          title="Monitored Screen Edges"
          subtitle="Enable or mute individual edges without altering LED counts"
        >
          {(['top', 'right', 'bottom', 'left'] as EdgeId[]).map((edgeId) => {
            const seg = edges[edgeId];
            return (
              <ToggleRow
                key={edgeId}
                label={`${edgeId.charAt(0).toUpperCase()}${edgeId.slice(1)} Edge`}
                description={`${seg.ledCount} output zones • ${seg.depthPercent}% depth • ${seg.direction} scan`}
                value={seg.enabled}
                onValueChange={(enabled) =>
                  updateEdgeSegment(edgeId, { enabled })
                }
              />
            );
          })}
        </Card>

        <Card
          style={layout.columns === 2 ? { flex: 1 } : undefined}
          eyebrow="COLOR PIPELINE"
          title="Sampling & Signal Conditioning"
          subtitle="Executed in fixed-point integer math & 256-entry LUT on Kotlin worker"
        >
          <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
            Zone Pixel Sampling Density
          </Text>
          <SegmentedControl
            value={edges.samplingDensity}
            onChange={(samplingDensity) => updateEdges({ samplingDensity })}
            options={[
              { value: 'low', label: 'Low (1/6)' },
              { value: 'medium', label: 'Med (1/3)' },
              { value: 'high', label: 'High (1/1)' },
              { value: 'custom', label: 'Custom' },
            ]}
          />

          {edges.samplingDensity === 'custom' ? (
            <ParameterSlider
              label="Custom Pixel Stride"
              value={edges.customPixelStride}
              min={1}
              max={16}
              step={1}
              unit="px"
              onChange={(customPixelStride) =>
                updateEdges({ customPixelStride })
              }
            />
          ) : null}

          <ParameterSlider
            label="Perceptual LED Gamma"
            value={processing.gamma}
            min={1.0}
            max={3.0}
            step={0.1}
            formatValue={(v) => v.toFixed(1)}
            onChange={(gamma) => updateProcessing({ gamma })}
          />

          <ParameterSlider
            label="Temporal Smoothing (EMA)"
            value={Math.round(processing.smoothingAlpha * 100)}
            min={0}
            max={85}
            step={5}
            unit="%"
            onChange={(pct) =>
              updateProcessing({ smoothingAlpha: Number((pct / 100).toFixed(2)) })
            }
          />

          <ParameterSlider
            label="Dark Scene Noise Cutoff"
            value={processing.blackThreshold}
            min={0}
            max={40}
            step={1}
            unit="/ 255"
            onChange={(blackThreshold) => updateProcessing({ blackThreshold })}
          />

          <ParameterSlider
            label="Master LED Brightness"
            value={Math.round(processing.brightness * 100)}
            min={5}
            max={100}
            step={5}
            unit="%"
            onChange={(pct) =>
              updateProcessing({ brightness: Number((pct / 100).toFixed(2)) })
            }
          />

          <ParameterSlider
            label="Frame Change Delta Threshold"
            value={processing.deltaThreshold}
            min={0}
            max={32}
            step={1}
            unit="RGB diff"
            onChange={(deltaThreshold) => updateProcessing({ deltaThreshold })}
          />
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
  captureBtn: {
    marginTop: SPACING.sm,
    minHeight: 46,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  captureBtnText: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  presetWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  presetChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
  },
  presetChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
