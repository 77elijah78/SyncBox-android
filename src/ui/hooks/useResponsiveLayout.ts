import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface ResponsiveLayoutMetrics {
  width: number;
  height: number;
  isLandscape: boolean;
  isCompactPhone: boolean;
  isExpandedScreen: boolean;
  /** Render left vertical navigation rail instead of bottom dock in landscape or wide screens */
  useSideRail: boolean;
  /** Number of columns for primary dashboard/settings layout */
  columns: 1 | 2;
  horizontalPadding: number;
  contentMaxWidth: number;
  insets: {
    top: number;
    bottom: number;
    left: number;
    right: number;
  };
}

export function useResponsiveLayout(): ResponsiveLayoutMetrics {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const isLandscape = width > height;
  const isCompactPhone = Math.min(width, height) < 360;
  const isExpandedScreen = width >= 680;
  const useSideRail = isLandscape || width >= 700;
  const columns: 1 | 2 = width >= 680 ? 2 : 1;
  const horizontalPadding = isCompactPhone ? 12 : width >= 700 ? 24 : 16;

  return {
    width,
    height,
    isLandscape,
    isCompactPhone,
    isExpandedScreen,
    useSideRail,
    columns,
    horizontalPadding,
    contentMaxWidth: 1120,
    insets,
  };
}
