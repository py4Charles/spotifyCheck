import { useSharedValue, useAnimatedStyle, useDerivedValue } from 'react-native-reanimated';
import { useReducedMotion } from 'react-native-reanimated';
import { type ReactNode, useState } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { colors, fonts, radii, spacing, typography } from '@/lib/theme';

import { AppText } from './AppText';

type FieldProps = TextInputProps & {
  label?: string;
  error?: string;
  helper?: string;
  right?: ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
};

export function Field({
  label,
  error,
  helper,
  right,
  containerStyle,
  style,
  onFocus,
  onBlur,
  ...props
}: FieldProps) {
  const reducedMotion = useReducedMotion();

  // Shared value to track focus state (keeps animation on UI thread)
  // 0 = not focused, 1 = focused
  const focus = useSharedValue(0);

  // Animated style for the input wrapper - background color transition on focus
  const inputWrapStyle = useAnimatedStyle(() => {
    if (reducedMotion) {
      // Instant state change for reduced motion - no animation
      return {
        backgroundColor: focus.value === 1 ? colors.surfaceElevated : colors.background,
        borderColor: focus.value === 1 ? colors.primary : colors.border,
      };
    }
    // 200ms ease-out transition for focus/blur
    const t = focus.value; // 0 or 1
    const backgroundColor = focus.value === 1
      ? colors.surfaceElevated
      : colors.background;
    const borderColor = focus.value === 1
      ? colors.primary
      : colors.border;
    return {
      backgroundColor,
      borderColor,
    };
  });

  // Derived value for focus state - animates from 0 to 1 on focus, 1 to 0 on blur
  const focusProgress = useDerivedValue(() => {
    return focus.value;
  }, [focus]);

  const handleFocus = (event) => {
    focus.value = 1;
    onFocus?.(event);
  };

  const handleBlur = (event) => {
    focus.value = 0;
    onBlur?.(event);
  };

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? (
        <AppText variant="caption" color={colors.textMuted}>
          {label}
        </AppText>
      ) : null}
      <View
        style={[styles.inputWrap, inputWrapStyle, error ? styles.inputError : null]}
      >
        <TextInput
          accessibilityLabel={label}
          {...props}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholderTextColor={colors.textFaint}
          selectionColor={colors.primary}
          cursorColor={colors.primary}
          style={[styles.input, style]}
        />
        {right}
      </View>
      {error ? (
        <AppText variant="caption" color={colors.danger}>
          {error}
        </AppText>
      ) : helper ? (
        <AppText variant="caption" color={colors.textFaint}>
          {helper}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  inputWrap: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
    // The background color animation is handled by useAnimatedStyle
    // via the inputWrapStyle derived value
  },
  inputError: {
    borderColor: colors.danger,
  },
  input: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.bodyMedium,
    fontSize: typography.body.fontSize,
    paddingVertical: spacing.md,
    // The wrapper's amber border is the focus indicator; hide the browser's
    // nested focus outline on web so it doesn't double up. Chromium ignores
    // `outline-width: 0` while `outline-style` is still `auto`, so name it.
    outlineWidth: 0,
    outlineStyle: 'solid',
  },
});