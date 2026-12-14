import {
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from 'react-native';

import { colors, radii, spacing } from '@/lib/theme';

type Tone = 'default' | 'hero';

type CardProps = ViewProps & {
  padded?: boolean;
  /** `hero` is the one raised surface a screen leads with. */
  tone?: Tone;
  style?: StyleProp<ViewStyle>;
};

export function Card({ padded = true, tone = 'default', style, ...props }: CardProps) {
  return (
    <View
      {...props}
      style={[styles.card, tone === 'hero' && styles.hero, padded && styles.padded, style]}
    />
  );
}

type PressableCardProps = PressableProps & {
  padded?: boolean;
  tone?: Tone;
  style?: StyleProp<ViewStyle>;
};

export function PressableCard({
  padded = true,
  tone = 'default',
  style,
  ...props
}: PressableCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      style={({ pressed }) => [
        styles.card,
        tone === 'hero' && styles.hero,
        padded && styles.padded,
        pressed && styles.pressed,
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    overflow: 'hidden',
  },
  hero: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.border,
    borderRadius: radii.xl,
  },
  padded: {
    padding: spacing.lg,
  },
  pressed: {
    opacity: 0.8,
  },
});
