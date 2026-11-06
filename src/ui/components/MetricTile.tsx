import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/ui/theme/ThemeContext';
import { RADIUS, SPACING } from '@/ui/theme/tokens';

export interface MetricTileProps {
  label: string;
  value: string;
  unit?: string;
  sublabel?: string;
  highlightColor?: string;
}

const MONO_FONT = Platform.select({ android: 'monospace', default: 'monospace' });

export const MetricTile: React.FC<MetricTileProps> = React.memo(
  ({ label, value, unit, sublabel, highlightColor }) => {
    const theme = useTheme();

    return (
      <View
        style={[
          styles.tile,
          {
            backgroundColor: theme.surfaceRecessed,
            borderColor: theme.border,
          },
        ]}
      >
        <Text style={[styles.label, { color: theme.textMuted }]} numberOfLines={1}>
          {label}
        </Text>
        <View style={styles.valueRow}>
          <Text
            style={[
              styles.value,
              {
                color: highlightColor ?? theme.textPrimary,
                fontFamily: MONO_FONT,
              },
            ]}
            numberOfLines={1}
          >
            {value}
          </Text>
          {unit ? (
            <Text style={[styles.unit, { color: theme.textSecondary }]}>
              {unit}
            </Text>
          ) : null}
        </View>
        {sublabel ? (
          <Text style={[styles.sublabel, { color: theme.textMuted }]} numberOfLines={1}>
            {sublabel}
          </Text>
        ) : null}
      </View>
    );
  }
);

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minWidth: 120,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 10,
  },
  label: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.9,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  value: {
    fontSize: 20,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  unit: {
    fontSize: 11,
    fontWeight: '600',
  },
  sublabel: {
    fontSize: 11,
    marginTop: 3,
  },
});
