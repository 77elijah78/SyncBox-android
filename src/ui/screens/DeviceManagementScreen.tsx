import React, { useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  SUPPORTED_BAUD_RATES,
  validateEspHost,
  validatePort,
} from '@/core/validation/networkValidation';
import { syncBoxOrchestrator } from '@/modules/runtime/SyncBoxOrchestrator';
import { useRuntimeStore } from '@/modules/runtime/useRuntimeStore';
import { useSettingsStore } from '@/modules/settings/useSettingsStore';
import { Card } from '@/ui/components/Card';
import { ErrorBanner } from '@/ui/components/ErrorBanner';
import { MetricTile } from '@/ui/components/MetricTile';
import { ParameterSlider } from '@/ui/components/ParameterSlider';
import { SegmentedControl } from '@/ui/components/SegmentedControl';
import { StatusPill } from '@/ui/components/StatusPill';
import { ToggleRow } from '@/ui/components/ToggleRow';
import { useResponsiveLayout } from '@/ui/hooks/useResponsiveLayout';
import {
  RefreshScanIcon,
  UsbIcon,
  WifiIcon,
} from '@/ui/icons/HardwareIcons';
import { useTheme } from '@/ui/theme/ThemeContext';
import { RADIUS, SPACING } from '@/ui/theme/tokens';

const MONO_FONT = Platform.select({ android: 'monospace', default: 'monospace' });

