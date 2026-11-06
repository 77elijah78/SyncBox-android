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
import type {
  ChannelOrder,
  ChecksumMode,
  DeltaTransmissionMode,
  LengthFieldFormat,
  UsbSerialParity,
} from 'syncbox-native';
import {
  formatHexByteSequence,
  parseHexByteSequence,
} from '@/core/validation/networkValidation';
import { useRuntimeStore } from '@/modules/runtime/useRuntimeStore';
import type { ThemePreference } from '@/modules/settings/defaultSettings';
import { useSettingsStore } from '@/modules/settings/useSettingsStore';
import { Card } from '@/ui/components/Card';
import { ParameterSlider } from '@/ui/components/ParameterSlider';
import { SegmentedControl } from '@/ui/components/SegmentedControl';
import { StatusPill } from '@/ui/components/StatusPill';
import { ToggleRow } from '@/ui/components/ToggleRow';
import { useResponsiveLayout } from '@/ui/hooks/useResponsiveLayout';
import { SyncBoxLogoMark } from '@/ui/icons/HardwareIcons';
import { useTheme } from '@/ui/theme/ThemeContext';
import { RADIUS, SPACING } from '@/ui/theme/tokens';

const MONO_FONT = Platform.select({ android: 'monospace', default: 'monospace' });

