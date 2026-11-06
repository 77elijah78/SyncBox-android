import React, { useCallback, useEffect, useState } from 'react';
import {
  BackHandler,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import { syncBoxOrchestrator } from '@/modules/runtime/SyncBoxOrchestrator';
import { useResponsiveLayout } from '@/ui/hooks/useResponsiveLayout';
import {
  CaptureScreenIcon,
  DashboardIcon,
  DeviceChipIcon,
  EdgeFrameIcon,
  SettingsGearIcon,
  SyncBoxLogoMark,
} from '@/ui/icons/HardwareIcons';
import { DashboardScreen } from '@/ui/screens/DashboardScreen';
import { DeviceManagementScreen } from '@/ui/screens/DeviceManagementScreen';
import { EdgeConfigurationScreen } from '@/ui/screens/EdgeConfigurationScreen';
import { ScreenCaptureScreen } from '@/ui/screens/ScreenCaptureScreen';
import { SettingsScreen } from '@/ui/screens/SettingsScreen';
import { useTheme } from '@/ui/theme/ThemeContext';
import { RADIUS } from '@/ui/theme/tokens';
import type { ScreenRouteId } from './types';

interface NavTabItem {
  id: ScreenRouteId;
  label: string;
  renderIcon: (color: string, size: number) => React.ReactNode;
}

const NAV_ITEMS: readonly NavTabItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    renderIcon: (color, size) => <DashboardIcon color={color} size={size} />,
  },
  {
    id: 'devices',
    label: 'Devices',
    renderIcon: (color, size) => <DeviceChipIcon color={color} size={size} />,
  },
  {
    id: 'capture',
    label: 'Capture',
    renderIcon: (color, size) => <CaptureScreenIcon color={color} size={size} />,
  },
  {
    id: 'edges',
    label: 'Edges',
    renderIcon: (color, size) => <EdgeFrameIcon color={color} size={size} />,
  },
  {
    id: 'settings',
    label: 'Settings',
    renderIcon: (color, size) => <SettingsGearIcon color={color} size={size} />,
  },
];

export const SyncBoxShell: React.FC = () => {
  const theme = useTheme();
  const layout = useResponsiveLayout();
  const [activeRoute, setActiveRoute] = useState<ScreenRouteId>('dashboard');

  const navigate = useCallback((next: ScreenRouteId) => {
    if (next !== 'edges') {
      syncBoxOrchestrator.stopCalibrationPattern();
    }
    setActiveRoute(next);
  }, []);

  useEffect(() => {
    syncBoxOrchestrator.initialize();
    return () => {
      syncBoxOrchestrator.dispose();
    };
  }, []);

  // Android hardware / gesture back navigation support
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (activeRoute !== 'dashboard') {
        navigate('dashboard');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [activeRoute, navigate]);

  const renderScreen = () => {
    switch (activeRoute) {
      case 'dashboard':
        return <DashboardScreen onNavigate={navigate} />;
      case 'devices':
        return <DeviceManagementScreen />;
      case 'capture':
        return <ScreenCaptureScreen />;
      case 'edges':
        return <EdgeConfigurationScreen />;
      case 'settings':
        return <SettingsScreen />;
    }
  };

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: theme.background,
          paddingTop: layout.insets.top,
          paddingLeft: layout.useSideRail ? 0 : layout.insets.left,
          paddingRight: layout.insets.right,
          flexDirection: layout.useSideRail ? 'row' : 'column',
        },
      ]}
    >
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />

      {/* Landscape / Tablet Side Navigation Rail */}
      {layout.useSideRail ? (
        <View
          style={[
            styles.sideRail,
            {
              backgroundColor: theme.dockBackground,
              borderRightColor: theme.border,
              paddingLeft: Math.max(8, layout.insets.left),
              paddingBottom: Math.max(8, layout.insets.bottom),
            },
          ]}
        >
          <View style={styles.railLogo}>
            <SyncBoxLogoMark
              size={24}
              accentColor={theme.accent}
              coreColor={theme.textPrimary}
            />
          </View>
          {NAV_ITEMS.map((item) => {
            const selected = activeRoute === item.id;
            const fg = selected ? theme.accent : theme.textMuted;
            return (
              <Pressable
                key={item.id}
                onPress={() => navigate(item.id)}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                style={[
                  styles.railItem,
                  selected && {
                    backgroundColor: theme.accentSoft,
                    borderColor: theme.accent,
                  },
                ]}
              >
                {item.renderIcon(fg, 20)}
                <Text style={[styles.railLabel, { color: fg }]} numberOfLines={1}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {/* Active Screen Viewport */}
      <Animated.View
        key={activeRoute}
        entering={FadeIn.duration(140)}
        style={styles.screenContainer}
      >
        {renderScreen()}
      </Animated.View>

      {/* Portrait Phone Bottom Navigation Dock */}
      {!layout.useSideRail ? (
        <View
          style={[
            styles.bottomDock,
            {
              backgroundColor: theme.dockBackground,
              borderTopColor: theme.border,
              paddingBottom: Math.max(8, layout.insets.bottom),
            },
          ]}
        >
          {NAV_ITEMS.map((item) => {
            const selected = activeRoute === item.id;
            const fg = selected ? theme.accent : theme.textMuted;
            return (
              <Pressable
                key={item.id}
                onPress={() => navigate(item.id)}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                style={styles.dockItem}
              >
                <View
                  style={[
                    styles.dockIconWrap,
                    selected && { backgroundColor: theme.accentSoft },
                  ]}
                >
                  {item.renderIcon(fg, layout.isCompactPhone ? 18 : 20)}
                </View>
                <Text
                  style={[
                    styles.dockLabel,
                    {
                      color: fg,
                      fontWeight: selected ? '700' : '600',
                    },
                  ]}
                  numberOfLines={1}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  screenContainer: {
    flex: 1,
  },
  bottomDock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    paddingTop: 6,
    paddingHorizontal: 6,
  },
  dockItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  dockIconWrap: {
    paddingHorizontal: 13,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  dockLabel: {
    fontSize: 10.5,
    letterSpacing: 0.2,
  },
  sideRail: {
    width: 82,
    borderRightWidth: 1,
    alignItems: 'center',
    paddingVertical: 10,
    paddingRight: 8,
    gap: 8,
  },
  railLogo: {
    marginBottom: 8,
  },
  railItem: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 4,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: 'transparent',
    gap: 4,
  },
  railLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
});
