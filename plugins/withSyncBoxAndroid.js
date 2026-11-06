const fs = require('fs');
const path = require('path');
const {
  withAndroidManifest,
  withDangerousMod,
  withGradleProperties,
  withProjectBuildGradle,
  withAppBuildGradle,
  createRunOncePlugin,
} = require('@expo/config-plugins');

const REQUIRED_PERMISSIONS = [
  'android.permission.FOREGROUND_SERVICE',
  'android.permission.FOREGROUND_SERVICE_MEDIA_PROJECTION',
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.INTERNET',
  'android.permission.ACCESS_NETWORK_STATE',
  'android.permission.ACCESS_WIFI_STATE',
  'android.permission.CHANGE_WIFI_MULTICAST_STATE',
];

const USB_DEVICE_FILTER_XML = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <!-- Espressif Native USB (ESP32-S2 / S3 / C3 / C6 / H2) -->
    <usb-device vendor-id="12346" />
    <!-- Silicon Labs CP210x (CP2102 / CP2104 / CP2105 / CP2108) -->
    <usb-device vendor-id="4292" product-id="60000" />
    <usb-device vendor-id="4292" product-id="60016" />
    <usb-device vendor-id="4292" product-id="60017" />
    <!-- QinHeng CH340 / CH341 / CH9102 -->
    <usb-device vendor-id="6790" product-id="29987" />
    <usb-device vendor-id="6790" product-id="21972" />
    <usb-device vendor-id="6790" product-id="21795" />
    <!-- FTDI FT232R / FT231X -->
    <usb-device vendor-id="1027" product-id="24577" />
    <usb-device vendor-id="1027" product-id="24597" />
    <!-- Prolific PL2303 -->
    <usb-device vendor-id="1659" product-id="8963" />
    <usb-device vendor-id="1659" product-id="9123" />
