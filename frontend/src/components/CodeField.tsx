import { useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';

import { colors, fonts, radii, spacing } from '@/lib/theme';

import { AppText } from './AppText';

type CodeFieldProps = {
  value: string;
  onChangeText: (value: string) => void;
  /** Number of digits in the code. Defaults to 6. */
  length?: number;
  error?: string;
  helper?: string;
  autoFocus?: boolean;
  editable?: boolean;
  onSubmitEditing?: () => void;
};

/**
 * One-time-code input: one hidden field driving a row of digit slots, so the
 * OS keyboard, SMS autofill and paste all behave, while the boxes stay legible.
 */
export function CodeField({
  value,
  onChangeText,
  length = 6,
  error,
  helper,
  autoFocus = false,
  editable = true,
  onSubmitEditing,
}: CodeFieldProps) {
  const inputRef = useRef<TextInputInstance>(null);
  const [focused, setFocused] = useState(false);
  const digits = value.split('');
  const activeIndex = Math.min(digits.length, length - 1);

  return (
    <View style={styles.container}>
      <Pressable
        accessible={false}
        onPress={() => inputRef.current?.focus()}
        style={styles.boxes}
      >
        {Array.from({ length }).map((_, index) => {
          const char = digits[index] ?? '';
          const active = focused && index === activeIndex;

          return (
            <View
              key={index}
              style={[
                styles.box,
                char ? styles.boxFilled : null,
                active && !error ? styles.boxActive : null,
                error ? styles.boxError : null,
              ]}
            >
              <AppText
                accessible={false}
                variant="title"
                color={colors.text}
                style={styles.digit}
              >
                {char}
              </AppText>
            </View>
          );
        })}
        <TextInput
          ref={inputRef}
          accessibilityLabel={`${length}-digit sign-in code`}
          value={value}
          onChangeText={(next) => onChangeText(next.replace(/\D/g, '').slice(0, length))}
          keyboardType="number-pad"
          inputMode="numeric"
          autoComplete="sms-otp"
          textContentType="oneTimeCode"
          maxLength={length}
          autoFocus={autoFocus}
          editable={editable}
          caretHidden
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={onSubmitEditing}
          returnKeyType="done"
          style={styles.hiddenInput}
        />
      </Pressable>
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
  boxes: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  box: {
    flex: 1,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
  },
  boxFilled: {
    borderColor: colors.borderStrong,
  },
  boxActive: {
    borderColor: colors.primary,
  },
  boxError: {
    borderColor: colors.danger,
  },
  digit: {
    fontFamily: fonts.display,
    lineHeight: 34,
  },
  hiddenInput: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0,
    color: 'transparent',
  },
});
