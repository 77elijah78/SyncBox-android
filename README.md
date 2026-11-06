# SyncBox — Android Companion Application

**SyncBox** is a lightweight, high-performance Android companion application engineered for external ESP32 / ESP8266 ambient lighting and visual-telemetry controllers. It captures Android screen frames via `MediaProjection`, extracts and conditions edge RGB zones natively in Kotlin with zero `Bitmap` allocations, and streams real-time packets to an ESP controller over **USB OTG Serial** or **Wi-Fi (UDP / TCP)**.

---

## 1. Technology Stack

| Layer | Technology |
| :--- | :--- |
| Framework | React Native `0.81` + Expo SDK `54` (`newArchEnabled: true`, Expo Development Build / EAS Build) |
| Language | Strict TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`) + Kotlin (`com.syncbox.engine`) |
| Target Platform | **Android Exclusive** (`platforms: ['android']`, API 24–35 / Android 14+ compliant) |
| State Management | Zustand (`useSettingsStore` persisted via native `SharedPreferences` + isolated `useRuntimeStore` slices) |
| Animations & Gestures | `react-native-reanimated` v4 + `react-native-gesture-handler` |
| Vector UI & Visualizer | Custom zero-font-bloat SVG hardware icons & live perimeter canvas (`react-native-svg`) |
| Native USB Serial | Android `UsbManager` + `usb-serial-for-android` (Espressif Native USB, CP210x, CH340, CH9102, FTDI, PL2303, CDC-ACM) |

---

## 2. Modular Architecture

The codebase is organized into **9 independent modules** across TypeScript (`src/modules/*`) and the local Expo Kotlin native module (`modules/syncbox-native/android/src/main/java/com/syncbox/engine/*`):

1. **Screen Capture Engine**
   - Native: `capture/ScreenCaptureService.kt` + `capture/ScreenCaptureEngine.kt`
   - Controller: `src/modules/capture/ScreenCaptureManager.ts`
   - Runs as an Android `ForegroundService` (`FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION`) with a persistent notification and inline **Stop Sync** action. Hardware-downscales frames directly inside `VirtualDisplay` -> `ImageReader` (`RGBA_8888`, `maxImages = 2`) and supports dynamic `VirtualDisplay.resize()` on Android 14+ without re-prompting user consent.
2. **Image Processing Engine**
   - Native: `processing/ImageProcessingEngine.kt`
   - Controller: `src/modules/processing/ImageProcessingManager.ts`
   - Reads directly from `Image.Plane.buffer` (`rowStride` / `pixelStride`) with **zero `Bitmap` copies**, applies a precomputed 256-entry perceptual gamma + brightness + dark-cutoff LUT, and executes Q8 fixed-point temporal EMA smoothing.
3. **Edge Data Extraction Engine**
   - Native: `processing/EdgeExtractionEngine.kt`
   - Controller: `src/modules/edge/EdgeExtractionManager.ts`
   - Precomputes integer pixel bounding rectangles for **Top, Right, Bottom, and Left** edges with configurable LED counts, scan directions (`normal` / `reverse`), bezel insets, sampling depth, corner-overlap exclusion, inter-frame delta detection, and hardware calibration patterns.
4. **USB Communication Manager**
   - Native: `usb/UsbCommunicationManager.kt`
   - Controller: `src/modules/usb/UsbManager.ts`
   - Implements Android USB Host enumeration, Android 14-compliant explicit `PendingIntent` USB permission negotiation, VID/PID ESP bridge detection (`0x303A`, `0x10C4`, `0x1A86`, `0x0403`, `0x067B`), configurable UART line parameters (`57600`–`2000000` baud, DTR/RTS safe defaults), auto-reconnection on cable re-attach, and write-latency diagnostics.
5. **Wi-Fi Communication Manager**
   - Native: `wifi/WifiCommunicationManager.kt`
   - Controller: `src/modules/wifi/WifiManager.ts`
   - Supports low-latency **UDP** (`IPTOS_LOWDELAY` `0x10` + reusable `DatagramPacket`) and **TCP** (`TCP_NODELAY`), native mDNS discovery (`NsdManager`) + UDP broadcast probing, `ConnectivityManager.NetworkCallback` link monitoring, and exponential-backoff reconnection.
6. **ESP Device Manager**
   - Controller: `src/modules/device/EspDeviceManager.ts`
   - Unified hardware session coordinator enabling live switching between USB OTG and Wi-Fi links and running transport diagnostics.
7. **Real-Time Data Transmission Engine & Pluggable Protocol Adapter**
   - Native: `transmission/NativeTransmissionEngine.kt` + `transmission/ProtocolAdapter.kt`
   - Controller: `src/modules/transmission/TransmissionEngine.ts` + `src/modules/transmission/ProtocolAdapter.ts`
   - Uses a lock-free conflated latest-frame slot (`AtomicReference<ProcessedEdgeFrame?>`) so capture never blocks on I/O and memory never accumulates. Supports `full_on_change`, `sparse_delta`, and `continuous` transmission modes.
8. **Application Settings**
   - Store: `src/modules/settings/useSettingsStore.ts` + `defaultSettings.ts`
   - Persists all hardware, capture, edge, protocol, and theme settings natively via Android `SharedPreferences` (zero third-party database/storage bloat).
9. **Dashboard & Monitoring UI**
   - UI Layer: `src/ui/screens/*`, `src/ui/components/*`, `src/ui/navigation/SyncBoxShell.tsx`
   - Includes **Dashboard**, **Device Management**, **Screen Capture**, **Edge Configuration** (with interactive SVG perimeter editor & live ESP LED calibration tester), and **Settings**, adapting between a portrait bottom dock and a landscape/tablet side navigation rail.

---

## 3. Native Module Interface (`SyncBoxNative`)

Defined in `modules/syncbox-native/index.ts` and `SyncBoxNativeModule.kt`:

- **Lifecycle & Capture**:
  - `requestAndStartCaptureAsync(config: CaptureConfig): Promise<CaptureStateEvent>`
  - `stopCaptureAsync(): Promise<void>`
  - `updateCaptureConfigAsync(config: CaptureConfig): Promise<void>`
  - `setUiPreviewEnabledAsync(enabled: boolean, previewHz: number): Promise<void>`
- **USB Host Serial**:
  - `listUsbDevicesAsync(): Promise<UsbDeviceInfo[]>`
  - `requestUsbPermissionAsync(deviceId: number): Promise<boolean>`
  - `connectUsbDeviceAsync(deviceId: number, params: UsbSerialParams): Promise<UsbStateEvent>`
  - `disconnectUsbDeviceAsync(): Promise<void>`
  - `updateUsbParamsAsync(params: UsbSerialParams): Promise<void>`
- **Wi-Fi & Discovery**:
  - `connectWifiAsync(params: WifiConnectionParams): Promise<WifiStateEvent>`
  - `disconnectWifiAsync(): Promise<void>`
  - `startWifiDiscoveryAsync(serviceType: string, broadcastPort: number): Promise<void>`
  - `stopWifiDiscoveryAsync(): Promise<void>`
- **Transmission & Diagnostics**:
  - `setActiveTransportAsync(transport: 'usb' | 'wifi'): Promise<void>`
  - `configureTransmissionAsync(config: TransmissionConfig): Promise<void>`
  - `startTransmissionAsync(config: TransmissionConfig): Promise<void>`
  - `stopTransmissionAsync(): Promise<void>`
  - `sendRawPacketAsync(bytes: number[]): Promise<boolean>`
  - `sendTestFrameAsync(rgbFlat: number[], config: TransmissionConfig): Promise<boolean>`
  - `runConnectionDiagnosticsAsync(transport: 'usb' | 'wifi'): Promise<ConnectionDiagnosticsResult>`
- **Native Events** (throttled & event-driven — zero JS polling):
  - `onTelemetry`, `onEdgePreview`, `onCaptureStateChanged`, `onUsbStateChanged`, `onWifiStateChanged`, `onDeviceDiscovered`, `onError`

---

## 4. Customizing the ESP Firmware Protocol Adapter

SyncBox isolates packet encoding from both the UI and transport layers:

1. **No-Rebuild Configuration (Settings -> Protocol Adapter)**:
   Configure preamble hex bytes, full/delta opcodes, 8-bit sequence counter, 16-bit LE zone count header, payload length header (`none` / `u8` / `u16_le` / `u16_be`), LED byte order (`RGB` / `GRB` / `BGR`), checksum (`none` / `xor8` / `sum8` / `crc8` / `crc16_ccitt`), and postamble bytes. Executed directly in Kotlin (`ConfigurableBinaryProtocolAdapter`).
2. **Custom TypeScript Adapter (Rapid Firmware Prototyping)**:
   Implement `EspProtocolAdapter` in TypeScript and register via `protocolAdapterRegistry.registerCustomAdapter(myAdapter)`, then select `Custom JS` mode.
3. **Custom Native Kotlin Adapter (Zero-Allocation Production)**:
   Implement `com.syncbox.engine.transmission.EspProtocolAdapter` in `ProtocolAdapter.kt` writing into `outBuffer: ByteArray`.

---

## 5. Application Size & Performance Optimizations

Configured automatically via `plugins/withSyncBoxAndroid.js`, `metro.config.js`, and `eas.json`:

- **Zero per-frame JS bridge traffic**: Capture -> Edge Extraction -> Protocol Encoding -> USB/Wi-Fi socket write executes entirely on native Kotlin background threads.
- **Zero-Bridge Background Mode**: `AppLifecycleObserver` drops `uiPreviewHz` to `0 Hz` when SyncBox is backgrounded while the Kotlin `ForegroundService` continues streaming at full frame rate.
- **R8 Full Mode + Resource Shrinking**: `android.enableMinifyInReleaseBuilds=true`, `android.enableShrinkResourcesInReleaseBuilds=true`, `android.enableR8.fullMode=true`.
- **ARM ABI Target & AAB Delivery**: Strips emulator `x86`/`x86_64` native libraries (`arm64-v8a,armeabi-v7a`) and builds `.aab` Android App Bundles for Play Store ABI/density splits.
- **Zero Font / Decoder Bloat**: Custom SVG icons replace multi-megabyte `.ttf` icon font packs; unused Fresco GIF/WebP native decoders (`expo.gif.enabled=false`, `expo.webp.enabled=false`) and unused Android storage permissions are stripped.

---

## 6. Verification, Hardware Testing & EAS Build Commands

```bash
# 1. Run strict TypeScript verification & unit/integration test suite
npm run typecheck
npm test

# 2. Generate / refresh native Android project via Expo Config Plugin
npm run prebuild:android

# 3. Build & run Development Client directly on a connected physical Android phone (USB Debugging / Wireless ADB)
npx expo run:android --variant debug

# 4. Build internal sideloadable release APK via EAS (for real hardware testing)
npm run eas:build:preview

# 5. Build optimized production Android App Bundle (.aab) via EAS
npm run eas:build:prod
```

### Real Hardware Testing Checklist
1. **Screen Capture & Lifecycle**: Tap **Start Screen Sync**, approve Android's system screen capture prompt, verify the persistent notification appears, switch to a video/game app, test stopping via the notification **Stop Sync** button, and test rotating between portrait and landscape.
2. **Edge Calibration**: Open **Edges**, tap **Edge Identify** or **Index Chase** to confirm zone `#0` alignment and `RGB` vs `GRB` color channel order on your physical LED strip.
3. **USB OTG Serial**: Connect ESP32/ESP8266 via USB-C OTG cable -> verify automatic USB permission prompt -> verify chipset identification (`Espressif Native USB`, `CP210x`, `CH340`, `CH9102`, `FTDI`) and **Run Diagnostics** write latency.
4. **Wi-Fi UDP/TCP**: Connect to the same 2.4 GHz LAN or ESP SoftAP -> tap **Discover** or enter ESP IP -> toggle Wi-Fi briefly off/on to verify automatic socket recovery.
