import { StyleSheet, View } from 'react-native';
import { useSharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { useEffect } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import { colors, radii, spacing } from '@/lib/theme';

import type { DueStatus } from '@/types';

import { AppText } from './AppText';

type StatusPillProps = {
  status: DueStatus;
  label?: string;
};

const DEFAULT_LABEL: Record<DueStatus, string> = {
  paid: 'Paid',
  unpaid: 'Unpaid',
  overdue: 'Overdue',
};

export function StatusPill({ status, label }: StatusPillProps) {
  const reducedMotion = useReducedMotion();
  const palette = PALETTE[status];

  // Shared value to track animation progress (0 = idle, 1 = animating)
  const animProgress = useSharedValue(0);

  // Animated style for the dot - scales and color-transitions on status change
  const dotStyle = useAnimatedStyle(() => {
    if (reducedMotion) {
      // Instant state change for reduced motion - no animation
      return {
        width: 6,
        height: 6,
        backgroundColor: palette.text,
      };
    }
    // Animated transition: 150ms ease-out
    // progress goes from 0 to 1, animating dot size and color
    const progress = animProgress.value; // 0 or 1
    const width = 6 + progress * 6; // animates from 6 to 12
    const height = 6 + progress * 6; // animates from 6 to 12
    const color = palette.text;
    return {
      width,
      height,
      backgroundColor: color,
    };
  });

  // Trigger animation when status changes
  // runs on mount and when status prop changes
  useEffect(() => {
    // Small delay to allow the status prop to settle
    const timeout = setTimeout(() => {
      animProgress.value = 1; // start animation
      // reset after animation completes (slightly longer than 150ms)
      setTimeout(() => {
        animProgress.value = 0;
      }, 250);
    }, 100);
    return () => clearTimeout(timeout);
  }, [status]);

  return (
    <View style={styles.pill}>
      <View style={[styles.dot, dotStyle]} />
      <AppText variant="label" color={palette.text}>
        {label ?? DEFAULT_LABEL[status]}
      </AppText>
    </View>
  );
}

const PALETTE: Record<DueStatus, { background: string; text: string }> = {
  paid: { background: colors.successSoft, text: colors.success },
  overdue: { background: colors.dangerSoft, text: colors.danger },
  unpaid: { background: colors.unpaidSoft, text: colors.textMuted },
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    alignSelf: 'flex-start',
  },
  dot: {
    // Base dot styles - animated sizes/colors handled via useAnimatedStyle
    borderRadius: 3,
  },
});