</resources>
`;

const PROGUARD_KEEP_RULES = `
# --- SyncBox Native & USB Serial Keep Rules ---
-keep class com.syncbox.engine.** { *; }
-keep class com.hoho.android.usbserial.** { *; }
-keep class expo.modules.kotlin.** { *; }
-dontwarn com.hoho.android.usbserial.**
`;

function setGradleProperty(properties, key, value) {
  const existingIndex = properties.findIndex(
    (item) => item.type === 'property' && item.key === key
  );
  const prop = { type: 'property', key, value };
  if (existingIndex >= 0) {
    properties[existingIndex] = prop;
  } else {
    properties.push(prop);
  }
}

function withSyncBoxManifest(config) {
  return withAndroidManifest(config, (modConfig) => {
    const manifest = modConfig.modResults.manifest;

    // 1. Add required permissions without duplicates
    manifest['uses-permission'] = manifest['uses-permission'] || [];
    for (const perm of REQUIRED_PERMISSIONS) {
      const exists = manifest['uses-permission'].some(
        (p) => p.$ && p.$['android:name'] === perm
      );
      if (!exists) {
        manifest['uses-permission'].push({
          $: { 'android:name': perm },
        });
      }
    }

    // 2. Declare USB Host feature (not strictly required so Wi-Fi-only devices remain eligible)
    manifest['uses-feature'] = manifest['uses-feature'] || [];
    const hasUsbHost = manifest['uses-feature'].some(
      (f) => f.$ && f.$['android:name'] === 'android.hardware.usb.host'
    );
    if (!hasUsbHost) {
      manifest['uses-feature'].push({
        $: {
          'android:name': 'android.hardware.usb.host',
          'android:required': 'false',
        },
      });
    }

    // 3. Configure ScreenCaptureService & MainActivity USB attach handling
    const app = manifest.application && manifest.application[0];
    if (app) {
      app.service = app.service || [];
      const serviceName = 'com.syncbox.engine.capture.ScreenCaptureService';
      const hasCaptureService = app.service.some(
        (s) => s.$ && s.$['android:name'] === serviceName
      );
      if (!hasCaptureService) {
        app.service.push({
          $: {
            'android:name': serviceName,
            'android:enabled': 'true',
            'android:exported': 'false',
            'android:foregroundServiceType': 'mediaProjection',
          },
        });
      }

      const mainActivity = (app.activity || []).find(
        (a) => a.$ && (a.$['android:name'] === '.MainActivity' || a.$['android:name']?.endsWith('.MainActivity'))
      );
      if (mainActivity) {
        mainActivity.$['android:launchMode'] = 'singleTask';
        mainActivity['intent-filter'] = mainActivity['intent-filter'] || [];
        const usbAction = 'android.hardware.usb.action.USB_DEVICE_ATTACHED';
        const hasUsbFilter = mainActivity['intent-filter'].some((filter) =>
          (filter.action || []).some((act) => act.$ && act.$['android:name'] === usbAction)
        );
        if (!hasUsbFilter) {
          mainActivity['intent-filter'].push({
            action: [{ $: { 'android:name': usbAction } }],
          });
        }

        mainActivity['meta-data'] = mainActivity['meta-data'] || [];
        const hasUsbMeta = mainActivity['meta-data'].some(
          (m) => m.$ && m.$['android:name'] === usbAction
        );
        if (!hasUsbMeta) {
          mainActivity['meta-data'].push({
            $: {
              'android:name': usbAction,
              'android:resource': '@xml/usb_device_filter',
            },
          });
        }
      }
    }

    return modConfig;
  });
}

function withSyncBoxGradleProperties(config) {
  return withGradleProperties(config, (modConfig) => {
    const props = modConfig.modResults;
    // Enable R8 code shrinking, obfuscation & dead resource removal in release builds
    setGradleProperty(props, 'android.enableMinifyInReleaseBuilds', 'true');
    setGradleProperty(props, 'android.enableProguardInReleaseBuilds', 'true');
    setGradleProperty(props, 'android.enableShrinkResourcesInReleaseBuilds', 'true');
    setGradleProperty(props, 'android.enableR8.fullMode', 'true');
    // Target ARM devices only by default to strip x86/x86_64 emulator native libs from APK/AAB
    setGradleProperty(props, 'reactNativeArchitectures', 'arm64-v8a,armeabi-v7a');
    // Disable unused animated image native decoders to reduce APK/AAB footprint
    setGradleProperty(props, 'expo.gif.enabled', 'false');
    setGradleProperty(props, 'expo.webp.enabled', 'false');
    return modConfig;
  });
}

function withSyncBoxRepositories(config) {
  return withProjectBuildGradle(config, (modConfig) => {
    if (
      modConfig.modResults.language === 'groovy' &&
      !modConfig.modResults.contents.includes('jitpack.io')
    ) {
      modConfig.modResults.contents = modConfig.modResults.contents.replace(
        /allprojects\s*\{\s*repositories\s*\{/,
        `allprojects {\n  repositories {\n    maven { url 'https://www.jitpack.io' }`
      );
    }
    return modConfig;
  });
}

function withSyncBoxAppBuildGradle(config) {
  return withAppBuildGradle(config, (modConfig) => {
    if (
      modConfig.modResults.language === 'groovy' &&
      !modConfig.modResults.contents.includes('resourceConfigurations')
    ) {
      modConfig.modResults.contents = modConfig.modResults.contents.replace(
        /defaultConfig\s*\{/,
        `defaultConfig {\n        resourceConfigurations += ["en"]`
      );
    }
    return modConfig;
  });
}

function withSyncBoxAndroidFiles(config) {
  return withDangerousMod(config, [
    'android',
    async (modConfig) => {
      const projectRoot = modConfig.modRequest.platformProjectRoot;

      // Write res/xml/usb_device_filter.xml
      const xmlDir = path.join(projectRoot, 'app', 'src', 'main', 'res', 'xml');
      fs.mkdirSync(xmlDir, { recursive: true });
      fs.writeFileSync(path.join(xmlDir, 'usb_device_filter.xml'), USB_DEVICE_FILTER_XML, 'utf8');

      // Append ProGuard rules
      const proguardPath = path.join(projectRoot, 'app', 'proguard-rules.pro');
      const existing = fs.existsSync(proguardPath)
        ? fs.readFileSync(proguardPath, 'utf8')
        : '';
      if (!existing.includes('com.syncbox.engine')) {
        fs.writeFileSync(proguardPath, existing + '\n' + PROGUARD_KEEP_RULES, 'utf8');
      }

      return modConfig;
    },
  ]);
}

function withSyncBoxAndroid(config) {
  config = withSyncBoxManifest(config);
  config = withSyncBoxGradleProperties(config);
  config = withSyncBoxRepositories(config);
  config = withSyncBoxAppBuildGradle(config);
  config = withSyncBoxAndroidFiles(config);
  return config;
}

module.exports = createRunOncePlugin(withSyncBoxAndroid, 'with-syncbox-android', '1.0.0');
