import React from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { useTheme } from '@/ui/theme/ThemeContext';
import { RADIUS, SPACING } from '@/ui/theme/tokens';

export interface CardProps {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  rightSlot?: React.ReactNode;
  accentBarColor?: string;
  children: React.ReactNode;
  style?: ViewStyle;
  compact?: boolean;
}

export const Card: React.FC<CardProps> = React.memo(
  ({
    title,
    subtitle,
    eyebrow,
    rightSlot,
    accentBarColor,
    children,
    style,
    compact = false,
  }) => {
    const theme = useTheme();

    return (
      <View
        style={[
          styles.container,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
            padding: compact ? SPACING.sm : SPACING.md,
          },
          style,
        ]}
      >
        {accentBarColor ? (
          <View
            style={[
              styles.accentStrip,
              { backgroundColor: accentBarColor },
            ]}
          />
        ) : null}

        {title || eyebrow || rightSlot ? (
          <View style={styles.headerRow}>
            <View style={styles.headerTitles}>
              {eyebrow ? (
                <Text style={[styles.eyebrow, { color: theme.accent }]}>
                  {eyebrow}
                </Text>
              ) : null}
              {title ? (
                <Text style={[styles.title, { color: theme.textPrimary }]}>
                  {title}
                </Text>
              ) : null}
              {subtitle ? (
                <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
            {rightSlot ? <View style={styles.rightSlot}>{rightSlot}</View> : null}
          </View>
        ) : null}

        {children}
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  accentStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2.5,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
    gap: SPACING.sm,
  },
  headerTitles: {
    flex: 1,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  subtitle: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  rightSlot: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
});
