import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { StructuredAppError } from '@/core/errors/SyncBoxError';
import { AlertTriangleIcon } from '@/ui/icons/HardwareIcons';
import { useTheme } from '@/ui/theme/ThemeContext';
import { RADIUS, SPACING } from '@/ui/theme/tokens';

export interface ErrorBannerProps {
  error: StructuredAppError;
  onDismiss: (id: string) => void;
}

export const ErrorBanner: React.FC<ErrorBannerProps> = React.memo(
  ({ error, onDismiss }) => {
    const theme = useTheme();
    const isDanger = error.severity === 'error';
    const isInfo = error.severity === 'info';

    const borderColor = isDanger
      ? theme.danger
      : isInfo
        ? theme.accent
        : theme.warning;
    const bgColor = isDanger
      ? theme.dangerSoft
      : isInfo
        ? theme.accentSoft
        : theme.warningSoft;

    return (
      <View
        style={[
          styles.container,
          {
            backgroundColor: bgColor,
            borderColor,
          },
        ]}
      >
        <View style={styles.iconCol}>
          <AlertTriangleIcon size={18} color={borderColor} />
        </View>
        <View style={styles.contentCol}>
          <View style={styles.topRow}>
            <Text style={[styles.title, { color: theme.textPrimary }]}>
              {error.title}
            </Text>
            <Pressable
              onPress={() => onDismiss(error.id)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Dismiss notification"
            >
              <Text style={[styles.dismiss, { color: theme.textSecondary }]}>
                DISMISS
              </Text>
            </Pressable>
          </View>
          {error.message !== error.title ? (
            <Text style={[styles.message, { color: theme.textSecondary }]}>
              {error.message}
            </Text>
          ) : null}
          <Text style={[styles.hint, { color: theme.textPrimary }]}>
            {error.recoveryHint}
          </Text>
        </View>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.sm,
    gap: 10,
    marginBottom: SPACING.sm,
  },
  iconCol: {
    paddingTop: 2,
  },
  contentCol: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
  },
  dismiss: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  message: {
    fontSize: 11.5,
    lineHeight: 16,
    marginTop: 2,
  },
  hint: {
    fontSize: 11.5,
    lineHeight: 16,
    marginTop: 4,
    fontWeight: '500',
  },
});
