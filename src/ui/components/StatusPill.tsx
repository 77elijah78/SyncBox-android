import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@/ui/theme/ThemeContext';
import { RADIUS } from '@/ui/theme/tokens';

export type PillTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

export interface StatusPillProps {
  label: string;
  tone?: PillTone;
  pulsing?: boolean;
}

export const StatusPill: React.FC<StatusPillProps> = React.memo(
  ({ label, tone = 'neutral', pulsing = false }) => {
    const theme = useTheme();
    const opacity = useSharedValue(1);

    useEffect(() => {
      if (pulsing) {
        opacity.value = withRepeat(
          withSequence(
            withTiming(0.32, { duration: 680 }),
            withTiming(1, { duration: 680 })
          ),
          -1,
          false
        );
      } else {
        cancelAnimation(opacity);
        opacity.value = 1;
      }
      return () => {
        cancelAnimation(opacity);
      };
    }, [pulsing, opacity]);

    const dotAnimatedStyle = useAnimatedStyle(() => ({
      opacity: opacity.value,
    }));

    const palette = (() => {
      switch (tone) {
        case 'accent':
          return { bg: theme.accentSoft, fg: theme.accent, border: theme.accent };
        case 'success':
          return { bg: theme.successSoft, fg: theme.success, border: theme.success };
        case 'warning':
          return { bg: theme.warningSoft, fg: theme.warning, border: theme.warning };
        case 'danger':
          return { bg: theme.dangerSoft, fg: theme.danger, border: theme.danger };
        default:
          return {
            bg: theme.surfaceRecessed,
            fg: theme.textSecondary,
            border: theme.border,
          };
      }
    })();

    return (
      <View
        style={[
          styles.pill,
          {
            backgroundColor: palette.bg,
            borderColor: palette.border,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.dot,
            { backgroundColor: palette.fg },
            dotAnimatedStyle,
          ]}
        />
        <Text style={[styles.label, { color: palette.fg }]} numberOfLines={1}>
          {label}
        </Text>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 4,
    gap: 6,
  },
  dot: {
    width: 6.5,
    height: 6.5,
    borderRadius: 4,
  },
  label: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
});
