import { Ionicons } from '@expo/vector-icons';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useSharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { useReducedMotion } from 'react-native-reanimated';

import { colors, radii, spacing } from '@/lib/theme';

import { AppText } from './AppText';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'md' | 'sm';

type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  title: string;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  title,
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  fullWidth = true,
  disabled,
  style,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const reducedMotion = useReducedMotion();
  const foreground = FOREGROUND[variant];

  // Shared value to track press state (keeps animation on UI thread)
  // 0 = released, 1 = pressed
  const press = useSharedValue(0);

  // Animated background color style based on press state
  const animatedBackground = useAnimatedStyle(() => {
    if (reducedMotion) {
      // Instant state change for reduced motion - no animation
      return {
        backgroundColor: press.value === 1
          ? colors.primaryPressed
          : styles[variant].backgroundColor,
      };
    }
    // Animated transition: 150ms ease-out
    // When pressed (press.value = 1), transition to primaryPressed
    // When released (press.value = 0), transition back
    const t = press.value; // 0 or 1
    const backgroundColor = t === 1
      ? colors.primaryPressed
      : styles[variant].backgroundColor;
    return {
      backgroundColor,
    };
  });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      onPressIn={() => {
        press.value = 1;
      }}
      onPressOut={() => {
        press.value = 0;
      }}
      {...props}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        size === 'sm' ? styles.small : styles.medium,
        styles[variant],
        pressed && !isDisabled && (variant === 'primary' ? styles.primaryPressed : styles.pressed),
        isDisabled && styles.disabled,
        fullWidth && styles.fullWidth,
        animatedBackground, // Reanimated animated style
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={foreground} size="small" />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={size === 'sm' ? 16 : 19} color={foreground} /> : null}
          <AppText variant={size === 'sm' ? 'caption' : 'bodyStrong'} color={foreground}>
            {title}
          </AppText>
        </>
      )}
    </Pressable>
  );
}

const FOREGROUND: Record<Variant, string> = {
  primary: colors.onPrimary,
  secondary: colors.text,
  ghost: colors.textMuted,
  danger: colors.danger,
};

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  medium: {
    minHeight: 52,
    paddingHorizontal: spacing.xl,
  },
  small: {
    minHeight: 40,
    paddingHorizontal: spacing.lg,
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  primary: {
    backgroundColor: colors.primary,
  },
  primaryPressed: {
    backgroundColor: colors.primaryPressed,
  },
  secondary: {
    backgroundColor: colors.surfaceElevated,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  danger: {
    backgroundColor: 'transparent',
    borderColor: colors.dangerSoft,
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.97 }],
  },
  disabled: {
    opacity: 0.45,
  },
});
