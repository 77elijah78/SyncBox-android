import React from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { syncBoxOrchestrator } from '@/modules/runtime/SyncBoxOrchestrator';
import { useRuntimeStore } from '@/modules/runtime/useRuntimeStore';
import {
  countEnabledEdges,
  countTotalEnabledLeds,
  RESOLUTION_DIMENSIONS,
} from '@/modules/settings/defaultSettings';
import { useSettingsStore } from '@/modules/settings/useSettingsStore';
import { Card } from '@/ui/components/Card';
import { EdgePerimeterVisualizer } from '@/ui/components/EdgePerimeterVisualizer';
import { ErrorBanner } from '@/ui/components/ErrorBanner';
import { MetricTile } from '@/ui/components/MetricTile';
import { SegmentedControl } from '@/ui/components/SegmentedControl';
import { StatusPill, type PillTone } from '@/ui/components/StatusPill';
import { useResponsiveLayout } from '@/ui/hooks/useResponsiveLayout';
import {
  DeviceChipIcon,
  EdgeFrameIcon,
  PlaySignalIcon,
  PulseWaveIcon,
  SettingsGearIcon,
  StopSquareIcon,
  SyncBoxLogoMark,
  UsbIcon,
  WifiIcon,
} from '@/ui/icons/HardwareIcons';
import type { ScreenRouteId } from '@/ui/navigation/types';
import { useTheme } from '@/ui/theme/ThemeContext';
import { RADIUS, SPACING } from '@/ui/theme/tokens';

export interface DashboardScreenProps {
  onNavigate: (route: ScreenRouteId) => void;
}

const MONO_FONT = Platform.select({ android: 'monospace', default: 'monospace' });