export const DeviceManagementScreen: React.FC = () => {
  const theme = useTheme();
  const layout = useResponsiveLayout();

  const activeTransport = useRuntimeStore((s) => s.activeTransport);
  const usbState = useRuntimeStore((s) => s.usbConnectionState);
  const wifiState = useRuntimeStore((s) => s.wifiConnectionState);
  const connectedUsb = useRuntimeStore((s) => s.connectedUsbDevice);
  const usbDevices = useRuntimeStore((s) => s.usbDevices);
  const discoveredWifi = useRuntimeStore((s) => s.discoveredWifiDevices);
  const isDiscovering = useRuntimeStore((s) => s.isDiscoveringWifi);
  const isRunningDiag = useRuntimeStore((s) => s.isRunningDiagnostics);
  const lastDiagnostics = useRuntimeStore((s) => s.lastDiagnostics);
  const errors = useRuntimeStore((s) => s.errors);
  const dismissError = useRuntimeStore((s) => s.dismissError);

  const wifi = useSettingsStore((s) => s.wifi);
  const usb = useSettingsStore((s) => s.usb);
  const updateWifi = useSettingsStore((s) => s.updateWifiParams);
  const updateUsb = useSettingsStore((s) => s.updateUsbParams);

  const [hostDraft, setHostDraft] = useState(wifi.host);
  const [portDraft, setPortDraft] = useState(String(wifi.port));

  useEffect(() => {
    setHostDraft(wifi.host);
    setPortDraft(String(wifi.port));
  }, [wifi.host, wifi.port]);

  const hostValidation = validateEspHost(hostDraft);
  const parsedPort = Number(portDraft);
  const portValidation = validatePort(parsedPort);

  const commitWifiDraft = () => {
    if (hostValidation.valid && portValidation.valid) {
      updateWifi({ host: hostDraft.trim(), port: parsedPort });
    }
  };

  const isWifiConnected = wifiState === 'connected';
  const isUsbConnected = usbState === 'connected';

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
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.screenHeader}>
        <Text style={[styles.screenEyebrow, { color: theme.accent }]}>
          ESP HARDWARE CONNECTIVITY
        </Text>
        <Text style={[styles.screenTitle, { color: theme.textPrimary }]}>
          Device Management
        </Text>
      </View>

      {errors.slice(0, 2).map((err) => (
        <ErrorBanner key={err.id} error={err} onDismiss={dismissError} />
      ))}

      {/* Transport Mode Switcher */}
      <Card
        eyebrow="ACTIVE TRANSPORT"
        title="Communication Interface"
        subtitle="Switch between USB OTG Serial and Wi-Fi UDP/TCP at any time"
        rightSlot={
          <StatusPill
            label={
              activeTransport === 'usb'
                ? `USB • ${usbState}`
                : `WIFI • ${wifiState}`
            }
            tone={
              (activeTransport === 'usb' ? isUsbConnected : isWifiConnected)
                ? 'success'
                : 'neutral'
            }
            pulsing={
              usbState === 'connecting' ||
              wifiState === 'connecting' ||
              wifiState === 'reconnecting'
            }
          />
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
              label: 'Wi-Fi (UDP / TCP)',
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
              label: 'USB OTG Serial',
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
      </Card>

      {/* Conditional Panel: Wi-Fi Configuration & mDNS Discovery OR USB Host Enumeration */}
      {activeTransport === 'wifi' ? (
        <View
          style={[
            styles.responsiveRow,
            { flexDirection: layout.columns === 2 ? 'row' : 'column' },
          ]}
        >
          <Card
            style={layout.columns === 2 ? { flex: 1 } : undefined}
            accentBarColor={isWifiConnected ? theme.success : theme.accent}
            eyebrow="WI-FI ENDPOINT"
            title="ESP Network Target"
            subtitle="Configure IPv4 / .local hostname, port, and transport protocol"
          >
            <SegmentedControl
              value={wifi.protocol}
              onChange={(protocol) => updateWifi({ protocol })}
              options={[
                { value: 'udp', label: 'UDP Low-Latency' },
                { value: 'tcp', label: 'TCP NoDelay' },
              ]}
            />

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>
                ESP IPv4 Address or .local Hostname
              </Text>
              <TextInput
                value={hostDraft}
                onChangeText={setHostDraft}
                onBlur={commitWifiDraft}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="192.168.1.120"
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.textInput,
                  {
                    backgroundColor: theme.surfaceRecessed,
                    borderColor: hostValidation.valid
                      ? theme.borderStrong
                      : theme.danger,
                    color: theme.textPrimary,
                    fontFamily: MONO_FONT,
                  },
                ]}
              />
              {!hostValidation.valid ? (
                <Text style={[styles.validationMsg, { color: theme.danger }]}>
                  {hostValidation.error}
                </Text>
              ) : null}
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>
                Target Port (1–65535)
              </Text>
              <TextInput
                value={portDraft}
                onChangeText={setPortDraft}
                onBlur={commitWifiDraft}
                keyboardType="number-pad"
                placeholder="21324"
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.textInput,
                  {
                    backgroundColor: theme.surfaceRecessed,
                    borderColor: portValidation.valid
                      ? theme.borderStrong
                      : theme.danger,
                    color: theme.textPrimary,
                    fontFamily: MONO_FONT,
                  },
                ]}
              />
              {!portValidation.valid ? (
                <Text style={[styles.validationMsg, { color: theme.danger }]}>
                  {portValidation.error}
                </Text>
              ) : null}
            </View>

            <ToggleRow
              label="Automatic Wi-Fi Reconnect"
              description="Automatically re-establish ESP socket after Wi-Fi drop"
              value={wifi.autoReconnect}
              onValueChange={(autoReconnect) => updateWifi({ autoReconnect })}
            />

            {wifi.autoReconnect ? (
              <ParameterSlider
                label="Reconnect Retry Interval"
                value={wifi.reconnectIntervalMs}
                min={500}
                max={15000}
                step={500}
                unit="ms"
                onChange={(reconnectIntervalMs) =>
                  updateWifi({ reconnectIntervalMs })
                }
              />
            ) : null}

            <Pressable
              onPress={() => {
                if (isWifiConnected) {
                  void syncBoxOrchestrator.disconnectWifi();
                } else if (hostValidation.valid && portValidation.valid) {
                  updateWifi({ host: hostDraft.trim(), port: parsedPort });
                  void syncBoxOrchestrator.connectWifi();
                }
              }}
              style={[
                styles.actionButton,
                {
                  backgroundColor: isWifiConnected ? theme.danger : theme.accent,
                  opacity:
                    !isWifiConnected &&
                    (!hostValidation.valid || !portValidation.valid)
                      ? 0.5
                      : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.actionButtonText,
                  { color: isWifiConnected ? '#FFFFFF' : theme.accentText },
                ]}
              >
                {isWifiConnected
                  ? 'DISCONNECT WI-FI LINK'
                  : `CONNECT TO ${hostDraft.trim() || 'ESP'}:${portDraft}`}
              </Text>
            </Pressable>
          </Card>

          {/* Automatic Discovery Card */}
          <Card
            style={layout.columns === 2 ? { flex: 1 } : undefined}
            eyebrow="AUTOMATIC DISCOVERY"
            title="mDNS & UDP Broadcast Scanner"
            subtitle={`Scanning ${wifi.discoveryServiceType} and UDP port ${wifi.discoveryBroadcastPort}`}
            rightSlot={
              <Pressable
                onPress={() => {
                  if (isDiscovering) {
                    void syncBoxOrchestrator.stopWifiDiscovery();
                  } else {
                    void syncBoxOrchestrator.startWifiDiscovery();
                  }
                }}
                style={[
                  styles.scanChipBtn,
                  {
                    backgroundColor: isDiscovering
                      ? theme.warningSoft
                      : theme.accentSoft,
                    borderColor: isDiscovering ? theme.warning : theme.accent,
                  },
                ]}
              >
                <RefreshScanIcon
                  size={14}
                  color={isDiscovering ? theme.warning : theme.accent}
                />
                <Text
                  style={[
                    styles.scanChipText,
                    { color: isDiscovering ? theme.warning : theme.accent },
                  ]}
                >
                  {isDiscovering ? 'STOP SCAN' : 'DISCOVER'}
                </Text>
              </Pressable>
            }
          >
            {discoveredWifi.length === 0 ? (
              <View
                style={[
                  styles.emptyBox,
                  {
                    backgroundColor: theme.surfaceRecessed,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Text
                  style={[styles.emptyTitle, { color: theme.textPrimary }]}
                >
                  {isDiscovering
                    ? 'Listening for ESP mDNS / UDP beacons...'
                    : 'No Discovered ESP Nodes Yet'}
                </Text>
                <Text
                  style={[styles.emptyCaption, { color: theme.textSecondary }]}
                >
                  Tap DISCOVER to probe the local Wi-Fi LAN via Android
                  NsdManager mDNS and UDP broadcast, or enter your ESP IP
                  manually.
                </Text>
              </View>
            ) : (
              <View style={styles.deviceList}>
                {discoveredWifi.map((dev) => (
                  <Pressable
                    key={dev.id}
                    onPress={() => {
                      setHostDraft(dev.host);
                      setPortDraft(String(dev.port));
                      updateWifi({
                        host: dev.host,
                        port: dev.port,
                        protocol: dev.protocol,
                      });
                    }}
                    style={[
                      styles.deviceItem,
                      {
                        backgroundColor: theme.surfaceRecessed,
                        borderColor:
                          wifi.host === dev.host
                            ? theme.accent
                            : theme.border,
                      },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.deviceItemName,
                          { color: theme.textPrimary },
                        ]}
                      >
                        {dev.name}
                      </Text>
                      <Text
                        style={[
                          styles.deviceItemMeta,
                          { color: theme.textSecondary, fontFamily: MONO_FONT },
                        ]}
                      >
                        {`${dev.host}:${dev.port} • ${dev.discoverySource.toUpperCase()}${
                          dev.firmwareHint ? ` • ${dev.firmwareHint}` : ''
                        }`}
                      </Text>
                    </View>
                    <StatusPill label="SELECT" tone="accent" />
                  </Pressable>
                ))}
              </View>
            )}
          </Card>
        </View>
      ) : (
        /* USB Host Panel */
        <View
          style={[
            styles.responsiveRow,
            { flexDirection: layout.columns === 2 ? 'row' : 'column' },
          ]}
        >
          <Card
            style={layout.columns === 2 ? { flex: 1.1 } : undefined}
            accentBarColor={isUsbConnected ? theme.success : theme.accent}
            eyebrow="USB HOST ENUMERATION"
            title="Attached USB OTG Devices"
            subtitle="Supports Espressif Native USB, CP210x, CH340/CH9102, FTDI & CDC-ACM"
            rightSlot={
              <Pressable
                onPress={() => {
                  void syncBoxOrchestrator.refreshUsbDevices();
                }}
                style={[
                  styles.scanChipBtn,
                  {
                    backgroundColor: theme.accentSoft,
                    borderColor: theme.accent,
                  },
                ]}
              >
                <RefreshScanIcon size={14} color={theme.accent} />
                <Text style={[styles.scanChipText, { color: theme.accent }]}>
                  RESCAN USB
                </Text>
              </Pressable>
            }
          >
            {connectedUsb && isUsbConnected ? (
              <View
                style={[
                  styles.activeUsbBanner,
                  {
                    backgroundColor: theme.successSoft,
                    borderColor: theme.success,
                  },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text
                    style={[styles.deviceItemName, { color: theme.textPrimary }]}
                  >
                    {connectedUsb.productName ?? connectedUsb.chipsetFamily}
                  </Text>
                  <Text
                    style={[
                      styles.deviceItemMeta,
                      { color: theme.textSecondary, fontFamily: MONO_FONT },
                    ]}
                  >
                    {`VID 0x${connectedUsb.vendorId
                      .toString(16)
                      .toUpperCase()
                      .padStart(4, '0')} : PID 0x${connectedUsb.productId
                      .toString(16)
                      .toUpperCase()
                      .padStart(4, '0')} • ${connectedUsb.chipsetFamily}`}
                  </Text>
                </View>
                <Pressable
                  onPress={() => {
                    void syncBoxOrchestrator.disconnectUsbDevice();
                  }}
                  style={[
                    styles.smallDangerBtn,
                    { backgroundColor: theme.danger },
                  ]}
                >
                  <Text style={styles.smallDangerText}>DISCONNECT</Text>
                </Pressable>
              </View>
            ) : null}

            {usbDevices.length === 0 ? (
              <View
                style={[
                  styles.emptyBox,
                  {
                    backgroundColor: theme.surfaceRecessed,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Text
                  style={[styles.emptyTitle, { color: theme.textPrimary }]}
                >
                  No USB Devices Detected
                </Text>
                <Text
                  style={[styles.emptyCaption, { color: theme.textSecondary }]}
                >
                  Connect your ESP32 / ESP8266 board using a USB-C OTG adapter
                  and a data-enabled USB cable, then tap RESCAN USB.
                </Text>
              </View>
            ) : (
              <View style={styles.deviceList}>
                {usbDevices.map((dev) => {
                  const isCurrent =
                    isUsbConnected && connectedUsb?.deviceId === dev.deviceId;
                  return (
                    <View
                      key={dev.deviceId}
                      style={[
                        styles.deviceItem,
                        {
                          backgroundColor: theme.surfaceRecessed,
                          borderColor: isCurrent
                            ? theme.success
                            : dev.isSupportedEspBridge
                              ? theme.borderStrong
                              : theme.danger,
                        },
                      ]}
                    >
                      <View style={{ flex: 1, gap: 3 }}>
                        <Text
                          style={[
                            styles.deviceItemName,
                            { color: theme.textPrimary },
                          ]}
                        >
                          {dev.productName ?? dev.deviceName}
                        </Text>
                        <Text
                          style={[
                            styles.deviceItemMeta,
                            {
                              color: theme.textSecondary,
                              fontFamily: MONO_FONT,
                            },
                          ]}
                        >
                          {`${dev.chipsetFamily} • VID:0x${dev.vendorId
                            .toString(16)
                            .toUpperCase()
                            .padStart(4, '0')} PID:0x${dev.productId
                            .toString(16)
                            .toUpperCase()
                            .padStart(4, '0')}`}
                        </Text>
                        <Text
                          style={[
                            styles.deviceItemMeta,
                            { color: theme.textMuted },
                          ]}
                        >
                          {`Permission: ${
                            dev.hasPermission ? 'Granted' : 'Prompt Required'
                          }${
                            dev.manufacturerName
                              ? ` • ${dev.manufacturerName}`
                              : ''
                          }`}
                        </Text>
                      </View>

                      <Pressable
                        disabled={!dev.isSupportedEspBridge}
                        onPress={() => {
                          if (isCurrent) {
                            void syncBoxOrchestrator.disconnectUsbDevice();
                          } else {
                            void syncBoxOrchestrator.connectUsbDevice(dev);
                          }
                        }}
                        style={[
                          styles.usbConnectBtn,
                          {
                            backgroundColor: !dev.isSupportedEspBridge
                              ? theme.surface
                              : isCurrent
                                ? theme.danger
                                : theme.accent,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.usbConnectBtnText,
                            {
                              color: !dev.isSupportedEspBridge
                                ? theme.textMuted
                                : isCurrent
                                  ? '#FFFFFF'
                                  : theme.accentText,
                            },
                          ]}
                        >
                          {!dev.isSupportedEspBridge
                            ? 'UNSUPPORTED'
                            : isCurrent
                              ? 'DISCONNECT'
                              : 'CONNECT'}
                        </Text>
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            )}
          </Card>

          <Card
            style={layout.columns === 2 ? { flex: 0.9 } : undefined}
            eyebrow="USB SERIAL PARAMETERS"
            title="Baud Rate & Reconnection"
            subtitle="High-speed UART settings for continuous real-time LED streaming"
          >
            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>
              Baud Rate (bps)
            </Text>
            <View style={styles.baudGrid}>
              {SUPPORTED_BAUD_RATES.map((baud) => {
                const selected = usb.baudRate === baud;
                return (
                  <Pressable
                    key={baud}
                    onPress={() => updateUsb({ baudRate: baud })}
                    style={[
                      styles.baudChip,
                      {
                        backgroundColor: selected
                          ? theme.accentSoft
                          : theme.surfaceRecessed,
                        borderColor: selected ? theme.accent : theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.baudChipText,
                        {
                          color: selected ? theme.accent : theme.textSecondary,
                          fontFamily: MONO_FONT,
                        },
                      ]}
                    >
                      {baud >= 1000000
                        ? `${(baud / 1000000).toFixed(1)}M`
                        : `${baud / 1000}k`}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <ToggleRow
              label="Auto-Reconnect on USB Re-Attach"
              description="Automatically reopen serial port when ESP cable is re-plugged"
              value={usb.autoReconnect}
              onValueChange={(autoReconnect) => updateUsb({ autoReconnect })}
            />
          </Card>
        </View>
      )}

      {/* Connection Diagnostics Panel */}
      <Card
        eyebrow="LINK DIAGNOSTICS"
        title="Connection Health & Probe"
        subtitle="Verify transport write latency, MTU, packet counters, and error states"
        rightSlot={
          <Pressable
            onPress={() => {
              void syncBoxOrchestrator.runDiagnostics(activeTransport);
            }}
            style={[
              styles.scanChipBtn,
              {
                backgroundColor: theme.accentSoft,
                borderColor: theme.accent,
              },
            ]}
          >
            <Text style={[styles.scanChipText, { color: theme.accent }]}>
              {isRunningDiag ? 'PROBING...' : 'RUN DIAGNOSTICS'}
            </Text>
          </Pressable>
        }
      >
        {lastDiagnostics ? (
          <View style={{ gap: SPACING.sm }}>
            <View style={styles.diagMetricsGrid}>
              <MetricTile
                label="Reachability"
                value={lastDiagnostics.reachable ? 'ONLINE' : 'OFFLINE'}
                sublabel={lastDiagnostics.endpointSummary}
                highlightColor={
                  lastDiagnostics.reachable ? theme.success : theme.danger
                }
              />
              <MetricTile
                label="Write / RTT"
                value={
                  lastDiagnostics.roundTripLatencyMs !== null
                    ? lastDiagnostics.roundTripLatencyMs.toFixed(2)
                    : lastDiagnostics.writeLatencyUs !== null
                      ? (lastDiagnostics.writeLatencyUs / 1000).toFixed(2)
                      : '—'
                }
                unit="ms"
                sublabel={`MTU ${lastDiagnostics.mtuBytes} bytes`}
              />
              <MetricTile
                label="Packets Sent"
                value={String(lastDiagnostics.packetsSentTotal)}
                sublabel={`${(lastDiagnostics.bytesSentTotal / 1024).toFixed(1)} KB total`}
              />
              <MetricTile
                label="Errors / Drops"
                value={`${lastDiagnostics.consecutiveErrors}`}
                unit={`/${lastDiagnostics.packetsDroppedTotal}`}
                sublabel={lastDiagnostics.lastErrorMessage ?? 'No transport faults'}
                highlightColor={
                  lastDiagnostics.consecutiveErrors > 0
                    ? theme.danger
                    : theme.success
                }
              />
            </View>
          </View>
        ) : (
          <Text style={[styles.emptyCaption, { color: theme.textSecondary }]}>
            Tap RUN DIAGNOSTICS to measure real-time USB bulk transfer or Wi-Fi
            socket latency and inspect hardware link counters.
          </Text>
        )}
      </Card>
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
  inputGroup: {
    marginTop: SPACING.sm,
    gap: 5,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  textInput: {
    minHeight: 42,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  validationMsg: {
    fontSize: 11,
    fontWeight: '600',
  },
  actionButton: {
    marginTop: SPACING.sm,
    minHeight: 46,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  scanChipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
  },
  scanChipText: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  emptyBox: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    gap: 6,
  },
  emptyTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  emptyCaption: {
    fontSize: 12,
    lineHeight: 17,
  },
  deviceList: {
    gap: 8,
  },
  deviceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.sm,
    gap: 10,
  },
  deviceItemName: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  deviceItemMeta: {
    fontSize: 11,
  },
  activeUsbBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.sm,
    marginBottom: SPACING.sm,
    gap: 10,
  },
  smallDangerBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADIUS.sm,
  },
  smallDangerText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  usbConnectBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
  },
  usbConnectBtnText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  baudGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 6,
    marginBottom: SPACING.xs,
  },
  baudChip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
  },
  baudChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  diagMetricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
});