export const SettingsScreen: React.FC = () => {
  const theme = useTheme();
  const layout = useResponsiveLayout();

  const nativeAvailable = useRuntimeStore((s) => s.nativeAvailable);

  const themePref = useSettingsStore((s) => s.theme);
  const preferredTransport = useSettingsStore((s) => s.preferredTransport);
  const usb = useSettingsStore((s) => s.usb);
  const wifi = useSettingsStore((s) => s.wifi);
  const processing = useSettingsStore((s) => s.processing);
  const transmission = useSettingsStore((s) => s.transmission);
  const performance = useSettingsStore((s) => s.performance);

  const setTheme = useSettingsStore((s) => s.setTheme);
  const setPreferredTransport = useSettingsStore((s) => s.setPreferredTransport);
  const updateUsb = useSettingsStore((s) => s.updateUsbParams);
  const updateWifi = useSettingsStore((s) => s.updateWifiParams);
  const updateProcessing = useSettingsStore((s) => s.updateProcessing);
  const updateTransmission = useSettingsStore((s) => s.updateTransmission);
  const updateProtocol = useSettingsStore((s) => s.updateProtocolAdapter);
  const updatePerformance = useSettingsStore((s) => s.updatePerformance);
  const resetToDefaults = useSettingsStore((s) => s.resetToDefaults);

  const [preambleDraft, setPreambleDraft] = useState(() =>
    formatHexByteSequence(transmission.protocol.preambleBytes)
  );
  const [postambleDraft, setPostambleDraft] = useState(() =>
    formatHexByteSequence(transmission.protocol.postambleBytes)
  );
  const [serviceTypeDraft, setServiceTypeDraft] = useState(
    wifi.discoveryServiceType
  );

  useEffect(() => {
    setPreambleDraft(formatHexByteSequence(transmission.protocol.preambleBytes));
    setPostambleDraft(
      formatHexByteSequence(transmission.protocol.postambleBytes)
    );
  }, [transmission.protocol.preambleBytes, transmission.protocol.postambleBytes]);

  useEffect(() => {
    setServiceTypeDraft(wifi.discoveryServiceType);
  }, [wifi.discoveryServiceType]);

  const preambleParsed = parseHexByteSequence(preambleDraft);
  const postambleParsed = parseHexByteSequence(postambleDraft);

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
          SYSTEM & ENGINE PREFERENCES
        </Text>
        <Text style={[styles.screenTitle, { color: theme.textPrimary }]}>
          Settings
        </Text>
      </View>

      {/* Theme & Connection Preferences */}
      <View
        style={[
          styles.responsiveRow,
          { flexDirection: layout.columns === 2 ? 'row' : 'column' },
        ]}
      >
        <Card
          style={layout.columns === 2 ? { flex: 1 } : undefined}
          eyebrow="INTERFACE"
          title="Appearance & Theme"
          subtitle="Obsidian dark theme optimized for low ambient room glare"
        >
          <SegmentedControl<ThemePreference>
            value={themePref}
            onChange={setTheme}
            options={[
              { value: 'dark', label: 'Dark' },
              { value: 'light', label: 'Light' },
              { value: 'system', label: 'System' },
            ]}
          />
        </Card>

        <Card
          style={layout.columns === 2 ? { flex: 1 } : undefined}
          eyebrow="CONNECTION PREFERENCES"
          title="Startup & Handshake Behavior"
          subtitle="Default hardware link and session automation"
        >
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
            Preferred Startup Transport
          </Text>
          <SegmentedControl
            value={preferredTransport}
            onChange={setPreferredTransport}
            options={[
              { value: 'wifi', label: 'Wi-Fi' },
              { value: 'usb', label: 'USB OTG' },
            ]}
          />

          <ToggleRow
            label="Auto-Start Transmission on ESP Connect"
            description="Begin streaming packets automatically when ESP connects while capture is active"
            value={performance.autoStartTransmissionOnConnect}
            onValueChange={(autoStartTransmissionOnConnect) =>
              updatePerformance({ autoStartTransmissionOnConnect })
            }
          />
        </Card>
      </View>

      {/* Transmission Engine & Configurable Protocol Adapter */}
      <Card
        accentBarColor={theme.accent}
        eyebrow="TRANSMISSION & PROTOCOL ADAPTER"
        title="ESP Packet Framing & Rate Control"
        subtitle="Isolated protocol adapter configurable to match your custom ESP firmware specification"
      >
        <View
          style={[
            styles.responsiveRow,
            { flexDirection: layout.columns === 2 ? 'row' : 'column' },
          ]}
        >
          <View style={{ flex: 1, gap: 6 }}>
            <ParameterSlider
              label="Max Transmission Frequency"
              value={transmission.maxTransmitHz}
              min={5}
              max={60}
              step={1}
              unit="Hz"
              onChange={(maxTransmitHz) =>
                updateTransmission({ maxTransmitHz })
              }
            />

            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
              Delta Transmission Strategy
            </Text>
            <SegmentedControl<DeltaTransmissionMode>
              value={transmission.deltaMode}
              onChange={(deltaMode) => updateTransmission({ deltaMode })}
              options={[
                { value: 'full_on_change', label: 'On Change' },
                { value: 'sparse_delta', label: 'Sparse Delta' },
                { value: 'continuous', label: 'Continuous' },
              ]}
            />

            <ParameterSlider
              label="Static Screen Keep-Alive"
              value={transmission.keepAliveIntervalMs}
              min={0}
              max={5000}
              step={250}
              unit="ms"
              onChange={(keepAliveIntervalMs) =>
                updateTransmission({ keepAliveIntervalMs })
              }
            />

            <ToggleRow
              label="Auto-Recover Transport on Error"
              description="Reset socket / serial endpoint after consecutive write faults"
              value={transmission.autoRecoverOnError}
              onValueChange={(autoRecoverOnError) =>
                updateTransmission({ autoRecoverOnError })
              }
            />
          </View>

          <View style={{ flex: 1, gap: 8 }}>
            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
              Protocol Adapter Execution Mode
            </Text>
            <SegmentedControl
              value={transmission.protocol.mode}
              onChange={(mode) => updateProtocol({ mode })}
              options={[
                { value: 'configurable_binary', label: 'Framed Binary' },
                { value: 'raw_rgb', label: 'Raw RGB' },
                { value: 'js_passthrough', label: 'Custom JS' },
              ]}
            />

            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
              LED Byte Channel Order
            </Text>
            <SegmentedControl<ChannelOrder>
              value={transmission.protocol.channelOrder}
              onChange={(channelOrder) => updateProtocol({ channelOrder })}
              options={[
                { value: 'RGB', label: 'RGB' },
                { value: 'GRB', label: 'GRB (WS2812)' },
                { value: 'BGR', label: 'BGR' },
              ]}
            />

            {transmission.protocol.mode === 'configurable_binary' ? (
              <>
                <Text
                  style={[styles.fieldLabel, { color: theme.textSecondary }]}
                >
                  Checksum Algorithm
                </Text>
                <View style={styles.chipRow}>
                  {(
                    ['none', 'xor8', 'sum8', 'crc8', 'crc16_ccitt'] as ChecksumMode[]
                  ).map((chk) => {
                    const active = transmission.protocol.checksumMode === chk;
                    return (
                      <Pressable
                        key={chk}
                        onPress={() => updateProtocol({ checksumMode: chk })}
                        style={[
                          styles.optionChip,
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
                            styles.optionChipText,
                            {
                              color: active
                                ? theme.accent
                                : theme.textSecondary,
                              fontFamily: MONO_FONT,
                            },
                          ]}
                        >
                          {chk.toUpperCase()}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text
                  style={[styles.fieldLabel, { color: theme.textSecondary }]}
                >
                  Payload Length Header
                </Text>
                <SegmentedControl<LengthFieldFormat>
                  value={transmission.protocol.lengthFieldFormat}
                  onChange={(lengthFieldFormat) =>
                    updateProtocol({ lengthFieldFormat })
                  }
                  options={[
                    { value: 'none', label: 'None' },
                    { value: 'u8', label: 'U8' },
                    { value: 'u16_le', label: 'U16 LE' },
                    { value: 'u16_be', label: 'U16 BE' },
                  ]}
                />

                <View style={styles.hexRow}>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[styles.fieldLabel, { color: theme.textSecondary }]}
                    >
                      Preamble Hex Bytes
                    </Text>
                    <TextInput
                      value={preambleDraft}
                      onChangeText={setPreambleDraft}
                      onBlur={() => {
                        if (preambleParsed.valid) {
                          updateProtocol({ preambleBytes: preambleParsed.bytes });
                        }
                      }}
                      placeholder="53 42"
                      placeholderTextColor={theme.textMuted}
                      autoCapitalize="characters"
                      style={[
                        styles.hexInput,
                        {
                          backgroundColor: theme.surfaceRecessed,
                          borderColor: preambleParsed.valid
                            ? theme.borderStrong
                            : theme.danger,
                          color: theme.textPrimary,
                          fontFamily: MONO_FONT,
                        },
                      ]}
                    />
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text
                      style={[styles.fieldLabel, { color: theme.textSecondary }]}
                    >
                      Postamble Hex Bytes
                    </Text>
                    <TextInput
                      value={postambleDraft}
                      onChangeText={setPostambleDraft}
                      onBlur={() => {
                        if (postambleParsed.valid) {
                          updateProtocol({
                            postambleBytes: postambleParsed.bytes,
                          });
                        }
                      }}
                      placeholder="(empty)"
                      placeholderTextColor={theme.textMuted}
                      autoCapitalize="characters"
                      style={[
                        styles.hexInput,
                        {
                          backgroundColor: theme.surfaceRecessed,
                          borderColor: postambleParsed.valid
                            ? theme.borderStrong
                            : theme.danger,
                          color: theme.textPrimary,
                          fontFamily: MONO_FONT,
                        },
                      ]}
                    />
                  </View>
                </View>

                <ToggleRow
                  label="Include 8-bit Rolling Sequence Counter"
                  value={transmission.protocol.includeSequenceByte}
                  onValueChange={(includeSequenceByte) =>
                    updateProtocol({ includeSequenceByte })
                  }
                />
                <ToggleRow
                  label="Include 16-bit LE Zone Count Header"
                  value={transmission.protocol.includeZoneCountHeader}
                  onValueChange={(includeZoneCountHeader) =>
                    updateProtocol({ includeZoneCountHeader })
                  }
                />
              </>
            ) : null}
          </View>
        </View>
      </Card>

      {/* USB & Wi-Fi Low-Level Settings */}
      <View
        style={[
          styles.responsiveRow,
          { flexDirection: layout.columns === 2 ? 'row' : 'column' },
        ]}
      >
        <Card
          style={layout.columns === 2 ? { flex: 1 } : undefined}
          eyebrow="USB LOW-LEVEL UART"
          title="USB Serial Line Control"
          subtitle="Keep DTR/RTS disabled for ESP32 boards with auto-reset circuits"
        >
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
            Parity
          </Text>
          <SegmentedControl<UsbSerialParity>
            value={usb.parity}
            onChange={(parity) => updateUsb({ parity })}
            options={[
              { value: 'none', label: 'None' },
              { value: 'even', label: 'Even' },
              { value: 'odd', label: 'Odd' },
            ]}
          />

          <ParameterSlider
            label="Bulk Write Timeout"
            value={usb.writeTimeoutMs}
            min={10}
            max={250}
            step={10}
            unit="ms"
            onChange={(writeTimeoutMs) => updateUsb({ writeTimeoutMs })}
          />

          <ToggleRow
            label="Assert DTR Line"
            description="Caution: DTR+RTS transitions can reset ESP32 NodeMCU boards"
            value={usb.dtr}
            onValueChange={(dtr) => updateUsb({ dtr })}
          />
          <ToggleRow
            label="Assert RTS Line"
            value={usb.rts}
            onValueChange={(rts) => updateUsb({ rts })}
          />
        </Card>

        <Card
          style={layout.columns === 2 ? { flex: 1 } : undefined}
          eyebrow="WI-FI & PERFORMANCE"
          title="Discovery, Capture & Bridge Budget"
          subtitle="Control mDNS service filter and React Native preview cadence"
        >
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
            mDNS Discovery Service Type
          </Text>
          <TextInput
            value={serviceTypeDraft}
            onChangeText={setServiceTypeDraft}
            onBlur={() =>
              updateWifi({
                discoveryServiceType:
                  serviceTypeDraft.trim() || '_syncbox._udp.',
              })
            }
            autoCapitalize="none"
            autoCorrect={false}
            style={[
              styles.hexInput,
              {
                backgroundColor: theme.surfaceRecessed,
                borderColor: theme.borderStrong,
                color: theme.textPrimary,
                fontFamily: MONO_FONT,
              },
            ]}
          />

          <ParameterSlider
            label="Socket Connect Timeout"
            value={wifi.connectTimeoutMs}
            min={500}
            max={10000}
            step={500}
            unit="ms"
            onChange={(connectTimeoutMs) => updateWifi({ connectTimeoutMs })}
          />

          <ParameterSlider
            label="Foreground UI Preview Rate"
            value={performance.uiPreviewHz}
            min={0}
            max={20}
            step={2}
            unit="Hz"
            onChange={(uiPreviewHz) => updatePerformance({ uiPreviewHz })}
          />

          <ParameterSlider
            label="Capture Target FPS"
            value={processing.targetFps}
            min={5}
            max={60}
            step={5}
            unit="FPS"
            onChange={(targetFps) => updateProcessing({ targetFps })}
          />

          <ToggleRow
            label="Zero-Bridge Background Mode"
            description="Suspend JS UI preview events when SyncBox is minimized while Kotlin service streams at full FPS"
            value={performance.pausePreviewInBackground}
            onValueChange={(pausePreviewInBackground) =>
              updatePerformance({ pausePreviewInBackground })
            }
          />
        </Card>
      </View>

      {/* About SyncBox & Reset */}
      <Card
        eyebrow="ABOUT SYNCBOX"
        title="SyncBox Android Companion v1.0.0"
        subtitle="Engineered exclusively for Android with Kotlin MediaProjection, zero-copy ImageReader ByteBuffer extraction, native USB Host serial, and low-latency UDP/TCP transport."
        rightSlot={
          <StatusPill
            label={nativeAvailable ? 'KOTLIN ENGINE LOADED' : 'DEV CLIENT REQUIRED'}
            tone={nativeAvailable ? 'success' : 'warning'}
          />
        }
      >
        <View style={styles.aboutFooter}>
          <View style={styles.aboutBrand}>
            <SyncBoxLogoMark
              size={24}
              accentColor={theme.accent}
              coreColor={theme.textPrimary}
            />
            <Text style={[styles.aboutMeta, { color: theme.textSecondary }]}>
              Package: com.syncbox.companion • R8 + Resource Shrinking + AAB Ready
            </Text>
          </View>

          <Pressable
            onPress={resetToDefaults}
            style={[
              styles.resetBtn,
              {
                backgroundColor: theme.dangerSoft,
                borderColor: theme.danger,
              },
            ]}
          >
            <Text style={[styles.resetBtnText, { color: theme.danger }]}>
              RESET FACTORY DEFAULTS
            </Text>
          </Pressable>
        </View>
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
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
    marginBottom: 4,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  optionChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
  },
  optionChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  hexRow: {
    flexDirection: 'row',
    gap: 10,
  },
  hexInput: {
    minHeight: 40,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    paddingHorizontal: 10,
    fontSize: 13,
  },
  aboutFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  aboutBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  aboutMeta: {
    fontSize: 11.5,
    flex: 1,
  },
  resetBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
  },
  resetBtnText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
});
