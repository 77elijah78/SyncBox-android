import React, { useCallback, useEffect } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useTheme } from '@/ui/theme/ThemeContext';
import { RADIUS } from '@/ui/theme/tokens';

export interface ParameterSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  formatValue?: (val: number) => string;
  onChange: (next: number) => void;
  accentColor?: string;
}

const MONO_FONT = Platform.select({ android: 'monospace', default: 'monospace' });

export const ParameterSlider: React.FC<ParameterSliderProps> = React.memo(
  ({
    label,
    value,
    min,
    max,
    step = 1,
    unit = '',
    formatValue,
    onChange,
    accentColor,
  }) => {
    const theme = useTheme();
    const activeColor = accentColor ?? theme.accent;
    const trackWidth = useSharedValue(1);
    const ratio = useSharedValue(
      max > min ? Math.max(0, Math.min(1, (value - min) / (max - min))) : 0
    );
    const lastDispatched = useSharedValue(value);

    useEffect(() => {
      const nextRatio =
        max > min ? Math.max(0, Math.min(1, (value - min) / (max - min))) : 0;
      ratio.value = nextRatio;
      lastDispatched.value = value;
    }, [value, min, max, ratio, lastDispatched]);

    const commitValue = useCallback(
      (nextVal: number) => {
        onChange(nextVal);
      },
      [onChange]
    );

    const panAndTapGesture = Gesture.Pan()
      .minDistance(0)
      .onBegin((e) => {
        'worklet';
        const w = Math.max(1, trackWidth.value);
        const clampedRatio = Math.max(0, Math.min(1, e.x / w));
        ratio.value = clampedRatio;
        const raw = min + clampedRatio * (max - min);
        const quantized = Math.round((raw - min) / step) * step + min;
        const bounded = Number(Math.max(min, Math.min(max, quantized)).toFixed(3));
        if (bounded !== lastDispatched.value) {
          lastDispatched.value = bounded;
          runOnJS(commitValue)(bounded);
        }
      })
      .onUpdate((e) => {
        'worklet';
        const w = Math.max(1, trackWidth.value);
        const clampedRatio = Math.max(0, Math.min(1, e.x / w));
        ratio.value = clampedRatio;
        const raw = min + clampedRatio * (max - min);
        const quantized = Math.round((raw - min) / step) * step + min;
        const bounded = Number(Math.max(min, Math.min(max, quantized)).toFixed(3));
        if (bounded !== lastDispatched.value) {
          lastDispatched.value = bounded;
          runOnJS(commitValue)(bounded);
        }
      });

    const fillStyle = useAnimatedStyle(() => ({
      width: `${Math.round(ratio.value * 1000) / 10}%`,
    }));

    const thumbStyle = useAnimatedStyle(() => ({
      transform: [{ translateX: ratio.value * Math.max(0, trackWidth.value - 18) }],
    }));

    const handleTrackLayout = (e: LayoutChangeEvent) => {
      trackWidth.value = e.nativeEvent.layout.width;
    };

    const stepAdjust = (delta: number) => {
      const next = Number(Math.max(min, Math.min(max, value + delta)).toFixed(3));
      onChange(next);
    };

    const displayString = formatValue
      ? formatValue(value)
      : `${value}${unit ? ` ${unit}` : ''}`;

    return (
      <View style={styles.wrapper}>
        <View style={styles.topRow}>
          <Text style={[styles.label, { color: theme.textPrimary }]}>{label}</Text>
          <Text
            style={[
              styles.readout,
              {
                color: activeColor,
                fontFamily: MONO_FONT,
              },
            ]}
          >
            {displayString}
          </Text>
        </View>

        <View style={styles.controlRow}>
          <Pressable
            onPress={() => stepAdjust(-step)}
            accessibilityRole="button"
            accessibilityLabel={`Decrease ${label}`}
            style={[
              styles.stepBtn,
              {
                backgroundColor: theme.surfaceRecessed,
                borderColor: theme.border,
              },
            ]}
          >
            <Text style={[styles.stepBtnText, { color: theme.textSecondary }]}>−</Text>
          </Pressable>

          <GestureDetector gesture={panAndTapGesture}>
            <View
              onLayout={handleTrackLayout}
              style={styles.gestureHitbox}
            >
              <View
                style={[
                  styles.trackBg,
                  {
                    backgroundColor: theme.surfaceRecessed,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Animated.View
                  style={[
                    styles.trackFill,
                    { backgroundColor: activeColor },
                    fillStyle,
                  ]}
                />
              </View>
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.thumb,
                  {
                    backgroundColor: theme.surfaceElevated,
                    borderColor: activeColor,
                  },
                  thumbStyle,
                ]}
              />
            </View>
          </GestureDetector>

          <Pressable
            onPress={() => stepAdjust(step)}
            accessibilityRole="button"
            accessibilityLabel={`Increase ${label}`}
            style={[
              styles.stepBtn,
              {
                backgroundColor: theme.surfaceRecessed,
                borderColor: theme.border,
              },
            ]}
          >
            <Text style={[styles.stepBtnText, { color: theme.textSecondary }]}>+</Text>
          </Pressable>
        </View>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  wrapper: {
    paddingVertical: 6,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  readout: {
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  controlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: {
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 18,
  },
  gestureHitbox: {
    flex: 1,
    height: 34,
    justifyContent: 'center',
    position: 'relative',
  },
  trackBg: {
    height: 8,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    overflow: 'hidden',
  },
  trackFill: {
    height: '100%',
    borderRadius: RADIUS.pill,
  },
  thumb: {
    position: 'absolute',
    left: 0,
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2.5,
  },
});
