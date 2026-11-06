import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@/ui/theme/ThemeContext';
import { RADIUS } from '@/ui/theme/tokens';

export interface ToggleRowProps {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (next: boolean) => void;
  accentColor?: string;
}

export const ToggleRow: React.FC<ToggleRowProps> = React.memo(
  ({ label, description, value, onValueChange, accentColor }) => {
    const theme = useTheme();
    const activeColor = accentColor ?? theme.accent;
    const progress = useSharedValue(value ? 1 : 0);

    useEffect(() => {
      progress.value = withTiming(value ? 1 : 0, { duration: 160 });
    }, [value, progress]);

    const thumbStyle = useAnimatedStyle(() => ({
      transform: [{ translateX: progress.value * 18 }],
    }));

    return (
      <Pressable
        onPress={() => onValueChange(!value)}
        accessibilityRole="switch"
        accessibilityState={{ checked: value }}
        style={styles.row}
      >
        <View style={styles.textBlock}>
          <Text style={[styles.label, { color: theme.textPrimary }]}>{label}</Text>
          {description ? (
            <Text style={[styles.description, { color: theme.textSecondary }]}>
              {description}
            </Text>
          ) : null}
        </View>

        <View
          style={[
            styles.track,
            {
              backgroundColor: value ? activeColor : theme.surfaceRecessed,
              borderColor: value ? activeColor : theme.borderStrong,
            },
          ]}
        >
          <Animated.View
            style={[
              styles.thumb,
              {
                backgroundColor: value ? theme.accentText : theme.textSecondary,
              },
              thumbStyle,
            ]}
          />
        </View>
      </Pressable>
    );
  }
);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
    gap: 12,
  },
  textBlock: {
    flex: 1,
  },
  label: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  description: {
    fontSize: 11.5,
    lineHeight: 16,
    marginTop: 2,
  },
  track: {
    width: 44,
    height: 26,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    padding: 3,
    justifyContent: 'center',
  },
  thumb: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
});