export const DashboardScreen: React.FC<DashboardScreenProps> = ({ onNavigate }) => {
  const theme = useTheme();
  const layout = useResponsiveLayout();

  const captureState = useRuntimeStore((s) => s.captureState);
  const transmissionState = useRuntimeStore((s) => s.transmissionState);
  const activeTransport = useRuntimeStore((s) => s.activeTransport);
  const usbState = useRuntimeStore((s) => s.usbConnectionState);
  const wifiState = useRuntimeStore((s) => s.wifiConnectionState);
  const connectedUsb = useRuntimeStore((s) => s.connectedUsbDevice);
  const telemetry = useRuntimeStore((s) => s.telemetry);
  const errors = useRuntimeStore((s) => s.errors);
  const dismissError = useRuntimeStore((s) => s.dismissError);

  const wifiSettings = useSettingsStore((s) => s.wifi);
  const usbSettings = useSettingsStore((s) => s.usb);
  const processing = useSettingsStore((s) => s.processing);
  const edges = useSettingsStore((s) => s.edges);
  const transmission = useSettingsStore((s) => s.transmission);

  const isCapturing = captureState === 'capturing';
  const isStreaming = transmissionState === 'streaming';
  const isSessionActive =
    isCapturing ||
    captureState === 'requesting_permission' ||
    captureState === 'starting_service';

  const activeLinkState = activeTransport === 'usb' ? usbState : wifiState;
  const isDeviceConnected = activeLinkState === 'connected';

  const connectionTone: PillTone = isDeviceConnected
    ? 'success'
    : activeLinkState === 'connecting' || activeLinkState === 'reconnecting'
      ? 'warning'
      : activeLinkState === 'error'
        ? 'danger'
        : 'neutral';

  const captureTone: PillTone = isCapturing
    ? 'accent'
    : captureState === 'revoked' || captureState === 'error'
      ? 'danger'
      : captureState === 'requesting_permission'
        ? 'warning'
        : 'neutral';

  const txTone: PillTone = isStreaming
    ? 'success'
    : transmissionState === 'recovering'
      ? 'warning'
      : transmissionState === 'error'
        ? 'danger'
        : 'neutral';

  const totalLeds = countTotalEnabledLeds(edges);
  const enabledEdges = countEnabledEdges(edges);

  const endpointDescription =
    activeTransport === 'usb'
      ? connectedUsb
        ? `${connectedUsb.productName ?? connectedUsb.chipsetFamily} • ${(
            usbSettings.baudRate / 1000
          ).toFixed(0)}k baud`
        : 'USB OTG Serial • No ESP attached'
      : `${wifiSettings.protocol.toUpperCase()}://${wifiSettings.host}:${wifiSettings.port}`;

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
      {/* Top Branding & Quick Settings Header */}
      <View style={styles.brandHeader}>
        <View style={styles.brandLeft}>
          <View
            style={[
              styles.logoBadge,
              {
                backgroundColor: theme.surface,
                borderColor: theme.borderStrong,
              },
            ]}
          >
            <SyncBoxLogoMark
              size={28}
              accentColor={theme.accent}
              coreColor={theme.textPrimary}
            />
          </View>
          <View>
            <View style={styles.brandTitleRow}>
              <Text style={[styles.brandName, { color: theme.textPrimary }]}>
                SyncBox
              </Text>
              <Text
                style={[
                  styles.versionTag,
                  {
                    color: theme.accent,
                    backgroundColor: theme.accentSoft,
                    fontFamily: MONO_FONT,
                  },
                ]}
              >
                ANDROID ENGINE
              </Text>
            </View>
            <Text style={[styles.brandTagline, { color: theme.textSecondary }]}>
              Real-Time Screen Edge Capture & ESP Hardware Telemetry
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() => onNavigate('settings')}
          accessibilityRole="button"
          accessibilityLabel="Open Settings"
          style={[
            styles.quickIconBtn,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
            },
          ]}
        >
          <SettingsGearIcon size={20} color={theme.textPrimary} />
        </Pressable>
      </View>

      {/* Active Diagnostic Error Banners */}
      {errors.length > 0 ? (
        <View>
          {errors.slice(0, 2).map((err) => (
            <ErrorBanner key={err.id} error={err} onDismiss={dismissError} />
          ))}
        </View>
      ) : null}

      {/* Master Control & System Status Hero */}
      <Card
        accentBarColor={isSessionActive ? theme.accent : theme.borderStrong}
        eyebrow="MASTER PIPELINE CONTROL"
        title={isSessionActive ? 'Active Screen Sync Session' : 'Ready for Screen Sync'}
        subtitle={`${RESOLUTION_DIMENSIONS[processing.resolutionPreset].label} @ ${
          processing.targetFps
        } FPS target • ${totalLeds} LED zones`}
        rightSlot={
          <StatusPill
            label={isStreaming ? 'LIVE SYNC' : captureState.replace('_', ' ')}
            tone={isStreaming ? 'success' : captureTone}
            pulsing={isCapturing || isStreaming}
          />
        }
      >
        <View style={styles.statusChipRow}>
          <StatusPill
            label={`ESP: ${activeLinkState}`}
            tone={connectionTone}
            pulsing={activeLinkState === 'connecting' || activeLinkState === 'reconnecting'}
          />
          <StatusPill
            label={`CAPTURE: ${captureState}`}
            tone={captureTone}
            pulsing={isCapturing}
          />
          <StatusPill
            label={`TX: ${transmissionState}`}
            tone={txTone}
            pulsing={isStreaming}
          />
        </View>

        <View style={styles.masterActionRow}>
          <Pressable
            onPress={() => {
              if (isSessionActive) {
                void syncBoxOrchestrator.stopSyncSession();
              } else {
                void syncBoxOrchestrator.startSyncSession();
              }
            }}
            accessibilityRole="button"
            style={[
              styles.primaryPowerBtn,
              {
                backgroundColor: isSessionActive ? theme.danger : theme.accent,
              },
            ]}
          >
            {isSessionActive ? (
              <StopSquareIcon size={20} color="#FFFFFF" />
            ) : (
              <PlaySignalIcon size={20} color={theme.accentText} />
            )}
            <Text
              style={[
                styles.primaryPowerBtnText,
                {
                  color: isSessionActive ? '#FFFFFF' : theme.accentText,
                },
              ]}
            >
              {isSessionActive ? 'STOP SYNC SESSION' : 'START SCREEN SYNC'}
            </Text>
          </Pressable>
        </View>
      </Card>

      {/* Responsive Split Row: Live Edge Monitor + ESP Link & Telemetry */}
      <View
        style={[
          styles.responsiveGrid,
          { flexDirection: layout.columns === 2 ? 'row' : 'column' },
        ]}
      >
        {/* Left/Top Column: Monitored Screen Edges Visualizer */}
        <Card
          style={layout.columns === 2 ? { flex: 1.15 } : undefined}
          eyebrow="EDGE MONITOR"
          title="Monitored Screen Perimeter"
          subtitle={`Active edges: ${
            enabledEdges.length > 0
              ? enabledEdges.map((e) => e.toUpperCase()).join(' • ')
              : 'NONE'
          }`}
          rightSlot={
            <Pressable
              onPress={() => onNavigate('edges')}
              style={[
                styles.inlineLinkBtn,
                {
                  backgroundColor: theme.accentSoft,
                  borderColor: theme.accent,
                },
              ]}
            >
              <EdgeFrameIcon size={14} color={theme.accent} />
              <Text style={[styles.inlineLinkText, { color: theme.accent }]}>
                EDIT EDGES
              </Text>
            </Pressable>
          }
        >
          <EdgePerimeterVisualizer compact={layout.isCompactPhone} />
        </Card>

        {/* Right/Bottom Column: ESP Hardware Link Card */}
        <Card
          style={layout.columns === 2 ? { flex: 0.85 } : undefined}
          eyebrow="HARDWARE LINK"
          title="ESP Device Transport"
          subtitle={endpointDescription}
          rightSlot={
            <Pressable
              onPress={() => onNavigate('devices')}
              style={[
                styles.inlineLinkBtn,
                {
                  backgroundColor: theme.surfaceRecessed,
                  borderColor: theme.borderStrong,
                },
              ]}
            >
              <DeviceChipIcon size={14} color={theme.textPrimary} />
              <Text style={[styles.inlineLinkText, { color: theme.textPrimary }]}>
                MANAGE
              </Text>
            </Pressable>
          }
        >
          <SegmentedControl
            value={activeTransport}
            onChange={(next) => {
              void syncBoxOrchestrator.switchTransport(next);
            }}
            options={[
              {
                value: 'wifi',
                label: 'Wi-Fi Link',
                icon: (
                  <WifiIcon
                    size={15}
                    color={
                      activeTransport === 'wifi'
                        ? theme.accent
                        : theme.textSecondary
                    }
                  />
                ),
              },
              {
                value: 'usb',
                label: 'USB Host',
                icon: (
                  <UsbIcon
                    size={15}
                    color={
                      activeTransport === 'usb'
                        ? theme.accent
                        : theme.textSecondary
                    }
                  />
                ),
              },
            ]}
          />

          <View
            style={[
              styles.deviceSummaryBox,
              {
                backgroundColor: theme.surfaceRecessed,
                borderColor: theme.border,
              },
            ]}
          >
            <View style={styles.summaryLine}>
              <Text style={[styles.summaryKey, { color: theme.textMuted }]}>
                LINK STATUS
              </Text>
              <Text
                style={[
                  styles.summaryVal,
                  {
                    color: isDeviceConnected ? theme.success : theme.textSecondary,
                    fontFamily: MONO_FONT,
                  },
                ]}
              >
                {activeLinkState.toUpperCase()}
              </Text>
            </View>
            <View style={styles.summaryLine}>
              <Text style={[styles.summaryKey, { color: theme.textMuted }]}>
                PROTOCOL ADAPTER
              </Text>
              <Text
                style={[
                  styles.summaryVal,
                  { color: theme.textPrimary, fontFamily: MONO_FONT },
                ]}
              >
                {`${transmission.protocol.mode.toUpperCase()} (${
                  transmission.protocol.channelOrder
                })`}
              </Text>
            </View>
            <View style={styles.summaryLine}>
              <Text style={[styles.summaryKey, { color: theme.textMuted }]}>
                DELTA STRATEGY
              </Text>
              <Text
                style={[
                  styles.summaryVal,
                  { color: theme.textPrimary, fontFamily: MONO_FONT },
                ]}
              >
                {transmission.deltaMode.replace(/_/g, ' ').toUpperCase()}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => {
              if (activeTransport === 'wifi') {
                if (isDeviceConnected) {
                  void syncBoxOrchestrator.disconnectWifi();
                } else {
                  void syncBoxOrchestrator.connectWifi();
                }
              } else {
                onNavigate('devices');
              }
            }}
            style={[
              styles.secondaryConnectBtn,
              {
                backgroundColor: isDeviceConnected
                  ? theme.surfaceRecessed
                  : theme.accentSoft,
                borderColor: isDeviceConnected ? theme.borderStrong : theme.accent,
              },
            ]}
          >
            <Text
              style={[
                styles.secondaryConnectText,
                { color: isDeviceConnected ? theme.textPrimary : theme.accent },
              ]}
            >
              {activeTransport === 'wifi'
                ? isDeviceConnected
                  ? 'Disconnect Wi-Fi Session'
                  : `Quick Connect (${wifiSettings.host})`
                : isDeviceConnected
                  ? 'Inspect USB Serial Link'
                  : 'Select USB ESP Device'}
            </Text>
          </Pressable>
        </Card>
      </View>

      {/* Real-Time Performance Telemetry Card */}
      <Card
        eyebrow="REAL-TIME TELEMETRY"
        title="Pipeline Performance & Throughput"
        subtitle="Measured natively on Kotlin background threads with zero UI-thread blocking"
        rightSlot={<PulseWaveIcon size={18} color={theme.success} />}
      >
        <View style={styles.metricsWrap}>
          <MetricTile
            label="Capture / TX FPS"
            value={`${telemetry.captureFps.toFixed(1)}`}
            unit={`/${telemetry.transmissionFps.toFixed(0)} fps`}
            sublabel={`Target ${processing.targetFps} FPS`}
            highlightColor={isCapturing ? theme.accent : theme.textPrimary}
          />
          <MetricTile
            label="Proc Latency"
            value={telemetry.processingLatencyMs.toFixed(2)}
            unit="ms"
            sublabel={`TX write ${telemetry.transmissionLatencyMs.toFixed(2)} ms`}
            highlightColor={
              telemetry.processingLatencyMs > 8 ? theme.warning : theme.success
            }
          />
          <MetricTile
            label="Data Rate"
            value={telemetry.bitrateKbps.toFixed(1)}
            unit="kb/s"
            sublabel={`${telemetry.packetsSent} pkts sent`}
          />
          <MetricTile
            label="Delta Saved"
            value={`${Math.round(telemetry.deltaSkipRatio * 100)}`}
            unit="%"
            sublabel={`${telemetry.packetsSkippedUnchanged} static skipped`}
          />
        </View>
      </Card>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  brandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  logoBadge: {
    width: 46,
    height: 46,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandName: {
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  versionTag: {
    fontSize: 9.5,
    fontWeight: '700',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.xs,
    overflow: 'hidden',
  },
  brandTagline: {
    fontSize: 12,
    marginTop: 1,
  },
  quickIconBtn: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: SPACING.sm,
  },
  masterActionRow: {
    marginTop: 4,
  },
  primaryPowerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
    borderRadius: RADIUS.md,
    gap: 10,
    paddingHorizontal: SPACING.lg,
  },
  primaryPowerBtnText: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  responsiveGrid: {
    gap: SPACING.md,
  },
  inlineLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
  },
  inlineLinkText: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  deviceSummaryBox: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.sm,
    marginTop: SPACING.sm,
    gap: 7,
  },
  summaryLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  summaryKey: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  summaryVal: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  secondaryConnectBtn: {
    marginTop: SPACING.sm,
    minHeight: 42,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  secondaryConnectText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  metricsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
});
